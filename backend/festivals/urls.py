from django.urls import path
from .views import FestivalView, FestivalListView, FestivalCreateView, FestivalUpdateView

app_name = 'festivals'

urlpatterns = [
    path('current/', FestivalView.as_view(), name='current_festival'),
    path('history/', FestivalListView.as_view(), name='list_festivals'),
    path('create/', FestivalCreateView.as_view(), name='create_festival'),
    path('<int:pk>/update/', FestivalUpdateView.as_view(), name='update_festival'),
]