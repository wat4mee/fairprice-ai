# FairPrice: hakatondan keyingi platforma (narx taqqoslash + oldindan nazorat)

Bu hujjat — FairPrice'ning davomi. Hakaton MVP'si (`/consumer/`, `/regulator/`, `/demo/*`, real Uzum kodi) shu platformaning birinchi qadami.
**Hakaton qoidasi:** 3-dek 12:00 dan keyin yangi funksiya yo'q, 14:00 da kod-freeze. Bu hujjatdagi hamma narsa **hakatondan keyin** quriladi; hozir faqat reja.

## 0. G'oya

FairPrice = Xaridor uchun narx taqqoslash servisi (bepul, hech narsa sotmaydi) + Qo'mita uchun nazorat paneli.
Taqqoslash servislari (masalan taqqoz.uz darajasidagi) faqat xaridorga xizmat qiladi. Bizning ustunligimiz: **ayni ma'lumot Qo'mitaga ham ishlaydi**:
soxta chegirma (PKM № 75), oldindan xabarnoma (48 soat, **taklif**), komissiya nazorati (**taklif**), kartel signali, AI tavsiya.
Brend/logotip/matn/rasmlarni boshqa servislardan nusxalamaymiz: faqat funksional g'oya va UX darajasi.

## 1. Hozirgi MVP va SPEC xaritasi

| SPEC bo'limi | Hakatonda bor | Keyin kerak |
|---|---|---|
| Ko'p do'konli takliflar, birlik narxi | `/consumer/`, `/demo/products` (6 do'kon, so'm/kg) | real do'konlar (feed/adapter), kategoriyalar |
| Narx tarixi (30 kun) | `/demo/products/{id}` history, collector (Uzum, soatlik) | 3 oy / 6 oy / 1 yil, `ProductPriceDaily` |
| Soxta chegirma belgisi | FAKT/SIGNAL, qatlam A–F | har mahsulot sahifasida "30 kundagi eng arzon narx" |
| Aqlli savat | `/demo/basket` | profil, saqlangan savat |
| Qo'mita: xabarnoma, taymer, kartel, komissiya | `/regulator/`, `/demo/notices`, `/demo/cartels`, `/demo/commissions` | haqiqiy do'kon/marketplace kabineti (SPEC §5.13), kirish |
| Telegram bot | `@fairprice_ai_bot` (tekshiruv, shikoyat) | narx tushganda xabar (PriceAlert) |
| Qidiruv, taqqoslash (2–3 mahsulot), brend/do'kon sahifalari | yo'q | SPEC §5.6–5.9 |
| AI yordamchi | inspektorga tavsiya (qoidaga asoslangan, `ml/notices.py`) | xaridor uchun AI chat (tool-calling) |
| SEO, i18n (uz/ru/en), JSON-LD | yo'q | SPEC §10 |

## 2. Texnologik qaror (ADR kerak)

SPEC.md Django + Next.js ni taklif qiladi. FairPrice hozir **FastAPI + PostgreSQL + statik HTML** da. Ikki yo'l:
1. **FastAPI'da qolish** (tavsiya): collector, `ml/`, `/demo/*` tayyor; faqat frontendni Next.js ga ko'chiramiz. Qayta yozish xavfi kam.
2. Django'ga o'tish: admin va moderatsiya navbati tayyor chiqadi, lekin collector/ML/API ni qayta yozish kerak.
Qaror jamoa bilan (kapitan) qabul qilinadi, `docs/adr/0001-stack.md` ga yoziladi. Shu paytgacha SPEC'dagi ma'lumotlar modeli (§2) stekdan mustaqil.

## 3. Ma'lumot yig'ish (muhim cheklov)

- Uzum serverdan ochilmaydi (Cloudflare 403), yig'ish faqat Mac'da. Kengaytirishda **rasmiy feed/API va hamkorlik** birinchi o'rinda, HTML skreyping oxirgi chora.
- Qoidalar: robots.txt ga rioya, rate-limit, aniq User-Agent, do'kon e'tiroz bildirsa adapter o'chiriladi.
- Qo'mita bilan pilotda: kompaniyalar ma'lumotni Qo'mita so'rovi bilan o'zlari import qiladi (`POST /demo/import/validate` tayyor).
- Huquq: shaxsiy ma'lumot yig'ilmaydi; foydalanuvchi ma'lumotlarini O'zbekistondagi serverda saqlash talabi hisobga olinadi.

## 4. Yo'l xaritasi (hakatondan keyin)

| Bosqich | Nima | Asos |
|---|---|---|
| P0 | Stek qarori (ADR), monorepo, CI, `make up/test/lint` | SPEC §1, §12 M0 |
| P1 | Ma'lumotlar modeli: Category, Brand, Product, Variant, Merchant, RawListing, Offer, PriceSnapshot, ProductPriceDaily | SPEC §2 |
| P2 | Ingestion: adapter interfeysi, 2 ta namunaviy adapter, normalizatsiya, matching (92/75 chegara), moderatsiya navbati | SPEC §3, §4 |
| P3 | Public API + qidiruv (typo-tolerant, uz/ru sinonimlar) + kesh | SPEC §9 |
| P4 | Frontend: bosh sahifa, kategoriya (filtrlar URL'da), mahsulot sahifasi (takliflar, narx tarixi, FAQ, JSON-LD) | SPEC §5 |
| P5 | Taqqoslash, qaynoq takliflar, brend/do'kon sahifalari, blog | SPEC §5.6–5.9 |
| P6 | Auth (OTP + Telegram), sevimlilar, PriceAlert, bot | SPEC §5.11, §6 |
| P7 | Xaridor AI chat (tool-calling, faqat bazadagi narxlar) | SPEC §5.10 |
| P8 | **Qo'mita moduli to'liq**: xabarnoma API'si do'konlar uchun, PDF-bayonnoma, inspektor kabineti | hakaton `/regulator/` davomi |
| P9 | SEO, performance, E2E, Sentry, deploy | SPEC §10, §11 |
| P10 | Merchant dashboard (B2B) | SPEC §5.13 |

Har bosqich oxirida: testlar o'tadi, lint toza, README va CHANGELOG yangilangan. Bir vaqtda bitta branchda bitta agent/odam ishlaydi.

## 5. Biznes qoidalari (SPEC'dan, FairPrice bilan mos)

- Eng arzon narx = `in_stock` takliflar ichida minimal narx. Tejash = max − min.
- Qaynoq taklif: joriy min narx 30 kunlik maksimumdan kamida 5% past. "30 kundagi eng arzon narx" yorlig'i faqat shu rost bo'lsa.
- Anomaliya filtri: kechagiga nisbatan >70% o'zgarish → `needs_review`, saytda ko'rsatilmaydi.
- Narx butun so'm, minglik ajratgich bo'sh joy: `18 776 000 so'm`. UI matnlari faqat uz/ru/en fayllarida.
- **Pitch/demoda:** "48 soat" va "komissiya xabarnomasi" doim "bizning taklif"; demo ma'lumot "namoyish ma'lumoti" deb belgilanadi.

## 6. Bu hujjat nimani o'zgartirmaydi

Hakaton kodi, `/demo/*`, pitch va server sozlamalari (`DEMO_ONLY`) o'zgarmaydi. To'liq SPEC matni, CLAUDE.md/AGENTS.md qoidalari va M0–M10 promptlari Temurbekda (alohida fayl); stek qarori qabul qilingach `docs/` ga ko'chiriladi.
