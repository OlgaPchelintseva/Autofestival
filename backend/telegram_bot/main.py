import asyncio
import logging
from .config import bot
from aiogram import Dispatcher, Router
from aiogram.filters import CommandObject, Command
from aiogram.types import Message

logging.basicConfig(level=logging.INFO, format="%(asctime)s - %(levelname)s - %(message)s")

dp = Dispatcher()
router = Router()
dp.include_router(router)

@router.message(Command('start'))
async def cmd_start(message: Message, command: CommandObject):
    await message.answer(command.args)

async def main():
    logger = logging.getLogger(__name__)
    logger.info('Бот готов к работе!')
    await dp.start_polling(bot)

if __name__ == '__main__':
    asyncio.run(main())