from celery import shared_task
from .models import ResultPublication, ResultDelivery
from django.core.mail import send_mail
from django.conf import settings
from django.utils import timezone
from django.db.models import F, Q, Count
from django.db import transaction
from datetime import timedelta
import requests

def lock_delivery(delivery_id):
    delivery = ResultDelivery.objects.get(id=delivery_id)
    ResultPublication.objects.select_for_update().get(id=delivery.publication_id)
    return ResultDelivery.objects.select_for_update().get(id=delivery_id)

def claim_delivery(delivery_id):
    with transaction.atomic():
        delivery = lock_delivery(delivery_id)
        if delivery.status in ['sent', 'excluded'] or not delivery.is_included :
            return None
        if delivery.status in ['failed', 'processing'] and delivery.attempts >= 5:
            return None
        if (
            delivery.status == 'processing' 
            and delivery.processing_started_at is not None
            and timezone.now() - delivery.processing_started_at <= timedelta(minutes=15)
        ):
            return None
        
        delivery.status = ResultDelivery.Status.PROCESSING
        delivery.processing_started_at = timezone.now()
        delivery.attempts += 1
        delivery.save()
        return delivery

def update_delivery(delivery_id, status, error=None):
    with transaction.atomic():
        delivery = lock_delivery(delivery_id)
        delivery.status = status
        delivery.last_error = error
        if status == ResultDelivery.Status.SENT:
            delivery.sent_at = timezone.now()
            car = delivery.application_car
            if car.status in ['approved', 'rejected']:
                car.published_status = car.status
                car.save(update_fields=['published_status'])
        delivery.processing_started_at = None
        delivery.save()
        return delivery

def update_publication_status(publication_id):
    with transaction.atomic():
        publication = ResultPublication.objects.select_for_update().get(id=publication_id)
        all_deliveries = ResultDelivery.objects.filter(publication=publication, is_included=True)

        counts = all_deliveries.aggregate(
            total=Count('id'),
            sent_count=Count('id', filter=Q(status='sent')),
            failed_count=Count('id', filter=Q(status='failed'))
        )

        if counts['total'] == counts['sent_count'] or counts['total'] == 0:
            publication.status = ResultPublication.Status.COMPLETED
        elif counts['total'] == counts['failed_count']:
            publication.status = ResultPublication.Status.FAILED
        elif counts['total'] == (counts['failed_count'] + counts['sent_count']):
            publication.status = ResultPublication.Status.PARTIALLY_FAILED
        else:
            publication.status = ResultPublication.Status.PROCESSING
        publication.save(update_fields=['status'])
        return publication

def send_email_notification(delivery):
    email = delivery.application.user.email
    subject = f'Результат рассмотрения заявки на автофестиваль {delivery.application.festival.name}'
    message = 'Организатор рассмотрел вашу заявку, результат доступен в личном кабинете'
    from_email = settings.DEFAULT_FROM_EMAIL
    recipient_list = [email]

    return send_mail(subject, message, from_email, recipient_list)
    

@shared_task
def process_publication(publication_id):
    ''' Отправка массовой рассылки '''
    publication = ResultPublication.objects.get(id=publication_id)
    deliveries = ResultDelivery.objects.filter(Q(publication=publication) & Q(is_included=True) & (Q(status='pending') | (Q(status='failed', attempts__lt=5)) | Q(status='processing', attempts__lt=5)))

    for delivery in deliveries:
        delivery = claim_delivery(delivery.id)
        if delivery is None:
            continue

        try:
            if delivery.channel == 'email':
                sent_count = send_email_notification(delivery)
                if sent_count == 1:
                    update_delivery(delivery.id, ResultDelivery.Status.SENT)
                else:
                    update_delivery(delivery.id, ResultDelivery.Status.FAILED, 'Письмо не было отправлено')

            elif delivery.channel == 'telegram':
                telegram_id = delivery.application.user.profile.telegram_id
                if telegram_id:
                    text = 'Организатор рассмотрел вашу заявку, результат доступен в личном кабинете'
                    bot_token = settings.TELEGRAM_BOT_TOKEN
                    url = f'https://api.telegram.org/bot{bot_token}/sendMessage'
                    data = {'chat_id': telegram_id, 'text': text}

                    sent_message = requests.post(url=url, json=data, proxies=settings.PROXY, timeout=30)
                    sent_message.raise_for_status()

                    answer = sent_message.json()
                    if answer['ok']:
                        update_delivery(delivery.id, ResultDelivery.Status.SENT)
                    else:
                        update_delivery(delivery.id, ResultDelivery.Status.FAILED, answer['description'])
                
                elif delivery.application.user.email:
                    sent_count = send_email_notification(delivery)
                    if sent_count == 1:
                        update_delivery(delivery.id, ResultDelivery.Status.SENT)
                    else:
                        update_delivery(delivery.id, ResultDelivery.Status.FAILED, 'Письмо не было отправлено')
                
                else:
                    update_delivery(delivery.id, ResultDelivery.Status.FAILED, 'Telegram не привязан к аккаунту, и email отсутствует.')

        except Exception as e:
            update_delivery(delivery.id, ResultDelivery.Status.FAILED, str(e))

    update_publication_status(publication.id)

@shared_task
def check_stuck_publications():
    '''Автоматическое восстановление зависших доставок'''
    timeout = timezone.now() - timedelta(minutes=15)
    publications = ResultPublication.objects.filter(status='processing')
    for publication in publications:
        deliveries = publication.deliveries.filter(status='processing', processing_started_at__lt=timeout, is_included=True)
        if deliveries.exists():
            process_publication.delay(publication.id)