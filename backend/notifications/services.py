from django.db.models import Q, F
from django.db import transaction
from applicationForm.models import Application
from .models import ResultDelivery, ResultPublication
from .tasks import process_publication

def create_result_publication(user, festival):
    with transaction.atomic():
        publication = ResultPublication.objects.create(
            user=user
        )
        applications = Application.objects.filter(Q(festival=festival) & 
                                                 (Q(cars__status='approved') | Q(cars__status='rejected')) & 
                                                 ~Q(cars__published_status=F('cars__status'))).distinct()

        ResultDelivery.objects.bulk_create([
            ResultDelivery(
                publication=publication,
                application=application,
                channel=application.notify_channel
            )
            for application in applications
        ])

        transaction.on_commit(lambda: process_publication.delay(publication.id))
