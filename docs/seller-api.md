# Do'kon portali (3-platforma): API shartnomasi

Barcha yo'llar `/seller/*`, hozircha loginsiz (demo). Ma'lumot sintetik, holat **xotirada** (server qayta ishga tushsa o'chadi). Javoblarda `source: "demo"`.
Matnlar o'zbekcha (lotin), `lang=uz|ru|en` berilsa shu tilda (AI tahlil matni).

## 1. Yuklash va tahlil (bazaga yozmaydi)
`POST /seller/upload` — `multipart/form-data`:
- `file` — `.xlsx` yoki `.csv` (UTF-8, `,` yoki `;`), ≤ 2 MB, ≤ 500 qator.
- `store_name` — do'kon nomi (2–40 belgi).
- `lang` — ixtiyoriy.

Ustunlar (sarlavha qatori, kattaligi farq qilmaydi, sinonimlar qabul qilinadi):

| Ustun | Sinonimlar | Ma'nosi |
|---|---|---|
| `nom` | name, nomi, tovar, наименование | tovar nomi (majburiy) |
| `tur` | type, kategoriya, category | oziq-ovqat / elektronika / dori (ixtiyoriy, bo'sh bo'lsa AI aniqlaydi) |
| `soni` | qty, miqdor, stock, количество | qoldiq, butun son ≥ 0 |
| `narx` | price, цена | so'm, butun son > 0 |
| `foiz` | commission, komissiya, stavka | komissiya foizi 0–40, ixtiyoriy (bitta qatorda yoki hammasida bir xil) |

Javob `200`:
```json
{
  "upload_id": "u_ab12cd34",
  "store_name": "Mening do'konim",
  "rows_total": 12, "rows_ok": 10, "rows_failed": 2,
  "commission_pct": 11.0,
  "rows": [
    {"line": 2, "name": "Sut", "category": "food", "qty": 40, "price": 6100,
     "status": "matched",
     "match": {"product_id": "p0003", "name": "Sut", "pack": "0,5 l", "confidence": 0.93},
     "market": {"median": 5900, "min": 5600, "max": 9200, "stores": 5},
     "price_flag": "ok",
     "error": null}
  ],
  "ai": {"mode": "gemini|simple", "text": "10 ta qatordan 8 tasi katalogdagi tovarga mos tushdi...", "warnings": ["Sut: narx bozor medianasidan 25% yuqori"]},
  "synthetic": true
}
```
- `status`: `matched` (katalogdagi tovarga mos), `new` (katalogda yo'q, yangi tovar sifatida qo'shiladi), `invalid` (xato).
- `price_flag`: `ok`, `high` (bozor medianasidan ≥ 25% yuqori), `low` (≥ 30% past), `null`.
Xatolar: `400` (`bad_file`, `too_large`, `too_many_rows`, `missing_columns` + `columns`), `422` (`store_name`).
Qatordagi xato `rows[i].status="invalid"` va `error` matni bilan, butun yuklash rad etilmaydi.

## 2. Bazaga qo'shish
`POST /seller/commit` — JSON `{"upload_id": "u_ab12cd34"}`
Javob: `{"store_id": "s16", "store_name": "...", "offers_added": 8, "products_added": 2, "commission_pct": 11.0, "visible_in": ["/app/", "/regulator/"]}`.
Bir upload_id ikki marta qo'shilmaydi (`409 already_committed`). Qo'shilgach do'kon va takliflar Xaridor qidiruvida va inspektor panelida (Do'konlar tabi) ko'rinadi.

## 3. Do'konlar ro'yxati (portal uchun)
`GET /seller/stores` → `[{"store_id","store_name","commission_pct","offers","created_at"}]` — faqat portal orqali qo'shilganlar.

