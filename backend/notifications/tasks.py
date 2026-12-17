from celery import shared_task
from .models import ResultPublication, ResultDelivery, NotificationTemplate
from django.core.mail import EmailMultiAlternatives
from django.conf import settings
from django.utils import timezone
from django.db.models import F, Q, Count
from django.db import transaction
from datetime import timedelta
from django.template import Template, Context
from django.utils.formats import date_format
import requests, mimetypes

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
            if delivery.application_car:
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

def get_template_context(delivery):
    application = delivery.application
    festival = application.festival   

    context = {
        'first_name': application.user.first_name,
        'festival_name': festival.name,
        'event_date': date_format(festival.event_date, 'd E Y'),
        'festival_location': festival.location,
    }

    car = delivery.application_car
    if car:
        context.update({        
            'car_brand': car.brand,
            'car_model': car.model,
            'car_year': car.year
        })

    return context

def render_notification(delivery, template):
    context = get_template_context(delivery)

    message = Template(template.text).render(Context(context))
    subject = Template(template.subject_line).render(Context(context)) if template.subject_line else ''

    return {'subject': subject, 'message': message, 'image': template.image}

def send_email_notification(delivery, notification):
    subject = notification['subject']
    message = notification['message']

    email = delivery.application.user.email
    from_email = settings.DEFAULT_FROM_EMAIL
    recipient_list = [email]

    email_message = EmailMultiAlternatives(subject, message, from_email, recipient_list)

    image = notification['image']
    if image:
        try:
            image.open('rb')
            image_content = image.read() 
            mimetype, encoding = mimetypes.guess_type(image.name)
            if mimetype is None:
                mimetype = 'application/octet-stream'
            email_message.attach(image.name, image_content, mimetype)
            
        finally:
            image.close()  

    return email_message.send()

def send_telegram_notification(delivery, notification):
    telegram_id = delivery.application.user.profile.telegram_id

    text = notification['message']
    image = notification['image']
    bot_token = settings.TELEGRAM_BOT_TOKEN
        
    if image:
        url = f'https://api.telegram.org/bot{bot_token}/sendPhoto'
        try:
            image.open('rb')
            data = {'chat_id': telegram_id}
            if len(text) <= 1024:
                data['caption'] = text

            mimetype, encoding = mimetypes.guess_type(image.name)
            if mimetype is None:
                mimetype = 'application/octet-stream'
            files = {'photo': (image.name, image, mimetype)}
            
            response = requests.post(url=url, data=data, files=files, proxies=settings.PROXY, timeout=30)
            
            response.raise_for_status()
            answer = response.json()

            if len(text) > 1024:
                text_url = f'https://api.telegram.org/bot{bot_token}/sendMessage'
                text_data = {'chat_id': telegram_id, 'text': text}

                text_response = requests.post(url=text_url, json=text_data, proxies=settings.PROXY, timeout=30)

                text_response.raise_for_status()
                text_answer = text_response.json()

                if not text_answer['ok']:
                    raise Exception(text_answer['description'])
        finally:
            image.close()
    else:
        url = f'https://api.telegram.org/bot{bot_token}/sendMessage'
        data = {'chat_id': telegram_id, 'text': text}
        
        response = requests.post(url=url, json=data, proxies=settings.PROXY, timeout=30)
        
        response.raise_for_status()
        answer = response.json()

    if answer['ok']:
        return True
    else:
        raise Exception(answer['description'])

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
            if publication.type_publication == ResultPublication.TypePublication.RESULTS:
                template = NotificationTemplate.objects.get(type_template=delivery.application_car.status)
            else:
                template = publication.template

            if template is None:
                raise Exception('Шаблон рассылки не найден')
            notification = render_notification(delivery, template)

            if delivery.channel == 'email':
                sent_count = send_email_notification(delivery, notification)
                if sent_count == 1:
                    update_delivery(delivery.id, ResultDelivery.Status.SENT)
                else:
                    update_delivery(delivery.id, ResultDelivery.Status.FAILED, 'Письмо не было отправлено')

            elif delivery.channel == 'telegram':
                telegram_id = delivery.application.user.profile.telegram_id
                if telegram_id:
                    
                    if send_telegram_notification(delivery, notification):
                        update_delivery(delivery.id, ResultDelivery.Status.SENT)
                
                elif delivery.application.user.email:
                    sent_count = send_email_notification(delivery, notification)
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