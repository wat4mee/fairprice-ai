# FairPrice AI — holat (2-dekabr kechqurun)

Yangilanadi: har katta merge'dan keyin. Server: https://fairprice.indiasouthcentral.cloudapp.azure.com (Azure, HTTPS, branch `main`).

## 1. Loyiha nima
Milliy narx monitoringi platformasi (Vengriya Árfigyelő tizimiga o'xshash, AI va oldindan nazorat bilan). Ikki platforma:
- **Xaridor** `/consumer/`: bir tovar narxi bir necha do'konda, birlik narxi, 30 kunlik tarix, halol/soxta chegirma belgisi, aqlli savat.
- **Qo'mita** `/regulator/`: narx va komissiya xabarnomalari (48 soat), buzilishlar dalili, kartel, tizim tavsiyasi, tasdiqlash/rad etish, PDF-bayonnoma.

Sahnada ma'lumot **sintetik** (`/demo/*`, to'qima do'konlar, `source: demo`). 48 soat qoidasi va komissiya xabarnomasi — bizning **taklif** (mentor maslahati), amaldagi norma emas. PKM № 75 (30 kunlik minimum) — haqiqiy norma.

## 2. Nima tayyor (hammasi `main` da)

| Qism | Holat | Qayerda |
|---|---|---|
| Demo ma'lumot va API | 10 tovar, 6 to'qima do'kon, 31 kunlik tarix, 7 ssenariy; `/demo/products`, `/basket`, `/notices`, `/violations`, `/cartels`, `/commissions`, `/index` | `demodata/`, `backend/app/demo.py`, `ml/notices.py` |
| Xaridor va Qo'mita sahifalari | ishlayapti, rasmlar bor | `frontend/consumer/`, `frontend/regulator/` |
| Demo PDF-bayonnoma | `/demo/violations/{id}/protocol.pdf` | `backend/app/demo_protocol.py` |
| Real Uzum qismi (zaxira) | yig'uvchi (Temurbek Mac'ida), `/panel/`, `/check`, `/sellers/{id}`, `/index`, PDF, bot, qo'lda belgilash | `collector/`, `backend/app/`, `bot/` |
| Aniqlash qatlamlari | A (30 kunlik qoida), B (bozor), C (sotuvchi statistikasi, qoidaga asoslangan), D (narx sakrashi, tarix kerak: 12+ snapshot, 48+ soat), E (muddatli to'lov, INFO), F (tanqislik) | `ml/` |
| Trusted maydonlar | seller_id, sku_id, terms, chegirma boshlanishi va to'liqlik bayroqlari snapshotda saqlanadi | `ml/trusted.py`, `collector/store.py` |
| Pitch | Xaridor + Qo'mita g'oyasi, 5 va 7 daqiqalik nutq | `pitch/index.html`, `docs/PITCH_SCRIPT.md` |

Real raqamlar manbasi: `/stats` va `/metrics` (2-dek kechqurun: 2 242 tovar, 4 706 snapshot, 74 SIGNAL). Aniqlik (precision 91%, recall ~89%) faqat 59 ta kartochka bo'yicha, ularni AI belgilagan: **qo'lda tasdiqlanmagan**, "tasdiqlangan" deb aytilmaydi.

## 3. Infratuzilma (muhim)
- Uzum Azure IP'sini bloklaydi (Cloudflare 403): serverda collector **to'xtatilgan**, narxlarni faqat Temurbek Mac'i yig'adi (`docs/deploy.md`).
- `/check` serverda: bazadagi tovar uchun keshdan javob (`source: cache`), yangi havola uchun tez 503.
- Bot (@fairprice_ai_bot) hozir Temurbek Mac'ida ishlaydi.
- Baza: real bazaga demo ma'lumot aralashmaydi; dump `pg_restore` bilan ko'chirilgan (2 242 tovar).

## 4. Qolgan ishlar (3-dek 12:00 gacha)
- Antigravity: sahifalarni sayqallash (`ag/demo-polish`), do'kon prays-listini import qilish (`ag/demo-import`): `docs/antigravity/task6`, `task7`.
- Umarxo'ja: `ml/notices.py` ni kuchaytirish, tavsiya matni, ablyatsiya (`docs/metrics.md`) real belgilangan kartochkalar bilan.
- Temurbek: mentor ismi va sanalarini to'ldirish, QR yangilash, demo mashq (3 marta), qo'lda belgilash, collector tirik.
- Kapitan: PR'larni ko'rish va merge, freeze 12:00, kod-freeze 14:00. Sahnada demoni kim boshqarishini hal qilish.

## 5. Qoidalar
- API formatini buzma: faqat yangi maydon/endpoint. DB o'zgarishi faqat additive.
- Raqam o'ylab topma: faqat bazadan, `/stats`, `/metrics` yoki "namoyish ma'lumoti" deb belgilangan.
- `.env`, tokenlar, `.pem` kalitlar hech qachon commit qilinmaydi. Hakatondan keyin serverdagi kalitni almashtirish kerak.
- Har ish alohida branch + PR, `pytest -q` o'tsin. Merge faqat kapitan "ha" deganidan keyin.
