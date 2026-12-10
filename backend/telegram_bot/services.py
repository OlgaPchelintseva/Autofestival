from aiohttp import ClientSession, ClientError, ContentTypeError
from json import JSONDecodeError
from .config import DJANGO_API_URL, TELEGRAM_BOT_SECRET

async def link_telegram_account(token, telegram_id):
    try:
        async with ClientSession() as session:
            async with session.post(DJANGO_API_URL, json={'token': token, 'telegram_id': telegram_id}, headers={'X-Telegram-Bot-Secret': TELEGRAM_BOT_SECRET}) as response:
                data = await response.json()
                return data
    except ContentTypeError as e:
        return {'error': f'Неподходящий формат ответа сервера: {e}'}
    except ClientError as e:
        return {'error': f'Ошибка HTTP-запроса: {e}'}
    except JSONDecodeError as e:
        return {'error': f'Не удалось разобрать JSON: {e}'}