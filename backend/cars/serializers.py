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

    def validate_image(self, value):
        if value.size > 10*1024*1024:
            raise serializers.ValidationError('Размер загружаемого файла не может быть больше 10Мб.')
        
        try:
            with Image.open(value) as image:

                allowed_formats = ('JPEG', 'PNG', 'WEBP')
                if image.format not in allowed_formats:
                    raise serializers.ValidationError('Недопустимый формат изображения.')

                width, height = image.size
                if width > 4000 or height > 4000:
                    raise serializers.ValidationError('Размер загружаемого файла превышает допустимые значения.')
                
                image.verify()

            with Image.open(value) as image:
                image.load()    

        except UnidentifiedImageError:
            raise serializers.ValidationError('Загруженный файл не является изображением')
        except OSError:
            raise serializers.ValidationError('Загруженный файл поврежден.')
        finally:
            value.seek(0)
        return value

    def create(self, validated_data):
        uploaded_file = validated_data['image']
        

        with Image.open(uploaded_file) as image:
            name, _ = os.path.splitext(uploaded_file.name)
            image_format = image.format

            image = ImageOps.exif_transpose(image)
            image.thumbnail((1920, 1920), Image.Resampling.LANCZOS)

            buffer = BytesIO()
            save_options = {}
            if image_format == 'JPEG':
                save_options = {'quality': 85, 'optimize': True}
            elif image_format == 'PNG':
                save_options = {'optimize': True}
            elif image_format == 'WEBP':
                save_options = {'quality': 85, 'method': 6}

            extensions = {
                'JPEG': '.jpg',
                'PNG': '.png',
                'WEBP': '.webp',
            }

            new_name = name + extensions[image_format]

            image.save(buffer, format=image_format, **save_options)
            buffer.seek(0)

        content = ContentFile(buffer.getvalue(), name=new_name)
        validated_data['image'] = content

        car = validated_data['car']
        last_image = car.images.order_by('-order').first()
        if last_image is None:
            order = 0
        else:
            order = last_image.order + 1
        validated_data['order'] = order
        
        return super().create(validated_data)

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