from django.urls import path
from .views import (RetryPublicationView, CreatePublicationView, PublicationHistoryView, PublicationDeliveryHistoryView, UpdateDeliveryView, StartPublicationView,
                    TemplateListCreateView, TemplateDetailView, CreateInformationPublicationView)

app_name = 'notifications'

urlpatterns = [
    path('retry/<int:publication_id>/', RetryPublicationView.as_view(), name='retry'),
    path('publish/', CreatePublicationView.as_view(), name='create_publication'),
    path('history/', PublicationHistoryView.as_view(), name='publication_history'),
    path('history/<int:publication_id>/deliveries/', PublicationDeliveryHistoryView.as_view(), name='publication_delivery_history'),
    path('history/<int:publication_id>/deliveries/<int:delivery_id>/', UpdateDeliveryView.as_view(), name='update_deliveries'),
    path('history/<int:publication_id>/start/', StartPublicationView.as_view(), name='start_publication'),
    path('template/', TemplateListCreateView.as_view(), name='template_list_and_create'),
    path('template/<int:pk>/', TemplateDetailView.as_view(), name='template_detail'),
    path('information/', CreateInformationPublicationView.as_view(), name='create_information_publication'),
]