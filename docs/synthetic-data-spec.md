# Sintetik baza — umumiy spetsifikatsiya (v3, qoralama)

> **Eskirgan (2 dek kechqurun):** haqiqiy baza endi `demodata/generate.py` (420 tovar × 15 do'kon, xabarnoma/kartel/komissiya modeli,
> `ground_truth` bilan). Quyidagi `synth.*` Postgres jadvallari va `data_gen/` olib tashlangan — ular faqat g'oya sifatida qoldi.
> Joriy tavsif: `README.md`, `docs/api-contract.md`.

Bu hujjat **to'rt kishining umumiy kelishuvi**. Ikkala platforma (iste'molchi va inspektor) bitta bazadan oziqlanadi.
O'zgartirish kerak bo'lsa — avval shu faylni yangilang, keyin kodni.

## 0. Muhim qoida: bu ma'lumot SINTETIK

- Bazadagi hamma narx, do'kon va tovar **o'ylab topilgan** (generator bilan yaratilgan). Haqiqiy do'kon nomlari ishlatilmaydi — uydirma narxni haqiqiy kompaniyaga bog'lab bo'lmaydi.
- Har bir jadvalda `is_synthetic = true` ustuni bor. Har ikkala interfeysning tepasida doim yozuv turadi: **«DEMO MA'LUMOT — sintetik»**.
- Slayd va pitch'da hech qachon «biz X so'm topdik» dema. To'g'risi: «sintetik bazada ataylab joylangan N ta qoidabuzarlikdan M tasini AI topdi (precision/recall)».
- Haqiqiy Uzum kollektori (`collector/`) o'chirilmaydi: u «real ma'lumotda ham ishlaydi» degan isbot (iPhone 15 Pro holati).

## 1. Hajm

| Nima | Soni |
| --- | --- |
| Do'konlar | 15 (4 marketplace, 4 texnika tarmog'i, 4 supermarket, 3 dorixona tarmog'i) |
| Tovarlar (kanonik) | 420+ (oziq-ovqat ~150, texnika ~150, dori-darmon ~120) |
| Takliflar (tovar × do'kon) | ~2000 (har tovar 3–10 do'konda) |
| Narx tarixi | har taklif uchun 60 kun, kunlik (~120 ming qator) |
| Shaharlar | Toshkent, Samarqand, Andijon, Buxoro, Namangan |

Do'kon nomlari — uydirma (masalan «Bozor24», «TexnoMir», «OziqPlus», «SogLom Apteka»). To'liq ro'yxatni generator beradi.

## 2. Jadvallar

Hamma jadval Postgres'da alohida sxemada: **`synth.*`** (eski Uzum jadvallari bilan to'qnashmasligi uchun). To'liq SQL: `db/synthetic_schema.sql`.
Kategoriya kodlari: `food` (oziq-ovqat), `electronics` (texnika), `medicine` (dori-darmon). Sana — `YYYY-MM-DD`, vaqt — `2026-12-02T12:00:00`.

```
stores(id, name, type[marketplace|electronics|supermarket|pharmacy], city, opened_at, rating, is_synthetic)
commission_rates(store_id, category, commission_pct)          -- faqat marketplace; me'yor — category_norms
category_norms(category, subcategory, median_margin_pct, commission_norm_pct)
products(id, category, subcategory, brand, title, unit, quality_score, ref_price, is_synthetic)
offers(id, product_id, store_id, price, old_price, shown_discount_pct, rating, stock_left, in_carts,
       installment_monthly, installment_months, promo_label, updated_at, is_synthetic)
price_history(offer_id, date, price, old_price)               -- 60 kun, kunlik
counter_history(offer_id, ts, stock_left, in_carts)           -- oxirgi 72 soat, har 4 soatda (19 nuqta) — F detektori uchun
findings(id, offer_id|null, store_id|null, category|null, type, severity[FACT|SIGNAL], score,
         evidence_json, rule_ref, status[new|confirmed|rejected], detected_at)   -- AI natijasi
reviews(finding_id, decision[confirm|reject], comment, ts)
ground_truth(entity_type[offer|store_category], entity_id, anomaly_type)
   -- FAQAT baholash uchun, UI va detektorlarga berilmaydi. store_category id: "s03:electronics"
```

Do'kon nomlari uydirma; haqiqiy kompaniyalarga mos kelishi tasodif. Generatorning ichki parametrlari (do'konning «xavf» darajasi, narx darajasi) chiqishga **tushmaydi**.

- `quality_score` (0–100) — sintetik sifat bahosi (reyting, qaytarish ulushi, sharhlar aralashmasi) — iste'molchi platformasi «qayerda sifatliroq» deb ko'rsatish uchun.
- `ref_price` — tovarning «adolatli» bozor narxi (generator bilan); dori-darmon uchun belgilangan eng yuqori narx sifatida ishlatilishi mumkin (sintetik).
- `findings` — **AI natijasi**. Ikkala platforma ham shu jadvalni o'qiydi: inspektor ro'yxat sifatida, iste'molchi «bu aksiya soxta» belgisi sifatida.

## 3. Ataylab joylangan anomaliyalar (ground truth)

