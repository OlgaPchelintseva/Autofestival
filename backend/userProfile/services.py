from datetime import timedelta
from django.utils import timezone
from .models import TelegramLinkToken, Profile
from uuid import UUID
from django.db import transaction, IntegrityError


def create_telegram_link_token(user, application):
    token = TelegramLinkToken.objects.create(
        user=user, 
        application=application, 
        expires_at=timezone.now() + timedelta(minutes=10)
    )
    return token

def parse_telegram_link_token(token):
    try:
        token = UUID(str(token))
    except (ValueError, TypeError) as e:
        raise ValueError('Некорректный токен') from e
    return token

def get_valid_telegram_link_token(token):
    token = parse_telegram_link_token(token)
    return TelegramLinkToken.objects.filter(token=token, used_at__isnull=True, expires_at__gt=timezone.now()).select_related('user', 'application').first()

def link_telegram_account(token, telegram_id):
    try:
        token = parse_telegram_link_token(token)
        with transaction.atomic():
            try:
                token_tg = TelegramLinkToken.objects.select_for_update().get(token=token, used_at__isnull=True, expires_at__gt=timezone.now())
            except TelegramLinkToken.DoesNotExist as e:
                raise ValueError('Токен недействителен или срок его действия истёк.') from e

            profile = Profile.objects.select_for_update().get(user=token_tg.user)
            if profile.telegram_linked or profile.telegram_id is not None:
                raise ValueError('К аккаунту Autofestival уже привязан Telegram. Сначала отвяжите предыдущий аккаунт')
            
            profile.telegram_id = telegram_id
            profile.telegram_linked = True
            profile.save(update_fields=['telegram_id', 'telegram_linked'])

            token_tg.used_at = timezone.now()
            token_tg.save(update_fields=['used_at'])

            return token_tg.application
    except IntegrityError as e:
        raise ValueError('Профиль с таким telegram id уже существует.') from e