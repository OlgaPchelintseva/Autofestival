from django.db import models
from django.contrib.auth.models import User
from django.core.validators import MinValueValidator

class Car(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='cars' , verbose_name='Владелец')
    brand = models.CharField(max_length=30, verbose_name='Марка авто')
    model = models.CharField(max_length=30, verbose_name='Модель авто')
    year = models.PositiveIntegerField(validators=[MinValueValidator(1900)], verbose_name='Год выпуска')
    license_plate = models.CharField(max_length=12, verbose_name='Гос. номер')
    description = models.TextField(max_length=800, blank=True, verbose_name='Описание авто')
    created_at = models.DateTimeField(auto_now_add=True, verbose_name='Дата создания')

    class Meta:
        verbose_name = 'Автомобиль'
        verbose_name_plural = 'Автомобили'
        ordering = ['-created_at']

    def __str__(self):
        return f'{self.brand} {self.model}'

class CarImage(models.Model):
    car = models.ForeignKey(Car, on_delete=models.CASCADE, related_name='images', verbose_name='Автомобиль')
    image = models.ImageField(upload_to='cars/%Y/%m/', verbose_name='Фотография')
    is_main = models.BooleanField(default=False, verbose_name='Главная фотография')
    order = models.PositiveSmallIntegerField(default=0, verbose_name='Порядок фотографии в альбоме')

    class Meta:
        verbose_name = 'Фотография автомобиля'
        verbose_name_plural = 'Фотографии автомобилей'
        constraints = [
            models.UniqueConstraint(
                fields=['car'],
                condition=models.Q(is_main=True),
                name='one_main_image_per_car'
            )
        ]
        ordering = ['-is_main', 'order']

    def __str__(self):
        return f'Фотография автомобиля: {self.car}'