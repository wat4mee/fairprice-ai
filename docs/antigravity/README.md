# Antigravity uchun vazifalar (token tejash)

Maqsad: Claude Code'da faqat **yadro** (detektorlar, kollektor, backend ulanishi) qoladi.
Qolgan, aniq ajratilgan qismlar Antigravity'ga beriladi. Har bir vazifa — alohida fayl, ichida tayyor prompt.

| № | Vazifa | Kim yuboradi | Fayllar (faqat shu papkalar) | Taxminiy vaqt |
| --- | --- | --- | --- | --- |
| 1 | Inspektor paneli (React, mock'lar ustida) | Asomiddin | `frontend/` | 3–4 soat |
| 2 | PDF-protokol (HTML shablon + WeasyPrint) | Temurbek + Muhammadshahzod | `backend/app/protocol.py`, `backend/app/templates/`, `tests/test_protocol.py` | 1.5 soat |
| 3 | «Shikoyat yuborish» — murojaat matni + bot tugmasi | Muhammadshahzod | `bot/complaint.py`, `bot/bot.py`, `tests/test_complaint.py` | 1 soat |
| 4 | Pitch-prezentatsiya (HTML, animatsiyali) | Temurbek | `pitch/` | 2–3 soat |
| 5 | Demo buzilish PDF-bayonnomasi (`/demo/violations/{id}/protocol.pdf`) | Muhammadshahzod | `backend/app/demo_protocol.py`, `backend/app/templates/demo_protocol.html`, `tests/test_demo_protocol.py` | 1.5 soat |
| 6 | Xaridor va Qo'mita sahifalarini sayqallash (mobil, holatlar, chop etish) | Muhammadshahzod | `frontend/consumer/index.html`, `frontend/regulator/index.html` | 2 soat |
| 7 | Do'kon prays-listini import qilish (tekshiruv) `/demo/import/validate` | Muhammadshahzod | `backend/app/demo_import.py`, `tests/test_demo_import.py` | 1.5 soat |
| 8 | Tovar rasmlari (80 ta, erkin litsenziya, 600×600) | Temurbek | `frontend/consumer/img/` | 1.5–2 soat |
| 9 | Hujjatlarni yangi holatga moslash (real qism o'chirilgan) | Muhammadshahzod | `CLAUDE.md`, `AGENTS.md`, `docs/STATUS.md`, `docs/api-contract.md`, `docs/PLAN_DEMO.md` | 1 soat |
| 10 | Pitch raqamlarini sintetik bazaga moslash (slayd 8, PITCH_SCRIPT) | Temurbek | `pitch/index.html`, `docs/PITCH_SCRIPT.md` | 45 daqiqa |

**Claude Code'da qoladi** (Antigravity'ga bermang): `ml/analyze.py` (A–F qatlamlar, D va C), `collector/` (Uzum, sotuvchi ma'lumoti), `backend/app/main.py` ulanishlari, tovarlarni moslashtirish, Gemini xulosasi, Azure deploy.

## Hamma vazifalar uchun umumiy qoidalar (promptning boshiga qo'shing)

1. Avval `CLAUDE.md` va `docs/api-contract.md` ni o'qi. API formatini **o'zgartirma**. Format yetishmasa — to'xta va menga yoz.
2. Faqat o'z vazifangning papkalarida ishla. `ml/`, `collector/`, `db/`, `backend/app/main.py` ga tegma.
3. Raqamlarni o'ylab topma. Faqat `backend/mocks/*.json` dagi haqiqiy ma'lumot yoki aniq «MOCK» deb belgilangan narsa.
4. Foydalanuvchiga ko'rinadigan matn — o'zbek tilida (lotin). Kod izohlari — rus tilida.
5. `.env`, token, kalitlarni commit qilma.
6. Alohida branch: `ag/<vazifa-nomi>`. Commit kichik va tez-tez. Pushdan oldin `pytest -q` o'tishi shart.
7. Tugagach: nima qilingani va qanday ishga tushirishni 5 qatorda yoz. PR'ni ochma — Muhammadshahzod ochadi.

Agar Antigravity repo ichidagi `AGENTS.md` ni o'qimasa, shu qoidalarni birinchi promptga o'zingiz qo'ying.
