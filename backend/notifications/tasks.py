from celery import shared_task
from .models import ResultPublication, ResultDelivery
from django.core.mail import send_mail
from django.conf import settings
from django.utils import timezone
from django.db.models import F, Q
from django.db import transaction

@shared_task
def process_publication(publication_id):
    publication = ResultPublication.objects.get(id=publication_id)
    deliveries = ResultDelivery.objects.filter(Q(publication=publication) & (Q(status='pending') | (Q(attempts__lt=5) & Q(status='failed'))))

    for delivery in deliveries:
        delivery.attempts += 1
        delivery.save()

        try:
            if delivery.channel == 'email':
                email = delivery.application.user.email
                subject = f'Результат рассмотрения заявки на автофестиваль {delivery.application.festival.name}'
                message = 'Организатор рассмотрел вашу заявку, результат доступен в личном кабинете'
                from_email = settings.DEFAULT_FROM_EMAIL
                recipient_list = [email]
                sent_count = send_mail(subject, message, from_email, recipient_list)
                if sent_count == 1:
                    with transaction.atomic():
                        delivery.status = 'sent'
                        delivery.last_error = None
                        delivery.sent_at = timezone.now()
                        cars = delivery.application.cars.filter(status__in=['approved', 'rejected']).exclude(published_status=F('status'))
                        cars.update(published_status=F('status'))
                        delivery.save()
                else:
                    delivery.status = 'failed'
                    delivery.last_error = 'Письмо не было отправлено'
            else:
                delivery.status = 'failed'
                delivery.last_error = 'Отправка через Телеграм пока не реализована'
            
        except Exception as e:
            delivery.last_error = str(e)
            delivery.status = 'failed'
        delivery.save()

    all_deliveries = ResultDelivery.objects.filter(publication=publication)
    sent_count = all_deliveries.filter(status='sent').count()
    failed_count = all_deliveries.filter(status='failed').count()

    if all_deliveries.count() == sent_count:
        publication.status = 'completed'
    elif all_deliveries.count() == failed_count:
        publication.status = 'failed'
    elif all_deliveries.count() == (failed_count + sent_count):
        publication.status = 'partially_failed'
    else:
        publication.status = 'processing'

    publication.save()
