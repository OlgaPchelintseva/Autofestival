from django.db import models
from django.utils import timezone
from django.core.exceptions import ValidationError

class Festival(models.Model):
    name = models.CharField(max_length=30, verbose_name='Название фестиваля')
    location = models.CharField(max_length=100, verbose_name='Место проведения')
    event_date = models.DateField(verbose_name='Дата мероприятия')
    registration_start = models.DateField(verbose_name='Дата начала регистрации')
    registration_end = models.DateField(verbose_name='Дата окончания регистрации')
    ticket_price = models.PositiveIntegerField(verbose_name='Стоимость билета')
    description = models.TextField(max_length=400, verbose_name='Описание мероприятия')
    poster = models.ImageField(upload_to='festivals/posters/%y/%m/', null=True, blank=True, verbose_name='Афиша фестиваля')
    is_published = models.BooleanField(default=False, verbose_name='Опубликован')

    def is_currently_active(self):
        if not self.is_published:
            return False
        if timezone.localdate() > self.event_date:
            return False
        return True

    def clean(self):
        if (self.registration_start and self.registration_end and self.registration_start > self.registration_end):
            raise ValidationError('Дата начала регистрации не может быть позднее даты окончания.')
        if (self.registration_end and self.event_date and self.registration_end > self.event_date):
            raise ValidationError('Дата окончания регистрации не может быть позднее даты мероприятия.')

    def __str__(self):
        return f'{self.name} - {self.event_date}'

    class Meta:
        verbose_name = 'Автофестиваль'
        verbose_name_plural = 'Автофестивали'
        ordering = ['-event_date']
        constraints = [
            models.UniqueConstraint(
                fields=['is_published'],
                condition=models.Q(is_published=True),
                name='only_one_published_festival'
            )
        ]