## 4. Komissiya foizini oshirish so'rovi
`POST /seller/commission-request` — JSON `{"store_id": "s16", "new_pct": 13.5, "reason": "Logistika xarajati oshdi"}`
- Qoida (taklif): `new_pct` hozirgidan baland, ≤ 40; sabab 5–300 belgi.
- Javob: `{"request_id": "r_…", "status": "PENDING", "effective_at": "<hozir + 48 soat, ISO UTC>", "notice_id": "n_…"}`.
- Inspektor panelining «Xabarlar» tabida COMMISSION xabarnomasi paydo bo'ladi (48 soatlik taymer bilan), tasdiqlash/rad etish mavjud mexanizm bilan.

## 5. Chat (do'kon ↔ inspektor)
- `GET /seller/chat/{store_id}` → `{"store_id","messages":[{"id","from":"seller|inspector","text","at"}]}`
- `POST /seller/chat/{store_id}` — JSON `{"from": "seller|inspector", "text": "…"}` (1–500 belgi) → qo'shilgan xabar.
- Inspektor shu yerdan javob beradi (inspektor panelidagi «Do'konlar» tabi ichida chat). Yangi xabarlar `GET` ni har 5 soniyada so'rash bilan olinadi (WebSocket yo'q).

## Frontend uchun
- Sahifa: `/app/seller` (Xaridor ilovasi ichida); vitrina sarlavhasida «Do'konlar uchun» tugmasi.
- Qadamlar: 1) fayl + do'kon nomi → 2) tahlil jadvali (matched/new/invalid, narx belgilari, AI matn) → 3) «Bazaga qo'shish» → 4) komissiya so'rovi formasi va chat.
- Namuna fayl: `GET /seller/template.csv` (sarlavha + 3 qator).

## 6. Do'kon takliflari (chegirma tekshiruvi uchun ro'yxat)
`GET /seller/stores/{store_id}/offers` → `[{"product_id","name","pack","price","market":{"median","min","max","stores"}|null}]`. Do'kon yo'q: `404 store_not_found`.

## 7. Chegirmani e'lon qilishdan oldin tekshirish (VMQ № 75)
`POST /seller/discount-check` — JSON `{"store_id": "s16", "product_id": "p0003", "old_price": 8000, "new_price": 6000, "lang": "uz"}`
Qoida: chegirmadan oldingi (ko'rsatiladigan eski) narx shu do'konning oxirgi 30 kundagi eng past narxidan baland bo'lmasligi kerak.
Javob `200`:
```json
{"verdict": "ok|fake|no_discount",
 "product": {"id": "p0003", "name": "Sut", "pack": "0,5 l"},
 "current_price": 6100, "min_30d": 6100,
 "old_price": 8000, "new_price": 6000,
 "shown_discount_pct": 25.0,          // ko'rsatilmoqchi bo'lgan chegirma
 "legit_discount_pct": 1.6,           // qonuniy (eski narx = 30 kunlik minimum bo'lganda)
 "recommended_old_price": 6100,
 "market": {"median": 5900, "min": 5600, "max": 9200, "stores": 5} ,
 "text": "Eski narx 30 kunlik minimumdan 31% baland: bunday chegirma soxta hisoblanadi...",
 "ai_mode": "gemini|simple", "source": "demo"}
```
- `ok`: eski narx ≤ 30 kunlik minimum. `fake`: eski narx minimumdan baland. `no_discount`: yangi narx eski narxdan past emas.
- Xatolar: `404` (`store_not_found`, `offer_not_found`), `422` (narxlar musbat butun son bo'lishi kerak).

## 8. Inspektor uchun AI javob loyihasi (chat)
`POST /seller/chat/{store_id}/draft` — JSON `{"lang": "uz"}` (tanasi ixtiyoriy) →
`{"text": "…tahrirlash mumkin bo'lgan javob loyihasi…", "mode": "gemini|simple", "facts": {"old_pct": 11.0, "new_pct": 13.5, "jump_pp": 2.5, "reason": "…", "peers": [{"name": "Bozor24", "rate": 11.0}]}, "source": "demo"}`.
- Faqat inspektor panelida ishlatiladi. Matn avtomatik yuborilmaydi: inspektor tahrirlab o'zi yuboradi.
- So'rov yo'q bo'lsa ham `200` (umumiy matn, `facts` bo'sh). Do'kon yo'q: `404 store_not_found`.
