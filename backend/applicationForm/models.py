from django.db import models
from django.contrib.auth.models import User
from festivals.models import Festival
from cars.models import Car
from django.core.validators import MinValueValidator

class Application(models.Model):
    class NotifyChannel(models.TextChoices):
        EMAIL = 'email', 'Email'
        TELEGRAM = 'telegram', 'Telegram'

    class PaymentStatus(models.TextChoices):
        UNPAID = 'unpaid', 'не оплачено'
        PAID = 'paid', 'оплачено'

    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='applications', verbose_name='Участник')
    festival = models.ForeignKey(Festival, on_delete=models.PROTECT, related_name='applications', verbose_name='Автофестиваль')
    notify_channel = models.CharField(max_length=10, default=NotifyChannel.EMAIL, choices=NotifyChannel.choices, verbose_name='Канал обратной связи')
    created_at = models.DateTimeField(auto_now_add=True, verbose_name='Дата подачи заявки')
    updated_at = models.DateTimeField(auto_now=True, verbose_name='Время обновления заявки')
    
    payment_id = models.CharField(max_length=100, null=True, blank=True, verbose_name='Идентификатор платежа')
    payment_status = models.CharField(max_length=10, default=PaymentStatus.UNPAID, choices=PaymentStatus.choices, verbose_name='Статус оплаты')
    paid_at = models.DateTimeField(null=True, blank=True, verbose_name='Дата оплаты')
    
    class Meta:
        verbose_name = 'Заявка'
        verbose_name_plural = 'Заявки'
        ordering = ['-created_at']
        constraints = [
            models.UniqueConstraint(
                fields=['user', 'festival'],
                name='unique_user_festival_application'
            )
        ]

    def __str__(self):
        return f'Заявка №{self.pk} — {self.festival}'
    
class ApplicationCar(models.Model):
    class Status(models.TextChoices):
        PENDING = 'pending', 'На рассмотрении'
        APPROVED = 'approved', 'Одобрено'
        REJECTED = 'rejected', 'Отказано'

    application = models.ForeignKey(Application, on_delete=models.CASCADE, related_name='cars', verbose_name='Заявка')
    car = models.ForeignKey(Car, on_delete=models.SET_NULL, null=True, blank=True, related_name='applications', verbose_name='Автомобиль')
    status = models.CharField(max_length=10, default=Status.PENDING, choices=Status.choices, verbose_name='Статус автомобиля')
    published_status = models.CharField(max_length=10, choices=Status.choices, null=True, blank=True, verbose_name='Опубликованный статус автомобиля')
    
    # Если участник изменит информацию об авто в ЛК или удалит ее, в старых заявках сохранится инфа об авто для истории
    brand = models.CharField(max_length=30, verbose_name='Марка авто')
    model = models.CharField(max_length=30, verbose_name='Модель авто')
    year = models.PositiveIntegerField(validators=[MinValueValidator(1900)], verbose_name='Год выпуска')
    license_plate = models.CharField(max_length=12, verbose_name='Гос. номер')
    
    class Meta:
        verbose_name = 'Автомобиль из заявки'
        verbose_name_plural = 'Автомобили из заявки'
        constraints = [
            models.UniqueConstraint(
                fields=['application', 'car'],
                name='unique_car_in_application'),
        ]

    def __str__(self):
        return f'{self.brand} {self.model} — заявка №{self.application_id}'