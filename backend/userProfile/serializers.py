from django.contrib.auth.models import User
from .models import Profile
from rest_framework import serializers
from rest_framework.validators import UniqueValidator
from django.contrib.auth.password_validation import validate_password
from django.core.validators import RegexValidator
from django.db import transaction
from django.core.exceptions import ValidationError as DjangoValidationError

phone_validator = RegexValidator(regex=r'^\d{11}$', message='Номер должен содержать 11 цифр')

class ProfileSerializer(serializers.ModelSerializer):
    phone = serializers.CharField(max_length=11, validators=[UniqueValidator(queryset=Profile.objects.all()), phone_validator])
    user_id = serializers.IntegerField(source='user.id', read_only=True)
    username = serializers.CharField(source='user.username', read_only=True)
    email = serializers.EmailField(source='user.email')
    first_name = serializers.CharField(source='user.first_name')
    last_name = serializers.CharField(source='user.last_name')

    class Meta:    
        model = Profile
        fields = ('id', 'phone', 'city', 'telegram_linked', 'telegram_id', 'is_organizer', 'is_blocked', 'blocked_until' ,'user_id', 'username', 'email', 'last_name', 'first_name')
        extra_kwargs = {'city': {'required': False}}
        read_only_fields = ('id', 'telegram_linked', 'is_organizer', 'username', 'user_id', 'telegram_id', 'is_blocked', 'blocked_until')

    def update(self, instance, validated_data):
        with transaction.atomic():
            user_data = validated_data.pop('user', {})
            user = instance.user

            user.first_name = user_data.get('first_name', user.first_name)
            user.last_name = user_data.get('last_name', user.last_name)
            user.email = user_data.get('email', user.email)
            user.save()

            return super().update(instance, validated_data)
    
    def validate_email(self, value):
        queryset = User.objects.filter(email__iexact=value)

        if self.instance:
            queryset = queryset.exclude(pk=self.instance.user_id)

        if queryset.exists():
            raise serializers.ValidationError('Такой email уже существует')

        return value

class ProfileRegistrationSerializer(serializers.ModelSerializer):
    phone = serializers.CharField(max_length=11, validators=[UniqueValidator(queryset=Profile.objects.all()), phone_validator])

    class Meta:
        model = Profile
        fields = ('phone', 'city')
        extra_kwargs = {'city': {'required': False}}

class RegisterSerializer(serializers.ModelSerializer):
    password2 = serializers.CharField(write_only=True)
    password = serializers.CharField(write_only=True)
    username = serializers.CharField(max_length=30, validators=[UniqueValidator(queryset=User.objects.all())])
    profile = ProfileRegistrationSerializer()

    class Meta:
        model = User
        fields = ('id', 'username', 'email', 'password', 'password2', 'first_name', 'last_name', 'profile')
        read_only_fields = ('id', )
        extra_kwargs = {'first_name': {'required': True, 'allow_blank': False}, 'last_name': {'required': True, 'allow_blank': False}, 'email': {'required': True, 'allow_blank': False}, }

    def validate(self, attrs):
        password = attrs['password']
        password2 = attrs['password2']
        if password != password2:
            raise serializers.ValidationError('Пароли не совпадают')
        user = User(
            username=attrs['username'],
            email=attrs['email'],
            first_name=attrs['first_name'],
            last_name=attrs['last_name']
        )
        try:
            validate_password(password, user=user)
        except DjangoValidationError as error:
            raise serializers.ValidationError({'password': error.messages})
        return attrs

    def validate_email(self, value):
        queryset = User.objects.filter(email__iexact=value)

        if self.instance:
            queryset = queryset.exclude(pk=self.instance.id)

        if queryset.exists():
            raise serializers.ValidationError('Такой email уже существует')
        return value

    def create(self, validated_data):
        with transaction.atomic():
            profile_data = validated_data.pop('profile')
            validated_data.pop('password2')
            user = User.objects.create_user(
                username=validated_data['username'],
                email=validated_data['email'],
                password=validated_data['password'],
                first_name=validated_data['first_name'],
                last_name=validated_data['last_name']
            )
            Profile.objects.create(
                user=user,
                **profile_data
            )
        return user