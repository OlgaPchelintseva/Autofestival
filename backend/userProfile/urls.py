from django.urls import path
from .views import RegisterView, LogoutView, ProfileView, TelegramLinkView, TelegramUnlinkView
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView

app_name = 'userProfile'

urlpatterns = [
    path('login/', TokenObtainPairView.as_view(), name='token_obtain_pair'),
    path('token/refresh/', TokenRefreshView.as_view(), name='token_refresh_view'),
    path('register/', RegisterView.as_view(), name='register'),
    path('logout/', LogoutView.as_view(), name='logout'),
    path('my-profile/', ProfileView.as_view(), name='my_profile'),
    path('telegram/link/', TelegramLinkView.as_view(), name='telegram_link'),
    path('telegram/unlink/', TelegramUnlinkView.as_view(), name='telegram_unlink'),
]