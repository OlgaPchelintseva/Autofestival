from django.db import models
from django.contrib.auth.models import User
from applicationForm.models import Application

class ResultPublication(models.Model):
    class Status(models.TextChoices):
        PROCESSING = 'processing', 'В обработке'
        COMPLETED = 'completed', 'Завершено'
        PARTIALLY_FAILED = 'partially_failed', 'Частично неудачно'
        FAILED = 'failed', 'Ошибка'

    created_at = models.DateTimeField(auto_now_add=True, verbose_name='Дата и время запуска рассылки')
    user = models.ForeignKey(User, on_delete=models.PROTECT, related_name='results', verbose_name='Отправитель')
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.PROCESSING, verbose_name='Статус рассылки')

    class Meta:
        verbose_name = 'Массовая рассылка'
        verbose_name_plural = 'Массовые рассылки'
        ordering = ['-created_at']

    def __str__(self):
        return f'Рассылка №{self.pk} от {self.created_at.date()}'

class ResultDelivery(models.Model):
    class Status(models.TextChoices):
        PENDING = 'pending', 'Ожидает отправки'
        PROCESSING = 'processing', 'В процессе отправки'
        SENT = 'sent', 'Отправлено'
        FAILED = 'failed', 'Ошибка'

    publication = models.ForeignKey(ResultPublication, on_delete=models.PROTECT, related_name='deliveries', verbose_name='Рассылка')
    application = models.ForeignKey(Application, on_delete=models.PROTECT, related_name='deliveries', verbose_name='Заявка')
    channel = models.CharField(max_length=10, choices=Application.NotifyChannel.choices, verbose_name='Канал отправки уведомления')
    status = models.CharField(max_length=15, default=Status.PENDING, choices=Status.choices, verbose_name='Статус отправки уведомления')
    attempts = models.PositiveIntegerField(default=0, verbose_name='Количество попыток отправки')
    last_error = models.TextField(null=True, blank=True, verbose_name='Текст последней ошибки')
    sent_at = models.DateTimeField(null=True, blank=True, verbose_name='Дата и время успешной отправки')
    processing_started_at = models.DateTimeField(null=True, blank=True, verbose_name='Дата и время начала обработки')

    class Meta:
        verbose_name = 'Уведомление'
        verbose_name_plural = 'Уведомления'
        constraints = [
            models.UniqueConstraint(
                fields=['application', 'publication'],
                name='unique_application_in_publication'
            ),
        ]

    def __str__(self):
        return f'Уведомление к заявке {self.application}'