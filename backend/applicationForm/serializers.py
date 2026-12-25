from rest_framework import serializers
from .models import Application, ApplicationCar
from cars.models import Car
from django.utils import timezone
from django.db import transaction
from django.contrib.auth.models import User
from cars.serializers import CarImageSerializer

class ApplicationCarStatusSerializer(serializers.ModelSerializer):
    class Meta:
        model = ApplicationCar
        fields = ('id', 'status')
        read_only_fields = ('id', )

class ApplicationCarSerializer(serializers.ModelSerializer):
    class Meta:
        model = ApplicationCar
        fields = ('id', 'application', 'car', 'published_status', 'brand', 'model', 'year', 'license_plate')
        read_only_fields = fields

class ApplicationCarOrganizerSerializer(serializers.ModelSerializer):
    description = serializers.SerializerMethodField()
    images = serializers.SerializerMethodField()

    class Meta:
        model = ApplicationCar
        fields = ('id', 'application', 'car', 'status', 'brand', 'model', 'year', 'license_plate', 'description', 'images')
        read_only_fields = fields

    def get_description(self, obj):
        if obj.car is None:
            return None
        return obj.car.description

    def get_images(self, obj):
        if obj.car is None:
            return []
        images = obj.car.images.all()
        return CarImageSerializer(images, many=True).data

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

class ApplicationUserInfoSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ('id', 'first_name', 'last_name')
        read_only_fields = fields


class ApplicationOrganizerSerializer(serializers.ModelSerializer):
    cars_info = ApplicationCarOrganizerSerializer(source='cars', many=True, read_only=True)
    user = ApplicationUserInfoSerializer(read_only=True)
    festival_name = serializers.CharField(source='festival.name', read_only=True)

    class Meta:
        model = Application
        fields = ('id', 'user', 'festival', 'festival_name', 'notify_channel', 'created_at', 'updated_at', 'payment_id', 'payment_status', 'paid_at', 'cars_info')
        read_only_fields = fields

class ApplicationCarWriteSerializer(serializers.ModelSerializer):
    car = serializers.PrimaryKeyRelatedField(queryset=Car.objects.all(), allow_null=False)
    class Meta:
        model = ApplicationCar
        fields = ('id', 'car', 'brand', 'model', 'year', 'license_plate')
        read_only_fields = ('id', 'brand', 'model', 'year', 'license_plate')

    def validate_car(self, value):
        user = self.context['request'].user
        if user != value.user:
            raise serializers.ValidationError('В заявку можно добавить только свой автомобиль!')
        return value

    def validate_registration(self, application):
        today = timezone.localdate()
        festival = application.festival

        if not festival.is_currently_active() or not (festival.registration_start <= today <= festival.registration_end):
            raise serializers.ValidationError('Регистрация на фестиваль закрыта!')

    def create(self, validated_data):
        with transaction.atomic():
            car = validated_data.pop('car')
            application = validated_data.pop('application')

            self.validate_registration(application)
            if ApplicationCar.objects.filter(car=car, application=application).exists():
                raise serializers.ValidationError('Этот автомобиль уже добавлен в заявку!')

            application_car = ApplicationCar.objects.create(
                application=application,
                car=car,
                brand=car.brand,
                model=car.model,
                year=car.year,
                license_plate=car.license_plate
            )
        return application_car

    def update(self, instance, validated_data):
        with transaction.atomic():
            if instance.status != ApplicationCar.Status.PENDING:
                raise serializers.ValidationError('Нельзя изменять автомобиль, решение по которому уже принято!')
            
            self.validate_registration(instance.application)

            car = validated_data.get('car', instance.car)

            if car is None:
                raise serializers.ValidationError('Автомобиль удалён из гаража. Выберите другой автомобиль.')

            if ApplicationCar.objects.filter(car=car, application=instance.application).exclude(pk=instance.pk).exists():
                raise serializers.ValidationError('Этот автомобиль уже добавлен в заявку!')

            instance.car = car
            instance.brand = car.brand
            instance.model = car.model
            instance.year = car.year
            instance.license_plate = car.license_plate 
            
            instance.save()
        return instance
