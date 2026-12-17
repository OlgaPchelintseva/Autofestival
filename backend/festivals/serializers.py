from rest_framework import serializers
from .models import Festival
from django.utils import timezone

class FestivalSerializer(serializers.ModelSerializer):
    is_currently_active = serializers.SerializerMethodField()

    class Meta:
        model = Festival
        fields = ('id', 'name', 'location', 'event_date', 'registration_start', 'registration_end', 'ticket_price', 'description', 'poster', 'is_published', 'is_currently_active')
        read_only_fields = ('id', )

    def get_is_currently_active(self, obj):
        return obj.is_currently_active()

    def validate(self, attrs):
        event_date = attrs.get('event_date', self.instance.event_date if self.instance else None)
        registration_start = attrs.get('registration_start', self.instance.registration_start if self.instance else None)
        registration_end = attrs.get('registration_end', self.instance.registration_end if self.instance else None)
        is_published = attrs.get('is_published', self.instance.is_published if self.instance else None)

        if registration_end and event_date and registration_end > event_date:
            raise serializers.ValidationError('Дата окончания регистрации не может быть позднее даты мероприятия.')
        if registration_start and registration_end and registration_start > registration_end:
            raise serializers.ValidationError('Дата начала регистрации не может быть позднее даты окончания.')

        if event_date and is_published and event_date < timezone.localdate():
            raise serializers.ValidationError('Невозможно опубликовать фестиваль, дата которого уже прошла.')
        
        return attrs

    def validate_is_published(self, value):
        if not value:
            return value
        
        published_festivals = Festival.objects.filter(is_published = True, event_date__gte=timezone.localdate())

        if self.instance:
            published_festivals = published_festivals.exclude(pk=self.instance.pk)
        if published_festivals.exists():
            raise serializers.ValidationError('Невозможно опубликовать несколько фестивалей одновременно!')
        
        return value
    