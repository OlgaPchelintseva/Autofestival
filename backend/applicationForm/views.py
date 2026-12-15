from rest_framework import generics, serializers, status
from rest_framework.permissions import IsAuthenticated
from django.shortcuts import get_object_or_404
from django.db import transaction
from django.utils import timezone
from userProfile.permissions import IsOrganizer
from .models import Application, ApplicationCar
from .serializers import ApplicationSerializer, ApplicationCarStatusSerializer, ApplicationCarWriteSerializer, ApplicationOrganizerSerializer
from userProfile.services import create_telegram_link_token
from rest_framework.response import Response
from django.conf import settings

def get_application(application_pk, user):
    return get_object_or_404(Application, pk=application_pk, user=user)

class ApplicationCarCreateView(generics.CreateAPIView):
    serializer_class = ApplicationCarWriteSerializer
    permission_classes = (IsAuthenticated, )

    def perform_create(self, serializer):
        application = get_application(application_pk=self.kwargs['application_pk'], user=self.request.user)
        serializer.save(application=application)

class ApplicationCarUpdateView(generics.UpdateAPIView):
    serializer_class = ApplicationCarWriteSerializer
    permission_classes = (IsAuthenticated, )

    def get_queryset(self):
        return ApplicationCar.objects.filter(application_id=self.kwargs['application_pk'], application__user=self.request.user)

class ApplicationCarDeleteView(generics.DestroyAPIView):
    permission_classes = (IsAuthenticated, )

    def get_queryset(self):
        return ApplicationCar.objects.filter(application_id=self.kwargs['application_pk'], application__user=self.request.user)

    def perform_destroy(self, instance):
        with transaction.atomic():
            if instance.status != ApplicationCar.Status.PENDING:
                raise serializers.ValidationError('Нельзя изменять автомобиль, решение по которому уже принято!')

            application = instance.application
            festival = application.festival
            if not festival.is_currently_active() or not (festival.registration_start <= timezone.localdate() <= festival.registration_end):
                raise serializers.ValidationError('Регистрация на фестиваль закрыта!')

            if application.cars.count() == 1:
                application.delete()
            else:
                instance.delete()

class ApplicationCarStatusUpdateView(generics.UpdateAPIView):
    serializer_class = ApplicationCarStatusSerializer
    permission_classes = (IsAuthenticated, IsOrganizer, )

    def get_queryset(self):
        return ApplicationCar.objects.all()

    def perform_update(self, serializer):
        festival = serializer.instance.application.festival
        if timezone.localdate() > festival.event_date:
            raise serializers.ValidationError('Мероприятие завершено, правки вносить невозможно.')
        serializer.save()

class ApplicationListView(generics.ListAPIView):
    serializer_class = ApplicationOrganizerSerializer
    permission_classes = (IsAuthenticated, IsOrganizer, )

    def get_queryset(self):
        return Application.objects.all()

class ApplicationUserListView(generics.ListAPIView):
    serializer_class = ApplicationSerializer
    permission_classes = (IsAuthenticated, )

    def get_queryset(self):
        return Application.objects.filter(user=self.request.user)

class ApplicationUserDetailView(generics.RetrieveAPIView):
    serializer_class = ApplicationSerializer
    permission_classes = (IsAuthenticated, )

    def get_queryset(self):
        return Application.objects.filter(user=self.request.user, id=self.kwargs['application_pk'])

class ApplicationCreateView(generics.CreateAPIView):
    serializer_class = ApplicationSerializer
    permission_classes = (IsAuthenticated, )

    def perform_create(self, serializer):
        with transaction.atomic():
            application = serializer.save(user=self.request.user)
            profile = self.request.user.profile
            if serializer.validated_data['notify_channel'] == Application.NotifyChannel.TELEGRAM and not profile.telegram_linked and profile.telegram_id is None:
                self.telegram_token = create_telegram_link_token(self.request.user, application)
                
    def create(self, request, *args, **kwargs):
        self.telegram_token = None
        response = super().create(request, *args, **kwargs)

        if self.telegram_token is not None:
            uuid = self.telegram_token.token
            response.data['telegram_link'] = f'https://t.me/{settings.TELEGRAM_BOT_USERNAME}?start={uuid}'
        return response

class ApplicationOrganizerDetailView(generics.RetrieveAPIView):
    serializer_class = ApplicationOrganizerSerializer
    permission_classes = (IsAuthenticated, IsOrganizer)
    lookup_url_kwarg = 'application_pk'
    
    def get_queryset(self):
        return Application.objects.all()