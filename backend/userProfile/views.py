from rest_framework import generics, status
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from .serializers import RegisterSerializer, ProfileSerializer
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework_simplejwt.exceptions import TokenError
from rest_framework_simplejwt.settings import api_settings
from .permissions import IsTelegramBot
from .services import link_telegram_account

class RegisterView(generics.CreateAPIView):
    serializer_class = RegisterSerializer
    permission_classes = (AllowAny, )

class ProfileView(generics.RetrieveUpdateAPIView):
    serializer_class = ProfileSerializer
    permission_classes = (IsAuthenticated, )

    def get_object(self):
        return self.request.user.profile

class LogoutView(APIView):
    permission_classes = (IsAuthenticated, )

    def post(self, request):
        if not request.data.get('refresh'):
            return Response({"error": "Refresh-токен не передан"}, status=status.HTTP_400_BAD_REQUEST)
        try:
            token = RefreshToken(request.data['refresh'])
            if token.get(api_settings.USER_ID_CLAIM) != getattr(request.user, api_settings.USER_ID_FIELD):
                return Response({'error': 'Токен не принадлежит текущему пользователю'},status=status.HTTP_400_BAD_REQUEST)
            token.blacklist()
        except TokenError:
            return Response({"error": 'Недействительный токен'}, status=status.HTTP_400_BAD_REQUEST)

        return Response(status=status.HTTP_204_NO_CONTENT)

class TelegramLinkView(APIView):
    permission_classes = (IsTelegramBot, )

    def post(self, request):
        token = request.data.get('token')
        telegram_id = request.data.get('telegram_id')

        if not token:
            return Response({"error": 'Токен должен быть передан.'}, status=status.HTTP_400_BAD_REQUEST)

        if not telegram_id:
            return Response({"error": 'Telegram-id должен быть передан.'}, status=status.HTTP_400_BAD_REQUEST)

        if type(telegram_id) is not int or telegram_id <= 0:
            return Response({"error": 'Значение Telegram-id некорректно.'}, status=status.HTTP_400_BAD_REQUEST)

        try:
            application = link_telegram_account(token, telegram_id)
        except ValueError as e:
            return Response({'error': str(e)}, status=status.HTTP_400_BAD_REQUEST)
        return Response({'success': True, 'application_id': application.id}, status=status.HTTP_200_OK)

class TelegramUnlinkView(APIView):
    permission_classes = (IsAuthenticated, )

    def patch(self, request):
        profile = request.user.profile
        if profile.telegram_linked and profile.telegram_id is not None:
            profile.telegram_id = None
            profile.telegram_linked = False
            profile.save(update_fields=['telegram_id', 'telegram_linked'])
            return Response({'detail': 'Аккаунт Telegram успешно отвязан от профиля.'}, status=status.HTTP_200_OK)
        return Response({'error': 'К профилю не привязан аккаунт Telegram'}, status=status.HTTP_400_BAD_REQUEST) 
           