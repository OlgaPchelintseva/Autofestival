from rest_framework import serializers
from .models import Car, CarImage
from django.utils import timezone
from PIL import Image, UnidentifiedImageError, ImageOps
from io import BytesIO
from django.core.files.base import ContentFile
import os

class CarImageSerializer(serializers.ModelSerializer):
    class Meta:
        model = CarImage
        fields = ('id', 'image', 'is_main', 'order')
        read_only_fields = ('id', 'order', 'is_main')

class CarSerializer(serializers.ModelSerializer):
    images = CarImageSerializer(many=True, read_only=True)
    class Meta:
        model = Car
        fields = ('id', 'user', 'brand', 'model', 'year', 'license_plate', 'description', 'created_at', 'images')
        read_only_fields = ('id', 'user', 'created_at')

    def validate_year(self, value):
        current_year = timezone.localdate().year
        if value > current_year:
            raise serializers.ValidationError('Год выпуска автомобиля не может быть больше, чем текущий год!')
        return value