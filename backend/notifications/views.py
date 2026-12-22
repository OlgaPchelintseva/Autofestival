from rest_framework.views import APIView
from rest_framework import generics
from rest_framework.permissions import IsAuthenticated
from userProfile.permissions import IsOrganizer
from django.shortcuts import get_object_or_404
from .models import ResultPublication, ResultDelivery, NotificationTemplate
from rest_framework.response import Response
from rest_framework import status
from django.db.models import Q, F, Count
from django.db import transaction
from .tasks import process_publication
from festivals.models import Festival
from applicationForm.models import ApplicationCar, Application
from django.utils import timezone
from .serializers import ResultPublicationSerializer, ResultDeliverySerializer, NotificationTemplateSerializer

class RetryPublicationView(APIView):
    permission_classes = (IsAuthenticated, IsOrganizer, )

    def post(self, request, publication_id):
        with transaction.atomic():
            publication = get_object_or_404(ResultPublication.objects.select_for_update(), id=publication_id)
            if publication.status != ResultPublication.Status.FAILED and publication.status != ResultPublication.Status.PARTIALLY_FAILED:
                return Response({'detail': 'Повторный запуск рассылки невозможен.'}, status=status.HTTP_400_BAD_REQUEST)

            deliveries = ResultDelivery.objects.filter(publication=publication, is_included=True).filter((Q(status='failed')  & Q(attempts__lt=5)) | Q(status='pending')).exists()
            if not deliveries:
                return Response({'detail': 'Уведомлений для повторной рассылки нет.'}, status=status.HTTP_400_BAD_REQUEST)

            publication.status = ResultPublication.Status.PROCESSING
            publication.save(update_fields=['status'])

            transaction.on_commit(lambda: process_publication.delay(publication.id))
        return Response({'detail': 'Повторная отправка запущена.'}, status=status.HTTP_202_ACCEPTED)

class CreatePublicationView(APIView):
    permission_classes = (IsAuthenticated, IsOrganizer, )
    
    def post(self, request):
        festival = Festival.objects.filter(is_published=True, event_date__gte=timezone.localdate()).first()
        if festival is None:
            return Response({'detail': 'Нет актуального опубликованного фестиваля'}, status=status.HTTP_404_NOT_FOUND)
        
        with transaction.atomic():
            application_cars = ApplicationCar.objects.filter(application__festival=festival, status__in=[ApplicationCar.Status.APPROVED, ApplicationCar.Status.REJECTED]
                                                   ).filter(Q(published_status__isnull=True) | ~Q(published_status=F('status'))).select_related('application')

            if not application_cars.exists():
                return Response({'detail': 'Нет результатов для публикации.'}, status=status.HTTP_400_BAD_REQUEST)

            publication = ResultPublication.objects.create(
                user=request.user,
                festival=festival,
                status=ResultPublication.Status.DRAFT
            )

            for application_car in application_cars:
                ResultDelivery.objects.create(
                    publication=publication,
                    application=application_car.application,
                    application_car=application_car,
                    channel=application_car.application.notify_channel
                )
        return Response({'detail': 'Черновик рассылки успешно сформирован.', 'publication_id': publication.id}, status=status.HTTP_201_CREATED)

class PublicationHistoryView(APIView):
    permission_classes = (IsAuthenticated, IsOrganizer, )
    

    def get(self, request):
        publications = ResultPublication.objects.select_related('festival', 'user').annotate(
            total_deliveries=Count('deliveries', filter=Q(deliveries__is_included=True)),
            sent_count=Count('deliveries', filter=Q(deliveries__is_included=True, deliveries__status='sent')),
            failed_count=Count('deliveries', filter=Q(deliveries__is_included=True, deliveries__status='failed')),
            pending_count=Count('deliveries', filter=Q(deliveries__is_included=True, deliveries__status='pending')),
            processing_count=Count('deliveries', filter=Q(deliveries__is_included=True, deliveries__status='processing'))
        )
        serializer = ResultPublicationSerializer(publications.order_by('-created_at'), many=True)
        return Response(serializer.data)

class PublicationDeliveryHistoryView(APIView):
    permission_classes = (IsAuthenticated, IsOrganizer, )

    def get(self, request, publication_id):
        publication = get_object_or_404(ResultPublication, id=publication_id)
        deliveries = ResultDelivery.objects.filter(publication=publication)
        serializer = ResultDeliverySerializer(deliveries, many=True)
        return Response(serializer.data)

class UpdateDeliveryView(APIView):
    permission_classes = (IsAuthenticated, IsOrganizer, )

    def patch(self, request, publication_id, delivery_id):
        with transaction.atomic():
            publication = get_object_or_404(ResultPublication.objects.select_for_update(), id=publication_id)
            if publication.status != ResultPublication.Status.DRAFT:
                return Response({'detail': 'Изменять уведомление можно только в черновике.'}, status=status.HTTP_400_BAD_REQUEST)

            delivery = get_object_or_404(ResultDelivery.objects.select_for_update(), id=delivery_id, publication=publication)
            is_included = request.data.get('is_included')

            if not isinstance(is_included, bool):
                return Response({'detail': 'Необходимо передать значение is_included.'}, status=status.HTTP_400_BAD_REQUEST)

            delivery.is_included = is_included

            if is_included:
                delivery.status = ResultDelivery.Status.PENDING
            else:
                delivery.status = ResultDelivery.Status.EXCLUDED

            delivery.save(update_fields=['is_included', 'status'])
            serializer = ResultDeliverySerializer(delivery)
            return Response(serializer.data, status=status.HTTP_200_OK)

