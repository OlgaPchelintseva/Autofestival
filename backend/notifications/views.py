from rest_framework.views import APIView
from rest_framework.permissions import IsAuthenticated
from userProfile.permissions import IsOrganizer
from django.shortcuts import get_object_or_404
from .models import ResultPublication, ResultDelivery
from rest_framework.response import Response
from rest_framework import status
from django.db.models import Q
from django.db import transaction
from .tasks import process_publication

class RetryPublicationView(APIView):
    permission_classes = (IsAuthenticated, IsOrganizer, )

    def post(self, request, publication_id):
        with transaction.atomic():
            publication = get_object_or_404(ResultPublication.objects.select_for_update(), id=publication_id)
            if publication.status != 'failed' and publication.status != 'partially_failed':
                return Response({'detail': 'Повторный запуск рассылки невозможен.'}, status=status.HTTP_400_BAD_REQUEST)

            deliveries = ResultDelivery.objects.filter(Q(publication=publication) & ((Q(status='failed')  & Q(attempts__lt=5)) | Q(status='pending'))).exists()
            if not deliveries:
                return Response({'detail': 'Уведомлений для повторной рассылки нет.'}, status=status.HTTP_400_BAD_REQUEST)

            publication.status = ResultPublication.Status.PROCESSING
            publication.save(update_fields=['status'])

            transaction.on_commit(lambda: process_publication.delay(publication.id))
        return Response({'detail': 'Повторная отправка запущена.'}, status=status.HTTP_202_ACCEPTED)