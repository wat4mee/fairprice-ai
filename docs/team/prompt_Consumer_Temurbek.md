# Iste'molchi platformasi — Temurbek uchun prompt

> Shu matnni to'liq nusxalab Claude Code / Antigravity ga birinchi xabar qilib bering. Backend (API va mock'lar) TAYYOR — sen faqat saytni qilasan.

---

## Kontekst

Sen FairPrice AI jamoasi (JSON) uchun **iste'molchi saytini** qilasan. Hakaton: «AI Competition & Consumer Protection Challenge 2026», trek AI-12 «Soxta chegirmalarni aniqlash».

Avval o'qi: `CLAUDE.md`, `docs/synthetic-data-spec.md`, `docs/api-contract.md` (bo'lim «Iste'molchi API»).

Loyihada ikki platforma bor, ikkalasi bitta sintetik bazadan va bitta AI natijasidan oziqlanadi:
1. **Iste'molchi sayti — sening vazifang.** Odam tovar nomini yozadi va 3–10 do'konda narxni yonma-yon ko'radi: qayerda arzon, qayerda sifatliroq, qayerda aksiya va u **haqiqiymi yoki soxtami**.
2. Inspektor paneli — Umarxo'ja va Asomiddin qiladi (`frontend/inspector/`). Unga tegma.

Ma'lumot SINTETIK (uydirma do'konlar va narxlar). Har sahifaning tepasida doim «DEMO MA'LUMOT — sintetik» turishi shart (API javobidagi `note` maydonini ko'rsat). Haqiqiy do'kon nomi yoki raqam o'ylab topma — faqat API/mock'dan ol.

## Backend allaqachon ishlaydi

API'ni ishga tushirish (Postgres kerak emas):

```bash
pip install -r requirements.txt
uvicorn backend.app.main:app --reload      # http://localhost:8000/docs
```

Endpointlar (to'liq shakl — `docs/api-contract.md`):
- `GET /consumer/categories` — 3 kategoriya
- `GET /consumer/search?q=sut&category=&limit=20` — qidiruv
- `GET /consumer/products/{id}/offers` — tovar bo'yicha do'konlar, narx o'sish tartibida
- `GET /consumer/products/{id}/history` — 60 kunlik narx tarixi (grafik uchun)
- `GET /consumer/deals?category=&limit=` — faqat tasdiqlangan HAQIQIY aksiyalar

**Tayyor javob namunalari** (API'ning aynan o'zi): `backend/mocks/synthetic/consumer_*.json`. Backend'siz ham shular bilan ishlash mumkin (`VITE_USE_MOCKS=1`).

Demo tovar: `p0035` «Yashil Vodiy Shokolad, 200 g» — unda 8 ta do'kon bor: eng arzoni, haqiqiy aksiya, ikkita soxta aksiya va bozordan ancha qimmat taklif. Demo hikoyasi shu tovarda quriladi.

## Taklif javobidagi muhim maydonlar

- `promo_verdict`: `none` (aksiya yo'q) · `real` (tekshirildi) · `suspicious` (shubhali) · `fake` (qoida buzilgan)
- `flags[]` — o'zbekcha tushuntirish matnlari; to'g'ridan-to'g'ri ko'rsat (masalan «Chegirmadan oldin tovar … so'mga sotilgan, lekin chizilgan narx …»).
- `badges[]`: `cheapest` (eng arzon), `best_quality` (eng yuqori reyting), `best_value` (narxga nisbatan eng yaxshi).
- `price_vs_median` ≥ 1.25 bo'lsa «Bozordan qimmat» belgisi.
- `installment` bo'lsa va `overpay_pct` > 1 bo'lsa «Muddatli to'lovda +X% qimmat» ogohlantirishi.
- `flags` da `STOCK_FROZEN` bo'lsa «Oz qoldi» yozuviga ishonma: «Bu yozuv shubhali: son bir necha kun o'zgarmagan» de.

Verdikt matnlari (UI uchun taklif):

| `promo_verdict` | Belgi | Matn |
| --- | --- | --- |
| `real` | yashil ✓ | «Haqiqiy chegirma: tekshirildi» |
| `suspicious` | sariq ! | «Chegirmani o'zingiz tekshirib ko'ring» |
| `fake` | qizil ✕ | «Shubhali chegirma: avval narx oshirilgan» + `flags` matni |

## Ekranlar (MVP)

1. **Bosh sahifa:** katta qidiruv qatori, 3 kategoriya kartasi (`/consumer/categories`), «Bugungi haqiqiy aksiyalar» (`/consumer/deals`).
2. **Qidiruv natijasi:** tovar kartalari — nom, eng arzon narx, «N ta do'konda», tejash foizi (`savings_pct`), «Haqiqiy aksiya bor» belgisi (`has_real_deal`). Kategoriya filtri.
3. **Tovar sahifasi (eng muhim):** tepada tovar va eng arzon taklif; ostida do'konlar jadvali/kartalari — do'kon nomi, shahar, narx, eski narx, reyting, belgilar, verdikt. Soxta aksiyada qizil belgi va tushuntirish. 60 kunlik narx grafigi: do'kon tanlansa chiziq va «30 kunlik minimum» chizig'i, aksiya boshlangan joy ajralib tursin.
4. **Taqqoslash** (agar vaqt bo'lsa): 2–3 tovar yonma-yon.

Uslub: iste'molchiga yengil va do'stona (inspektor paneli jiddiyroq), lekin FACT/SIGNAL ranglari ikkala platformada bir xil: qizil — soxta, sariq — shubhali, yashil — tekshirilgan. Mobil birinchi (telefonda ko'radi). Yuklanish, bo'sh natija va xato holatlari bo'lsin.

## Texnik talablar

- React + Vite + TypeScript. Papka: `frontend/consumer/`. Grafik uchun Recharts yoki ECharts.
- `VITE_API_URL` (sukut `http://localhost:8000`) va `VITE_USE_MOCKS=1`.
- Foydalanuvchiga ko'rinadigan matn — o'zbekcha (lotin). Kod izohlari — ruscha. Narx: `12 399 000 so'm`.
- API formatini **o'zgartirma**. Maydon yetishmasa — to'xta va Muhammadshahzod'ga yoz.
- `backend/`, `ml/`, `db/`, `frontend/inspector/` ga tegma.
- `.env`, kalit va tokenlarni commit qilma. Pushdan oldin `npm run build` o'tsin.
- Branch: `consumer/site`. Commit kichik va tez-tez (soatiga kamida bitta). PR'ni Muhammadshahzod ochadi.

## Bosqichlar

| Bosqich | Nima | Tayyor belgisi |
| --- | --- | --- |
| 1 | Loyiha skeleti + bosh sahifa mock bilan | `npm run dev` da kategoriya va qidiruv ko'rinadi |
| 2 | Qidiruv natijasi + tovar sahifasi (do'konlar ro'yxati, belgilar, verdikt) | `p0035` to'liq ko'rinadi |
| 3 | Narx grafigi + «Haqiqiy aksiyalar» + haqiqiy API'ga ulash | Mock'siz ham ishlaydi |
| 4 | Sayqal: mobil, bo'sh/xato holatlar, tezlik; demo tour: `p0035` ga bir bosishda o'tish | 3 marta boshidan oxirigacha sinab chiqilgan |

Muhim sanalar: 3 dek 12:00 — yangi funksiya yo'q, faqat xato tuzatish; 14:00 — kod muzlatiladi.

## Har bosqich oxirida

5 qatorda yoz: nima qilindi, qanday ishga tushiriladi, nima qoldi.
