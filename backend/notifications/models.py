from django.db import models
from django.contrib.auth.models import User
from applicationForm.models import Application

class NotificationTemplate(models.Model):
    class TypeTemplate(models.TextChoices):
        APPROVED = 'approved', 'Одобрение автомобиля'
        REJECTED = 'rejected', 'Отказ в участии'
        INFO = 'info', 'Информационное уведомление'

    name = models.CharField(max_length=25, verbose_name='Название шаблона')
    subject_line = models.CharField(max_length=255, null=True, blank=True, verbose_name='Тема письма')
    text = models.TextField(verbose_name='Текст')
    image = models.ImageField(null=True, blank=True, verbose_name='Изображение')
    created_at = models.DateTimeField(auto_now_add=True, verbose_name='Дата создания')
    type_template = models.CharField(max_length=8, choices=TypeTemplate.choices, verbose_name='Тип шаблона')

    class Meta:
        verbose_name = 'Шаблон уведомления'
        verbose_name_plural = 'Шаблоны уведомлений'
        constraints = [
            models.UniqueConstraint(
                fields=['type_template'],
                condition=models.Q(type_template__in=['approved', 'rejected']),
                name='unique_type_approved_and_rejected'
            )
        ]

    def __str__(self):
        return f'Шаблон "{self.name}"'

class ResultPublication(models.Model):
    class Status(models.TextChoices):
        PROCESSING = 'processing', 'В обработке'
        COMPLETED = 'completed', 'Завершено'
        PARTIALLY_FAILED = 'partially_failed', 'Частично неудачно'
        FAILED = 'failed', 'Ошибка'
        DRAFT = 'draft', 'Черновик'

    class TypePublication(models.TextChoices):
        RESULTS = 'results', 'Рассылка результатов'
        INFORMATION = 'information', 'Информационная рассылка'

    created_at = models.DateTimeField(auto_now_add=True, verbose_name='Дата и время формирования рассылки')
    user = models.ForeignKey(User, on_delete=models.PROTECT, related_name='results', verbose_name='Отправитель')
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.DRAFT, verbose_name='Статус рассылки')
    festival = models.ForeignKey('festivals.Festival', on_delete=models.PROTECT, null=True, blank=True, related_name='results', verbose_name='Мероприятие')
    type_publication = models.CharField(max_length=11, choices=TypePublication.choices, default=TypePublication.RESULTS, verbose_name='Тип рассылки')
    template = models.ForeignKey(NotificationTemplate, on_delete=models.SET_NULL, null=True, blank=True, related_name='results', verbose_name='Шаблон рассылки')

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
        EXCLUDED = 'excluded', 'Исключено из рассылки'

    publication = models.ForeignKey(ResultPublication, on_delete=models.PROTECT, related_name='deliveries', verbose_name='Рассылка')
    application = models.ForeignKey('applicationForm.Application', on_delete=models.PROTECT, related_name='deliveries', verbose_name='Заявка')
    application_car = models.ForeignKey('applicationForm.ApplicationCar', on_delete=models.PROTECT, null=True, blank=True, related_name='deliveries', verbose_name='Автомобиль заявки')
    channel = models.CharField(max_length=10, choices=Application.NotifyChannel.choices, verbose_name='Канал отправки уведомления')
    status = models.CharField(max_length=15, default=Status.PENDING, choices=Status.choices, verbose_name='Статус отправки уведомления')
    attempts = models.PositiveIntegerField(default=0, verbose_name='Количество попыток отправки')
    last_error = models.TextField(null=True, blank=True, verbose_name='Текст последней ошибки')
    sent_at = models.DateTimeField(null=True, blank=True, verbose_name='Дата и время успешной отправки')
    processing_started_at = models.DateTimeField(null=True, blank=True, verbose_name='Дата и время начала обработки')
    is_included = models.BooleanField(default=True, verbose_name='Включено в рассылку')

    class Meta:
        verbose_name = 'Уведомление'
        verbose_name_plural = 'Уведомления'
        constraints = [
            models.UniqueConstraint(
                fields=['application_car', 'publication'],
                name='unique_application_car_in_publication'
            ),
        ]

    def __str__(self):
        return f'Уведомление к заявке {self.application}'