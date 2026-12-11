from rest_framework import generics, status, serializers
from .serializers import CarSerializer, CarImageSerializer
from rest_framework.permissions import IsAuthenticated
from .models import Car, CarImage
from django.shortcuts import get_object_or_404
from rest_framework.parsers import MultiPartParser, FormParser
from django.db import transaction
from rest_framework.response import Response

def get_car(car_pk, user):
    return get_object_or_404(Car, pk=car_pk, user=user)

class CarListCreateView(generics.ListCreateAPIView):
    serializer_class = CarSerializer
    permission_classes = (IsAuthenticated, )

    def get_queryset(self):
        return Car.objects.filter(user=self.request.user)

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)

class CarDetailView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = CarSerializer
    permission_classes = (IsAuthenticated, )

    def get_queryset(self):
        return Car.objects.filter(user=self.request.user)

    def perform_destroy(self, instance):
        with transaction.atomic():
            image_files = [image.image for image in instance.images.all()]
            instance.delete()

        def delete_images():
            for image in image_files:
                image.delete(save=False)
        transaction.on_commit(delete_images)

class CarImageCreateView(generics.CreateAPIView):
    serializer_class = CarImageSerializer
    permission_classes = (IsAuthenticated, )
    parser_classes = (MultiPartParser, FormParser)

    def perform_create(self, serializer):
        car = get_car(self.kwargs['car_pk'], self.request.user)
        if car.images.count() >= 10:
            raise serializers.ValidationError('Нельзя загрузить более 10 фотографий одного автомобиля.')

        if car.images.exists():
            serializer.save(car=car, is_main=False)
        else:
            serializer.save(car=car, is_main=True)
        
class CarImageDeleteView(generics.DestroyAPIView):
    serializer_class = CarImageSerializer
    permission_classes = (IsAuthenticated, )

    def get_queryset(self):
        return CarImage.objects.filter(car__user=self.request.user, car_id=self.kwargs['car_pk'])

    def perform_destroy(self, instance):
        with transaction.atomic():
            was_main = instance.is_main
            car = instance.car
            image_file = instance.image
            instance.delete()
            if was_main:
                image = car.images.order_by('order').first()
                if image:
                    image.is_main = True
                    image.save()
        transaction.on_commit(lambda: image_file.delete(save=False))
                

class CarImageSetMainView(generics.GenericAPIView):
    serializer_class = CarImageSerializer
    permission_classes = (IsAuthenticated, )

    def get_queryset(self):
        return CarImage.objects.filter(car__user=self.request.user, car_id=self.kwargs['car_pk'])

    def post(self, request, car_pk, pk):
        image = self.get_object()
        with transaction.atomic():
            image.car.images.filter(is_main=True).update(is_main=False)
            image.is_main = True
            image.save()
        return Response({"message": "Главная фотография успешно изменена."}, status=status.HTTP_200_OK)

class CarImageReorderView(generics.GenericAPIView):
    serializer_class = CarImageSerializer
    permission_classes = (IsAuthenticated, )

    def get_queryset(self):
        return CarImage.objects.filter(car__user=self.request.user, car_id=self.kwargs['car_pk'])

    def post(self, request, car_pk):
        image_ids = request.data.get('images')
        car = get_car(car_pk, self.request.user)

        if image_ids is None or not isinstance(image_ids, list):
            raise serializers.ValidationError('Некорректные данные.')
        for img_id in image_ids: 
            if type(img_id) is not int:
                raise serializers.ValidationError('Переданное значение должно быть целым числом.')
        if car.images.count() != len(image_ids):
            raise serializers.ValidationError('Фотографии переданы некорректно.')
        if len(image_ids) != len(set(image_ids)):
            raise serializers.ValidationError('Фотографии не могут повторяться')
        images_count = car.images.filter(id__in=image_ids).count()
        if images_count != len(image_ids):
            raise serializers.ValidationError('Переданный ID принадлежит другому автомобилю.')

        with transaction.atomic():
            for index, image_id in enumerate(image_ids):
                image = car.images.get(id=image_id)
                image.order = index
                image.save(update_fields=['order'])
        return Response({'message': 'Изменения успешно внесены.'}, status=status.HTTP_200_OK)