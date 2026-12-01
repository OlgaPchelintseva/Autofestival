from os import getenv
from dotenv import load_dotenv
from pathlib import Path
from aiogram.client.session.aiohttp import AiohttpSession

from aiogram import Bot

load_dotenv(Path(__file__).resolve().parent.parent / '.env')

PROXY = "http://127.0.0.1:3066"
BOT_TOKEN = getenv("TELEGRAM_BOT_TOKEN")
if not BOT_TOKEN:
    raise ValueError('TELEGRAM_BOT_TOKEN не найден')

session = AiohttpSession(proxy=PROXY)
bot = Bot(token=BOT_TOKEN, session=session)