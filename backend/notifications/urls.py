from django.urls import path
from .views import RetryPublicationView

app_name = 'notifications'

urlpatterns = [
    path('retry/<int:publication_id>/', RetryPublicationView.as_view(), name='retry'),
]