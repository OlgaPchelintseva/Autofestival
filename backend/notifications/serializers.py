from rest_framework import serializers
from .models import ResultPublication, ResultDelivery, NotificationTemplate

class ResultPublicationSerializer(serializers.ModelSerializer):
    total_deliveries = serializers.IntegerField(read_only=True)
    sent_count = serializers.IntegerField(read_only=True)
    failed_count = serializers.IntegerField(read_only=True)
    pending_count = serializers.IntegerField(read_only=True)
    processing_count = serializers.IntegerField(read_only=True)
    festival_name = serializers.CharField(source='festival.name', read_only=True)
    user_name = serializers.SerializerMethodField()

    def get_user_name(self, obj):
        return obj.user.get_full_name() or obj.user.username

    class Meta:
        model = ResultPublication
        fields = ('id', 'created_at', 'festival', 'festival_name', 'user', 'user_name', 'status', 'type_publication', 'total_deliveries', 'sent_count', 'failed_count', 'pending_count', 'processing_count')
        read_only_fields = fields

class ResultDeliverySerializer(serializers.ModelSerializer):
    participant_name = serializers.SerializerMethodField()
    car_name = serializers.SerializerMethodField()
    car_status = serializers.SerializerMethodField()

    def get_participant_name(self, obj):
        return obj.application.user.get_full_name() or obj.application.user.username

    def get_car_name(self, obj):
        if obj.application_car:
            return f'{obj.application_car.brand} {obj.application_car.model}'
        return None

    def get_car_status(self, obj):
        if obj.application_car:
            return obj.application_car.published_status or obj.application_car.status
        return None

    class Meta:
        model = ResultDelivery
        fields = (
            'id', 'publication', 'application', 'channel', 'status',
            'attempts', 'last_error', 'sent_at', 'processing_started_at',
            'is_included', 'participant_name', 'car_name', 'car_status'
        )
        read_only_fields = fields

class NotificationTemplateSerializer(serializers.ModelSerializer):

    class Meta:
        model = NotificationTemplate
        fields = ('id', 'name', 'subject_line', 'text', 'image', 'created_at', 'type_template')
        read_only_fields = ('id', 'created_at', 'type_template')