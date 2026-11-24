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