from rest_framework import generics
from .serializers import FestivalSerializer
from rest_framework.permissions import IsAuthenticated, AllowAny
from rest_framework.exceptions import NotFound, ValidationError
from rest_framework.parsers import MultiPartParser, FormParser, JSONParser
from userProfile.permissions import IsOrganizer
from .models import Festival
from django.utils import timezone
from django.db import transaction

class FestivalView(generics.RetrieveAPIView):
    serializer_class = FestivalSerializer
    permission_classes = (AllowAny, )

    def get_queryset(self):
        today = timezone.localdate()
        return Festival.objects.filter(is_published=True).exclude(event_date__lt=today)

    def get_object(self):
        festival = self.get_queryset().first()
        if not festival:
            raise NotFound('В текущий момент нет активных фестивалей')
        return festival

class FestivalListView(generics.ListAPIView):
    serializer_class = FestivalSerializer
    permission_classes = (IsAuthenticated, IsOrganizer, )

    def get_queryset(self):
        return Festival.objects.all()

class FestivalCreateView(generics.CreateAPIView):
    serializer_class = FestivalSerializer
    permission_classes = (IsAuthenticated, IsOrganizer, )
    parser_classes = (MultiPartParser, FormParser, JSONParser)

    def perform_create(self, serializer):
        with transaction.atomic():
            if not serializer.validated_data.get('is_published', False):
                serializer.save()
            else:
                Festival.objects.filter(is_published=True, event_date__lt=timezone.localdate()).update(is_published=False)
                serializer.save()

class FestivalUpdateView(generics.RetrieveUpdateAPIView):
    serializer_class = FestivalSerializer
    permission_classes = (IsAuthenticated, IsOrganizer, )
    parser_classes = (MultiPartParser, FormParser, JSONParser)

    def get_queryset(self):
        return Festival.objects.all()

    def perform_update(self, serializer):
        with transaction.atomic():
            event_date = serializer.instance.event_date
            if event_date <= timezone.localdate():
                raise ValidationError({'detail': 'Данные прошедшего мероприятия невозможно обновить'})
            if not serializer.validated_data.get('is_published', serializer.instance.is_published):
                serializer.save()
            else: 
                Festival.objects.filter(is_published=True, event_date__lt=timezone.localdate()).update(is_published=False)
                serializer.save()