class StartPublicationView(APIView):
    permission_classes = (IsAuthenticated, IsOrganizer, )

    def post(self, request, publication_id):
        with transaction.atomic():
            publication = get_object_or_404(ResultPublication.objects.select_for_update(), id=publication_id)
            if publication.status != ResultPublication.Status.DRAFT:
                return Response({'detail': 'Повторно запускать начатую рассылку нельзя.'}, status=status.HTTP_400_BAD_REQUEST)

            deliveries = ResultDelivery.objects.filter(publication=publication, is_included=True).exists()

            if not deliveries:
                publication.status = ResultPublication.Status.COMPLETED
                publication.save(update_fields=['status'])
                
                serializer = ResultPublicationSerializer(publication)
                return Response(serializer.data, status=status.HTTP_200_OK)

            else:
                publication.status = ResultPublication.Status.PROCESSING
                publication.save(update_fields=['status'])

                transaction.on_commit(lambda: process_publication.delay(publication.id))
                return Response({'detail': 'Рассылка уведомлений запущена!'}, status=status.HTTP_202_ACCEPTED)

class TemplateListCreateView(generics.ListCreateAPIView):
    serializer_class = NotificationTemplateSerializer
    permission_classes = (IsAuthenticated, IsOrganizer, )
    queryset = NotificationTemplate.objects.all()

    def perform_create(self, serializer):
        type_template = NotificationTemplate.TypeTemplate.INFO
        serializer.save(type_template=type_template)

class TemplateDetailView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = NotificationTemplateSerializer
    permission_classes = (IsAuthenticated, IsOrganizer, )
    queryset = NotificationTemplate.objects.all()

    def destroy(self, request, *args, **kwargs):
        template = self.get_object()
        if template.type_template != NotificationTemplate.TypeTemplate.INFO:
            return Response ({'detail': 'Невозможно удалить обязательный шаблон'}, status=status.HTTP_403_FORBIDDEN)

        if ResultPublication.objects.filter(Q(template=template) & ~Q(status=ResultPublication.Status.COMPLETED)).exists():
            return Response ({'detail': 'Невозможно удалить шаблон, используемый в незавершенной рассылке'}, status=status.HTTP_400_BAD_REQUEST)
        
        return super().destroy(request, *args, **kwargs)

class CreateInformationPublicationView(APIView):
    permission_classes = (IsAuthenticated, IsOrganizer, )

    def post(self, request):
        template_id = request.data.get('template_id')
        # festival_id = request.data.get('festival_id')
        # application_ids = request.data.get('application_ids')

        # if not festival_id or not template_id or not application_ids:
        #     return Response({'detail': 'Отсутствуют значения переменных'}, status=status.HTTP_400_BAD_REQUEST)

        # if not isinstance(application_ids, list):
        #     return Response({'detail': 'application_ids должен быть списком.'}, status=status.HTTP_400_BAD_REQUEST)

        # festival = get_object_or_404(Festival, id=festival_id)

        if not template_id:
            return Response({'detail': 'Необходимо выбрать шаблон уведомления.'}, status=status.HTTP_400_BAD_REQUEST)
        template = get_object_or_404(NotificationTemplate, id=template_id)
        if template.type_template != NotificationTemplate.TypeTemplate.INFO:
            return Response({'detail': 'Шаблон может использоваться только для информационной рассылки'}, status=status.HTTP_400_BAD_REQUEST)

        # for application_id in application_ids:
        #     if type(application_id) is not int or application_id <= 0:
        #         return Response({'detail': 'ID заявки должен быть корректным'}, status=status.HTTP_400_BAD_REQUEST)

        # applications = Application.objects.filter(id__in=application_ids)

        # if len(application_ids) != len(set(application_ids)):
        #     return Response({'detail': 'Список содержит повторяющиеся ID заявок'}, status=status.HTTP_400_BAD_REQUEST)


        # if applications.count() != len(application_ids):
        #     return Response({'detail': 'Некорректный список заявок'}, status=status.HTTP_400_BAD_REQUEST)
        
        # for application in applications:
        #     if application.festival != festival:
        #         return Response({'detail': 'Заявка не относится к текущему фестивалю'}, status=status.HTTP_400_BAD_REQUEST)

        festival = Festival.objects.filter(is_published=True, event_date__gte=timezone.localdate()).first()
        if festival is None:
            return Response({'detail': 'Нет актуального опубликованного фестиваля.'}, status=status.HTTP_404_NOT_FOUND)
        applications = Application.objects.filter(festival=festival)
        if not applications.exists():
            return Response({'detail': 'Нет заявок для информационной рассылки.'}, status=status.HTTP_400_BAD_REQUEST)

        with transaction.atomic():
            publication = ResultPublication.objects.create(
                user=request.user,
                festival=festival,
                template=template,
                type_publication=ResultPublication.TypePublication.INFORMATION,
                status=ResultPublication.Status.DRAFT
            )

            for application in applications:
                ResultDelivery.objects.create(
                    publication=publication,
                    application=application,
                    channel=application.notify_channel
                )
        return Response({'detail': 'Черновик информационной рассылки успешно сформирован.', 'publication_id': publication.id}, status=status.HTTP_201_CREATED)