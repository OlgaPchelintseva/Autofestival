from django.urls import path
from .views import RetryPublicationView, CreatePublicationView, PublicationHistoryView, PublicationDeliveryHistoryView

app_name = 'notifications'

urlpatterns = [
    path('retry/<int:publication_id>/', RetryPublicationView.as_view(), name='retry'),
    path('publish/', CreatePublicationView.as_view(), name='create_publication'),
    path('history/', PublicationHistoryView.as_view(), name='publication_history'),
    path('history/<int:publication_id>/deliveries/', PublicationDeliveryHistoryView.as_view(), name='publication_delivery_history'),
]