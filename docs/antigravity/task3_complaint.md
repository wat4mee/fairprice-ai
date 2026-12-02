# Vazifa 3 — «Shikoyat yuborish»

**Branch:** `ag/complaint` · **Kim:** Muhammadshahzod

## Prompt

Sen Python dasturchisan (aiogram 3). Avval `CLAUDE.md`, `docs/api-contract.md`, `bot/bot.py`, `backend/mocks/check_example.json` ni o'qi.

1. `bot/complaint.py` — sof funksiya `build_complaint_text(case: dict) -> str`: Raqobat qo'mitasiga yuboriladigan tayyor murojaat matni (o'zbekcha, rasmiy, 150–250 so'z): tovar, havola, sotuvchi (bo'lsa), joriy va «eski» narx, ko'rsatilgan %, aniqlangan buzilishlar (faqat `reasons` dagi faktlar, evidence'dan raqamlar bilan; FAKT'lar birinchi), qamrov, qoida (VMQ № 75; muddatli to'lov bo'lsa PQ-294), so'rov: tekshiruv o'tkazish. Faqat berilgan ma'lumotdan foydalan — hech narsani to'qima. `status` `NORMAL` yoki `INSUFFICIENT_DATA` bo'lsa matn yaratma, `None` qaytar.
2. `bot/bot.py` — natija xabariga inline tugma «Shikoyat yuborish» qo'sh (faqat FAKT/SIGNAL da). Bosilganda: murojaat matnini yubor + PDF havolasi (`PUBLIC_URL` + `protocol_url`). Keys ma'lumotini callback uchun `case_id` bilan ol (`GET /cases/{id}`), uzun ma'lumotni callback_data'ga solma.
3. `tests/test_complaint.py` — mock keys uchun: matnda 12 399 000 va 1 487 880 raqamlari bor, `NORMAL` da `None`.

Boshqa fayllarga tegma.

Qabul mezoni: `pytest -q` o'tadi; `BOT_TOKEN` bilan ishga tushirib, havola → natija → tugma → matn ishlaydi.
