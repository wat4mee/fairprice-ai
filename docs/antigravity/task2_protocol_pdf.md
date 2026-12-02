# Vazifa 2 — PDF-protokol

**Branch:** `ag/protocol-pdf` · **Kim:** Temurbek (dizayn) + Muhammadshahzod (ulash)

## Prompt

Sen Python dasturchisan. Avval `CLAUDE.md`, `docs/api-contract.md` (bo'lim «PDF-protokol — maydonlar») va `backend/mocks/check_example.json`, `history_example.json` ni o'qi.

Yoz:
- `backend/app/templates/protocol.html` — Jinja2 shablon, A4, o'zbekcha matn (lotin). Maydonlar: keys raqami, sana va vaqt (UTC), tovar havolasi, sotuvchi (yo'q bo'lsa «aniqlanmadi»), joriy narx, e'lon qilingan eski narx, ko'rsatilgan %, bozor (min/median/max, yo'q bo'lsa «ma'lumot yo'q»), holat, sabablar ro'yxati (qatlam, matn, evidence), qamrov («kuzatildi: N kun / 30»), narx grafigi, qoida bandi (Chakana savdo qoidalari, VMQ № 75), snapshot SHA-256, inspektor imzosi uchun joy.
- `backend/app/protocol.py` — `render_protocol(case: dict, history: list[dict], sha256: str) -> bytes` (Jinja2 + WeasyPrint). Grafik — SVG ni o'zing chiz (matplotlib kerak emas); bitta nuqta bo'lsa ham xato bermasin.
- `tests/test_protocol.py` — mock keys bilan PDF `%PDF` bilan boshlanishini, bo'sh `market`/`seller=None` da yiqilmasligini tekshir.

`backend/app/main.py` ga tegma — ulashni Muhammadshahzod qiladi (`/cases/{id}/protocol.pdf` hozir 501). Raqam o'ylab topma, «MOCK» keysni PDF'da «NAMUNA» deb belgila.

Qabul mezoni: `pytest -q` o'tadi; mock keysdan olingan PDF'ni ochib ko'rsang, hamma maydon joyida.
