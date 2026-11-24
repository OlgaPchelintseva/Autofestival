from django.contrib import admin
from .models import Profile
from django.contrib.auth.models import User
from django.contrib.auth.admin import UserAdmin

class ProfileInline(admin.StackedInline):
    model = Profile
    can_delete = False
    fields = ('phone', 'telegram_id', 'telegram_linked', 'is_organizer', 'is_blocked', 'blocked_until')

class CustomUserAdmin(UserAdmin):
    inlines = [ProfileInline]
    list_display = ('username', 'email', 'first_name', 'last_name', 'is_staff', 'is_organizer', 'is_blocked')

    @admin.display(boolean=True, description='Организатор')
    def is_organizer(self, obj):
        if hasattr(obj, 'profile'):
            return obj.profile.is_organizer
        return False

    @admin.display(boolean=True, description='Заблокирован')
    def is_blocked(self, obj):
        if hasattr(obj, 'profile'):
            return obj.profile.is_blocked
        return False

admin.site.unregister(User)
admin.site.register(User, CustomUserAdmin)