from django.db.models import Q, F
from django.db import transaction
from applicationForm.models import Application
from .models import ResultDelivery, ResultPublication
from .tasks import process_publication
from festivals.models import Festival

def create_result_publication(user, festival):
    with transaction.atomic():
        Festival.objects.select_for_update().get(pk=festival.pk)
        if ResultPublication.objects.filter(status=ResultPublication.Status.PROCESSING).exists():
            return None
        
        applications = Application.objects.filter(Q(festival=festival) & 
                                                 (Q(cars__status='approved') | Q(cars__status='rejected')) & 
                                                 ~Q(cars__published_status=F('cars__status'))).distinct()

        if not applications.exists():
            return None

        publication = ResultPublication.objects.create(user=user)

        ResultDelivery.objects.bulk_create([
            ResultDelivery(
                publication=publication,
                application=application,
                channel=application.notify_channel
            )
            for application in applications
        ])

        transaction.on_commit(lambda: process_publication.delay(publication.id))
