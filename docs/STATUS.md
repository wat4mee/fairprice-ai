# FairPrice AI — holat (2-dekabr kechqurun)

Yangilanadi: har katta merge'dan keyin. Server: https://fairprice.indiasouthcentral.cloudapp.azure.com (Azure, HTTPS, branch `main`).

## 1. Loyiha nima
Milliy narx monitoringi platformasi (Vengriya Árfigyelő tizimiga o'xshash, AI va oldindan nazorat bilan). Ikki platforma:
- **Xaridor** `/consumer/`: bir tovar narxi bir necha do'konda, birlik narxi (oziq-ovqatda), 30 kunlik tarix, halol/soxta chegirma belgisi, aqlli savat.
- **Qo'mita** `/regulator/`: narx va komissiya xabarnomalari (48 soat), buzilishlar dalili, kartel va yuqori narx signallari, tizim tavsiyasi, tasdiqlash/rad etish, PDF-bayonnoma.

Sahnada barcha ma'lumot **sintetik** (`/demo/*`, to'qima do'konlar, `source: demo`). 48 soat qoidasi va komissiya xabarnomasi — bizning **taklif** (mentor maslahati), amaldagi norma emas. VMQ № 75 (30 kunlik minimum) — amaldagi norma. Real Uzum qismi (Playwright yig'uvchisi, PostgreSQL, Telegram-bot, `/panel/`, `/check`) `main` dan **o'chirilgan** (git tarixida qolgan).

## 2. Nima tayyor (`main` + `feat/gouging-names-images`)

| Qism | Holat | Qayerda |
|---|---|---|
| Sintetik baza va API | **420 tovar × 15 uydirma do'kon** (4 marketplace), **2 224 taklif**, 31 kunlik tarix (12 soat qadam), `ground_truth`, 52 xabarnoma, 161 buzilish, indeks **94,2%** | `demodata/`, `backend/app/demo.py`, `ml/notices.py` |
| Buzilish turlari (`python -m demodata.generate`) | `NO_NOTICE_INCREASE`: 68, `FAKE_DISCOUNT`: 24, `NOTICE_TOO_LATE`: 15, `NO_NOTICE_COMMISSION`: 1 (108 FAKT); `PRICE_GOUGING`: 25, `PRICE_ANOMALY`: 20, `SYNC_INCREASE`: 8 (53 SIGNAL) | `demodata/generate.py`, `ml/notices.py` |
| Xaridor va Qo'mita sahifalari | ishlayapti, mobil/planshet va `?demo=1` proyektor rejimi, A4 chop etish | `frontend/consumer/`, `frontend/regulator/` |
| Demo PDF-bayonnoma | `/demo/violations/{id}/protocol.pdf` (A4, 30 kunlik SVG grafik, WeasyPrint) | `backend/app/demo_protocol.py`, `backend/app/templates/demo_protocol.html` |
| Prays-list import tekshiruvi | `POST /demo/import/validate` (JSON/CSV, ≤1000 qator, saqlamasdan tekshiradi) | `backend/app/demo_import.py` |
| Aniqlash qatlamlari | `ml/analyze.py` (A–F qatlamlar, `ml/trusted.py`) va `ml/notices.py` (48 soat, kartel, `PRICE_GOUGING` / `detect_overpriced`, `PRICE_ANOMALY` MAD) | `ml/` |
| Pitch | Xaridor + Qo'mita g'oyasi, sintetik baza raqamlari, 5 va 7 daqiqalik nutq | `pitch/index.html`, `docs/PITCH_SCRIPT.md` |

Aniqlik haqida halol eslatma: **sintetik bazada ataylab joylangan nuqsonlar bo'yicha** barcha buzilishlar topiladi va halol takliflar ayblanmaydi (`tests/test_demo.py::test_detection_matches_ground_truth_exactly`). Real bozor ma'lumotida sinab ko'rish — keyingi bosqich (real ma'lumot olib tashlangan).

## 3. Infratuzilma
- Server: Azure VM (Docker Compose, FastAPI + WeasyPrint/pango), tashqi DB va API kalitlarisiz ishlaydi (`uvicorn backend.app.main:app`).
- Sahifalar: `/` (tanlov), `/consumer/`, `/regulator/`, API hujjati `/docs`.
- Real Uzum yig'uvchisi, PostgreSQL va Telegram-bot o'chirilgan; kelajakda do'konlar ma'lumotni Qo'mita so'rovi bilan o'zlari import qiladi (`POST /demo/import/validate`).

## 4. Qolgan ishlar (3-dek 12:00 gacha)
- Antigravity: 80 ta tovar rasmi (`ag/product-images`), hujjatlarni sinxronlash (`ag/docs-sync`), pitch raqamlarini yangilash (`ag/pitch-synth-numbers`).
- Temurbek: mentor ismi va sanalarini to'ldirish, demo mashq (3 marta), slayd tekshiruvi.
- Kapitan: PR'larni ko'rish va merge, server deploy, feature-freeze 12:00, kod-freeze 14:00.

## 5. Qoidalar
- API formatini buzma: faqat yangi maydon/endpoint.
- Raqam o'ylab topma: barcha raqamlar `python -m demodata.generate` chiqishidan olinadi va «namoyish ma'lumoti» deb belgilanadi.
- `.env`, tokenlar, `.pem` kalitlar hech qachon commit qilinmaydi.
- Har ish alohida branch + PR, `pytest -q` o'tsin. Merge faqat kapitan tasdiqlaganidan keyin.
