from django.db import models
from django.utils import timezone
from django.contrib.auth.models import User
from django.core.validators import RegexValidator
import uuid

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

class TelegramLinkToken(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='telegram_link_tokens', verbose_name='Участник')
    application = models.ForeignKey('applicationForm.Application', on_delete=models.CASCADE, related_name='telegram_link_tokens', verbose_name='Заявка')
    token = models.UUIDField(default=uuid.uuid4, unique=True, editable=False, verbose_name='Токен')
    created_at = models.DateTimeField(auto_now_add=True, verbose_name='Дата и время создания')
    expires_at = models.DateTimeField(verbose_name='Дата и время истечения токена')
    used_at = models.DateTimeField(null=True, blank=True, verbose_name='Дата и время успешного использования токена')

    class Meta:
        verbose_name = 'Токен привязки Telegram'
        verbose_name_plural = 'Токены привязки Telegram'
        ordering = ['-created_at']

    def __str__(self):
        return f'Токен для участника {self.user.username}'