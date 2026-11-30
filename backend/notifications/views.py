from rest_framework.views import APIView
from rest_framework.permissions import IsAuthenticated
from userProfile.permissions import IsOrganizer
from django.shortcuts import get_object_or_404
from .models import ResultPublication, ResultDelivery
from rest_framework.response import Response
from rest_framework import status
from django.db.models import Q, F, Count
from django.db import transaction
from .tasks import process_publication
from festivals.models import Festival
from applicationForm.models import Application
from django.utils import timezone
from .serializers import ResultPublicationSerializer, ResultDeliverySerializer

class RetryPublicationView(APIView):
    permission_classes = (IsAuthenticated, IsOrganizer, )

    def post(self, request, publication_id):
        with transaction.atomic():
            publication = get_object_or_404(ResultPublication.objects.select_for_update(), id=publication_id)
            if publication.status != ResultPublication.Status.FAILED and publication.status != ResultPublication.Status.PARTIALLY_FAILED:
                return Response({'detail': 'Повторный запуск рассылки невозможен.'}, status=status.HTTP_400_BAD_REQUEST)

            deliveries = ResultDelivery.objects.filter(Q(publication=publication) & ((Q(status='failed')  & Q(attempts__lt=5)) | Q(status='pending'))).exists()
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
            applications = Application.objects.filter(Q(festival=festival) & Q(cars__status__in=['approved', 'rejected']) & ~Q(cars__published_status=F('cars__status'))).distinct()
            if not applications.exists():
                return Response({'detail': 'Нет результатов для публикации.'}, status=status.HTTP_400_BAD_REQUEST)

            publication = ResultPublication.objects.create(user=request.user)

            for application in applications:
                ResultDelivery.objects.create(
                    publication=publication,
                    application=application,
                    channel=application.notify_channel
                )
            transaction.on_commit(lambda: process_publication.delay(publication.id))
        return Response({'detail': 'Рассылка результатов запущена.', 'publication_id': publication.id}, status=status.HTTP_202_ACCEPTED)

class PublicationHistoryView(APIView):
    permission_classes = (IsAuthenticated, IsOrganizer, )
    

    def get(self, request):
        publications = ResultPublication.objects.annotate(
            total_deliveries=Count('deliveries'),
            sent_count=Count('deliveries', filter=Q(deliveries__status='sent')),
            failed_count=Count('deliveries', filter=Q(deliveries__status='failed')),
            pending_count=Count('deliveries', filter=Q(deliveries__status='pending')),
            processing_count=Count('deliveries', filter=Q(deliveries__status='processing'))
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