from rest_framework.permissions import BasePermission
from django.conf import settings
import secrets

class IsOrganizer(BasePermission):
    def has_permission(self, request, view):
        if not request.user.is_authenticated:
            return False

        if not hasattr(request.user, 'profile'):
            return False

        if request.user.profile.is_currently_blocked():
            return False

        return request.user.profile.is_organizer

class IsTelegramBot(BasePermission):
    def has_permission(self, request, view):
        received_secret = request.headers.get('X-Telegram-Bot-Secret')
        if not received_secret:
            return False
        
        if not secrets.compare_digest(received_secret, settings.TELEGRAM_BOT_SECRET):
            return False
        return True