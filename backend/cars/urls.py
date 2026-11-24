from django.urls import path
from .views import CarDetailView, CarListCreateView, CarImageCreateView, CarImageDeleteView, CarImageReorderView, CarImageSetMainView

app_name = 'cars'

urlpatterns = [
    path('', CarListCreateView.as_view(), name='car_list'),
    path('<int:pk>/', CarDetailView.as_view(), name='car_detail'),
    path('<int:car_pk>/images/',  CarImageCreateView.as_view(), name='car_image'),
    path('<int:car_pk>/images/<int:pk>/', CarImageDeleteView.as_view(), name='car_image_delete'),
    path('<int:car_pk>/images/reorder/', CarImageReorderView.as_view(), name='car_image_reorder'),
    path('<int:car_pk>/images/<int:pk>/main/', CarImageSetMainView.as_view(), name='car_image_main'),
]