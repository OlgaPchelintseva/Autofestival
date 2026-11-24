from rest_framework import serializers
from .models import Application, ApplicationCar
from cars.models import Car
from django.utils import timezone
from django.db import transaction

class ApplicationCarStatusSerializer(serializers.ModelSerializer):
    class Meta:
        model = ApplicationCar
        fields = ('id', 'status')
        read_only_fields = ('id', )

class ApplicationCarSerializer(serializers.ModelSerializer):
    class Meta:
        model = ApplicationCar
        fields = ('id', 'application', 'car', 'status', 'brand', 'model', 'year', 'license_plate')
        read_only_fields = fields

class ApplicationSerializer(serializers.ModelSerializer):
    cars = serializers.PrimaryKeyRelatedField(many=True, queryset=Car.objects.all(), write_only=True, allow_empty=False)
    cars_info = ApplicationCarSerializer(source='cars', many=True, read_only=True)

    class Meta:
        model = Application
        fields = ('id', 'user', 'festival', 'notify_channel', 'created_at', 'updated_at', 'payment_id', 'payment_status', 'paid_at', 'cars', 'cars_info')
        read_only_fields = ('id', 'user', 'created_at', 'updated_at', 'payment_id', 'payment_status', 'paid_at', 'cars_info') 

    def validate_cars(self, value):
        user = self.context['request'].user

        if len(value) > len({car.pk for car in value}):
            raise serializers.ValidationError('Автомобиль можно добавить в заявку только один раз!')

        for car in value:
            if user != car.user:
                raise serializers.ValidationError('В заявку можно добавить только свой автомобиль!')
        return value

    def validate(self, attrs):
        festival = attrs['festival']
        cars = attrs['cars']
        user = self.context['request'].user

        if Application.objects.filter(user=user, festival=festival).exists():
            raise serializers.ValidationError('Заявка на фестиваль уже отправлена.')

        for car in cars:
            if ApplicationCar.objects.filter(car=car, application__user=user, application__festival=festival).exists():
                raise serializers.ValidationError('Нельзя регистрировать автомобиль на один фестиваль дважды!')

        today = timezone.localdate()
        if not festival.is_currently_active() or not (festival.registration_start <= today <= festival.registration_end):
            raise serializers.ValidationError('Невозможно зарегистрировать заявку на фестиваль!')
        
        return attrs

    def create(self, validated_data):
        with transaction.atomic():
            cars = validated_data.pop('cars')
            application = Application.objects.create(**validated_data)

            for car in cars:
                ApplicationCar.objects.create(
                    application=application,
                    car=car,
                    brand=car.brand,
                    model=car.model,
                    year=car.year,
                    license_plate=car.license_plate
                )
        return application