Taklifning ~12% da generator quyidagilardan birini joylaydi va `ground_truth` ga yozadi:

| Turi | Qanday joylanadi | Qaysi detektor topadi |
| --- | --- | --- |
| `FAKE_DISCOUNT` | aksiyadan 3–10 kun oldin narx 25–60% oshirilgan, so'ng «−30%» | A/D (30 kunlik qoida) |
| `PCT_MISMATCH` | ko'rsatilgan % hisobdan 5+ p.p. farq qiladi | A |
| `PRICE_GOUGING` | narx kategoriya medianasidan 1,4–2,2 baravar baland | B |
| `HIGH_COMMISSION` | do'konning kategoriya komissiyasi me'yordan 1,5+ baravar yuqori | komissiya tahlili |
| `INSTALLMENT_MARKUP` | to'lov × oy > narx, 8–25% | E |
| `FAKE_SCARCITY` | «N dona qoldi» 24+ soat o'zgarmaydi | F |
| (`CLEAN`) | qolgan ~88% — halol, oddiy tebranish bilan | — |

Halol takliflarga ham real shovqin qo'shiladi — aks holda precision o'lchab bo'lmaydi:
- ±3% kunlik tebranish, 15% da bitta ataylab narx o'zgarishi (prays yangilanishi);
- ~12% halol takliflarda **haqiqiy aksiya** (eski narx = oldingi 30 kunning minimumi, ya'ni qoidaga mos);
- halol takliflarning ~45% (texnika, marketplace/texnika do'konlari) da **halol rassrochka** (to'lov × oy ≈ narx);
- marketplace/texnika do'konlaridagi ~1,5% halol takliflarda **«qotib qolgan» hisoblagichlar** (qiyin misollar): F detektori bularni xato topishi mumkin, bu halol natija.

Tekshirilgan (seed 42): 2270 taklif, 283 ta offer-nuqsoni (12,5%): FAKE_DISCOUNT 129, PRICE_GOUGING 69, PCT_MISMATCH 40, FAKE_SCARCITY 31, INSTALLMENT_MARKUP 14 + 3 ta HIGH_COMMISSION (do'kon×kategoriya). Boshqa seed'larda ham 12–13,5%.

Cheklov: narx anomaliyasini median bilan topadigan detektor uchun tovarda 3 ta taklif bo'lib ikkitasi baland bo'lsa median ham baland chiqadi. Bu qiyin holat; detektor `ref_price`/kategoriya normasiga ham tayansin.
Generator `--seed 42` bilan **qayta ishlab chiqariladi**: hamma bir xil bazani oladi.

## 4. API (qoralama — tasdiqlangach `docs/api-contract.md` ga ko'chiriladi)

Umumiy:
- `GET /offers/{id}/history` → `[{date, price, old_price}]` (60 kun)
- `GET /findings?type=&severity=&store=&category=&status=&limit=`
- `POST /findings/{id}/review` → `{decision, comment}`
- `GET /ai/metrics` → har detektor uchun precision/recall/F1 + ablation jadvali (ground truth bilan solishtirilgan)

Inspektor:
- `GET /inspector/overview?category=&from=&to=` → KPI: takliflar, do'konlar, topilgan holatlar turlar bo'yicha, «Halol chegirmalar indeksi»
- `GET /inspector/price-anomalies?category=&store=&min_ratio=` → narxi medianadan baland takliflar
- `GET /inspector/fake-promos?category=&store=` → soxta aksiya holatlari + tarix
- `GET /inspector/commissions` → matritsa do'kon × kategoriya: `commission_pct`, `norm`, `delta`
- `GET /inspector/stores/{id}` → do'kon profili: holatlar soni, aksiya ulushi, komissiyalar

Iste'molchi:
- `GET /consumer/search?q=&category=`
- `GET /consumer/products/{id}/offers` → 3–10 do'kon, narx bo'yicha tartiblangan; har birida `quality_score`, `promo`, `finding` (soxta aksiya belgisi)
- `GET /consumer/deals?category=` → faqat tasdiqlangan (soxta emas) haqiqiy aksiyalar
- `GET /consumer/products/{id}/history`

Qoida: frontend avval `backend/mocks/synthetic/` dagi JSON bilan ishlaydi, kontrakt o'zgarmaydi (CLAUDE.md qoida №1).

## 5. Qaysi fayl qayerda

- Generator: `data_gen/` (Muhammadshahzod) → `python -m data_gen.generate --seed 42` (0,2 soniya)
- Natija: `data/synthetic/*.csv` (git'da yo'q, qayta yaratiladi) + Postgres'ga yuklash: `python -m data_gen.load --seed 42` (sxema `synth`, `--reset` hammasini o'chirib qayta yaratadi)
- Python'dan: `from data_gen.generate import build; db = build(42)` — Postgres'siz ham ishlaydi (Umarxo'ja uchun qulay)
- Namuna (har jadvaldan ~20 qator, haqiqiy shaklda): `backend/mocks/synthetic/*.json` — **git'da bor**, frontend darhol shu bilan ishlaydi
- AI: `ml/` (Umarxo'ja) → `findings` jadvaliga yozadi
