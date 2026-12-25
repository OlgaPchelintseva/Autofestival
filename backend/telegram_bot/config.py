from os import getenv
from dotenv import load_dotenv
from pathlib import Path
from aiogram.client.session.aiohttp import AiohttpSession

from aiogram import Bot

load_dotenv(Path(__file__).resolve().parent.parent.parent / '.env')

TELEGRAM_PROXY_URL = getenv('TELEGRAM_PROXY_URL')

DJANGO_API_URL = getenv('DJANGO_API_URL')
if not DJANGO_API_URL:
    raise ValueError('DJANGO_API_URL не найден')
TELEGRAM_BOT_SECRET = getenv('TELEGRAM_BOT_SECRET')
if not TELEGRAM_BOT_SECRET:
    raise ValueError('TELEGRAM_BOT_SECRET не найден')
BOT_TOKEN = getenv('TELEGRAM_BOT_TOKEN')
if not BOT_TOKEN:
    raise ValueError('TELEGRAM_BOT_TOKEN не найден')

session = AiohttpSession(proxy=TELEGRAM_PROXY_URL)
bot = Bot(token=BOT_TOKEN, session=session)