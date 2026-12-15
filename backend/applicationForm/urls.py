from django.urls import path
from .views import (ApplicationCreateView, ApplicationListView, ApplicationUserListView, ApplicationUserDetailView, 
ApplicationCarCreateView, ApplicationCarUpdateView, ApplicationCarDeleteView, ApplicationCarStatusUpdateView, ApplicationOrganizerDetailView)

app_name = 'applications'

urlpatterns = [
    path('create/', ApplicationCreateView.as_view(), name='create'),
    path('list/', ApplicationListView.as_view(), name='list'),
    path('<int:application_pk>/detail/', ApplicationOrganizerDetailView.as_view(), name='organizer_detail'),
    path('history/', ApplicationUserListView.as_view(), name='user_list'),
    path('<int:application_pk>/history/', ApplicationUserDetailView.as_view(), name='user_detail'),
    path('<int:application_pk>/car-create/', ApplicationCarCreateView.as_view(), name='car_create'),
    path('<int:application_pk>/car-update/<int:pk>/', ApplicationCarUpdateView.as_view(), name='car_update'),
    path('<int:application_pk>/car-delete/<int:pk>/', ApplicationCarDeleteView.as_view(), name='car_delete'),
    path('<int:pk>/car-status/', ApplicationCarStatusUpdateView.as_view(), name='car_status')
]