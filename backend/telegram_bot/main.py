import asyncio
import logging
from .config import bot
from aiogram import Dispatcher, Router
from aiogram.filters import CommandObject, Command
from aiogram.types import Message
from .services import link_telegram_account

logging.basicConfig(level=logging.INFO, format="%(asctime)s - %(levelname)s - %(message)s")

dp = Dispatcher()
router = Router()
dp.include_router(router)

@router.message(Command('start'))
async def cmd_start(message: Message, command: CommandObject):
    if not command.args:
        await message.answer(
            'Привет, на связи бот-помощник автофестиваля MIDDAY👋',
            parse_mode='HTML')
        return
    data = await link_telegram_account(command.args, message.from_user.id)
    if data.get('success'):
        await message.answer(
            '✅ Твой аккаунт Telegram успешно подключен к личному кабинету!\n\n' \
            '<b>Что дальше?</b>\n\n' \
            'Твоя заявка уже отправлена на рассмотрение организаторам. Как только они примут решение, я сразу сообщу тебе результат.\n\n' \
            'До встречи на автофестивале!🏁',
            parse_mode='HTML')
    else:
        await message.answer(data['error'])



async def main():
    logger = logging.getLogger(__name__)
    logger.info('Бот готов к работе!')
    await dp.start_polling(bot)

if __name__ == '__main__':
    asyncio.run(main())