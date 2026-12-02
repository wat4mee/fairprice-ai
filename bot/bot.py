"""Telegram-бот FairPrice AI: ссылка Uzum -> статус + причины + PDF + кнопка «Shikoyat yuborish».

Запуск: BOT_TOKEN=... API_URL=http://api:8000 python -m bot.bot
"""
from __future__ import annotations

import asyncio
import html
import os
import re

import httpx
from aiogram import Bot, Dispatcher, F
from aiogram.filters import CommandStart
from aiogram.types import CallbackQuery, InlineKeyboardButton, InlineKeyboardMarkup, Message

from bot.complaint import build_complaint_text

API_URL = os.getenv("API_URL", "http://localhost:8000")
PUBLIC_URL = os.getenv("PUBLIC_URL", API_URL)  # адрес, который открывается у пользователя
ICON = {"FACT": "🔴", "SIGNAL": "⚠️", "INSUFFICIENT_DATA": "⚪️", "NORMAL": "✅"}
LABEL = {"FACT": "FAKT", "SIGNAL": "SIGNAL", "INSUFFICIENT_DATA": "MAʼLUMOT YETARLI EMAS", "NORMAL": "NORMAL"}
URL_RE = re.compile(r"https?://\S*uzum\.uz/\S+")
CASE_ID_RE = re.compile(r"^[A-Za-z0-9_-]+$")
COMPLAINT_STATUSES = {"FACT", "SIGNAL"}
COMPLAINT_PREFIX = "complaint:"

dp = Dispatcher()


def build_result_keyboard(case: dict) -> InlineKeyboardMarkup | None:
    """Возвращает inline-кнопку «Shikoyat yuborish» только для статусов FACT и SIGNAL.

    В callback_data передаётся только короткий идентификатор case_id.
    """
    case_id = case.get("case_id")
    if case.get("status") not in COMPLAINT_STATUSES or not case_id:
        return None
    return InlineKeyboardMarkup(inline_keyboard=[[
        InlineKeyboardButton(text="Shikoyat yuborish", callback_data=f"{COMPLAINT_PREFIX}{case_id}")
    ]])


def format_complaint_message(case: dict, public_url: str | None = None) -> str | None:
    """Формирует сообщение для пользователя: текст обращения + ссылка на PDF-протокол."""
    text = build_complaint_text(case)
    if not text:
        return None
    base = (public_url if public_url is not None else PUBLIC_URL).rstrip("/")
    protocol_url = case.get("protocol_url") or f"/cases/{case['case_id']}/protocol.pdf"
    hint = "Matnni nusxalab, Qo'mitaning murojaat kanaliga o'zingiz yuboring."
    return f"{text}\n\nBayonnoma (PDF): {base}{protocol_url}\n\n{hint}"


@dp.message(CommandStart())
async def start(m: Message) -> None:
    await m.answer("Salom! Uzum'dagi tovar havolasini yuboring — chegirma haqiqiymi, tekshirib beraman.")


@dp.message(F.text.regexp(URL_RE))
async def check(m: Message) -> None:
    url = URL_RE.search(m.text).group(0)
    wait = await m.answer("Tekshiryapman… ⏳")
    try:
        async with httpx.AsyncClient(timeout=60) as c:
            r = await c.post(f"{API_URL.rstrip('/')}/check", json={"url": url})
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
    lines += ["", *[f"• {x['text']}" for x in d["reasons"][:3]]]
    off = (d.get("official_offers") or {}).get("offers") or []
    if off:  # цены официальных магазинов (taqqoz.uz), от дешёвого к дорогому
        lines += ["", f"<b>Rasmiy do'konlarda narx ({len(off)} ta, arzondan qimmatga):</b>"]
        lines += [(f"{i}. {html.escape(o['store'])} — {o['price']:,} so'm".replace(",", " ")
                   + (f" ({o['storage_gb']} GB)" if o.get("storage_gb") else ""))
                  for i, o in enumerate(off[:7], 1)]
        diff = d["prices"]["current"] - off[0]["price"]
        if diff > 0:
            lines.append(f"Uzum'dagi narx eng arzonidan {diff:,} so'm qimmat".replace(",", " "))
        lines.append("Manba: taqqoz.uz")
    if d.get("cache_note"):  # Uzum недоступен с сервера — показан последний анализ из базы
        lines += ["", f"⚠️ {html.escape(d['cache_note'])}"]
    lines += ["", f"Kuzatildi: {cov['days_observed']} kun / {cov['days_required']}",
              f"Bayonnoma (PDF): {PUBLIC_URL.rstrip('/')}{d['protocol_url']}"]
    await wait.edit_text(
        "\n".join(lines),
        parse_mode="HTML",
        disable_web_page_preview=True,
        reply_markup=build_result_keyboard(d),
    )


@dp.callback_query(F.data.startswith(COMPLAINT_PREFIX))
async def handle_complaint(cb: CallbackQuery) -> None:
    """Обработка нажатия «Shikoyat yuborish»: загружает кейс через GET /cases/{id}."""
    case_id = (cb.data or "").removeprefix(COMPLAINT_PREFIX).strip()
    if not case_id or not CASE_ID_RE.match(case_id):
        await cb.answer("Keys topilmadi.", show_alert=True)
        return
    await cb.answer("Murojaat tayyorlanmoqda…")
    try:
        async with httpx.AsyncClient(timeout=30) as c:
            r = await c.get(f"{API_URL.rstrip('/')}/cases/{case_id}")
            r.raise_for_status()
            case = r.json()
    except Exception:  # noqa: BLE001
        if cb.message:
            await cb.message.answer(
                "Kechirasiz, murojaat matnini tayyorlab bo'lmadi. Birozdan keyin qayta urinib ko'ring."
            )
        return

    msg = format_complaint_message(case)
    if not msg:
        if cb.message:
            await cb.message.answer(
                "Ushbu tekshiruv bo'yicha qoidabuzarlik aniqlanmagan, murojaat shakllantirilmadi."
            )
        return

    if cb.message:
        await cb.message.answer(msg, disable_web_page_preview=True)


@dp.message()
async def fallback(m: Message) -> None:
    await m.answer("Iltimos, uzum.uz dagi tovar havolasini yuboring.")


async def main() -> None:
    await dp.start_polling(Bot(os.environ["BOT_TOKEN"]))


if __name__ == "__main__":
    asyncio.run(main())
