"""Telegram-бот FairPrice AI: ссылка Uzum -> статус + причины + PDF.

Запуск: BOT_TOKEN=... API_URL=http://api:8000 python -m bot.bot
TODO(Muhammadshahzod): кнопка «Shikoyat yuborish» — готовый текст обращения + PDF (версия 2.0).
"""
from __future__ import annotations

import asyncio
import os
import re

import httpx
from aiogram import Bot, Dispatcher, F
from aiogram.filters import CommandStart
from aiogram.types import Message

API_URL = os.getenv("API_URL", "http://localhost:8000")
PUBLIC_URL = os.getenv("PUBLIC_URL", API_URL)  # адрес, который открывается у пользователя
ICON = {"FACT": "🔴", "SIGNAL": "⚠️", "INSUFFICIENT_DATA": "⚪️", "NORMAL": "✅"}
LABEL = {"FACT": "FAKT", "SIGNAL": "SIGNAL", "INSUFFICIENT_DATA": "MAʼLUMOT YETARLI EMAS", "NORMAL": "NORMAL"}
URL_RE = re.compile(r"https?://\S*uzum\.uz/\S+")

dp = Dispatcher()


@dp.message(CommandStart())
async def start(m: Message) -> None:
    await m.answer("Salom! Uzum'dagi tovar havolasini yuboring — chegirma haqiqiymi, tekshirib beraman.")


@dp.message(F.text.regexp(URL_RE))
async def check(m: Message) -> None:
    url = URL_RE.search(m.text).group(0)
    wait = await m.answer("Tekshiryapman… ⏳")
    try:
        async with httpx.AsyncClient(timeout=60) as c:
            r = await c.post(f"{API_URL}/check", json={"url": url})
            r.raise_for_status()
            d = r.json()
    except Exception:  # noqa: BLE001
        await wait.edit_text("Kechirasiz, hozir tekshirib bo'lmadi. Birozdan keyin qayta urinib ko'ring.")
        return
    cov = d["coverage"]
    lines = [f"{ICON[d['status']]} <b>{LABEL[d['status']]}</b>",
             f"Narx: {d['prices']['current']:,} so'm".replace(",", " ")]
    if d["prices"].get("old"):
        lines.append(f"Chizilgan narx: {d['prices']['old']:,} so'm".replace(",", " "))
    lines += ["", *[f"• {x['text']}" for x in d["reasons"][:3]], "",
              f"Kuzatildi: {cov['days_observed']} kun / {cov['days_required']}",
              f"Bayonnoma (PDF): {PUBLIC_URL}{d['protocol_url']}"]
    await wait.edit_text("\n".join(lines), parse_mode="HTML", disable_web_page_preview=True)


@dp.message()
async def fallback(m: Message) -> None:
    await m.answer("Iltimos, uzum.uz dagi tovar havolasini yuboring.")


async def main() -> None:
    await dp.start_polling(Bot(os.environ["BOT_TOKEN"]))


if __name__ == "__main__":
    asyncio.run(main())
