from django.db import models
from django.utils import timezone
from django.contrib.auth.models import User
from django.core.validators import RegexValidator

phone_validator = RegexValidator(regex=r'^\d{11}$', message='Номер должен содержать 11 цифр')

class Profile(models.Model):
    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name='profile', verbose_name='Участник')
    phone = models.CharField(max_length=11, validators=[phone_validator], unique=True, verbose_name='Номер телефона')
    city = models.CharField(max_length=20, blank=True, verbose_name='Город')

    telegram_id = models.PositiveBigIntegerField(unique=True, null=True, blank=True, verbose_name='Телеграм-id')
    telegram_linked = models.BooleanField(default=False, verbose_name='Обратная связь через телеграм')

    is_organizer = models.BooleanField(default=False, verbose_name='Организатор')
    is_blocked = models.BooleanField(default=False, verbose_name='Заблокирован')
    blocked_until = models.DateTimeField(null=True, blank=True, verbose_name='Заблокирован до')

    class Meta:
        verbose_name = 'Профиль'
        verbose_name_plural = 'Профили'
        ordering = ['user__last_name', 'user__first_name']

    def __str__(self):
        return f'Профиль {self.user.get_full_name()}'

    def is_currently_blocked(self):
        if not self.is_blocked:
            return False
        if self.blocked_until and timezone.now() > self.blocked_until:
            self.is_blocked = False
            self.blocked_until = None
            self.save()
            return False
        return True