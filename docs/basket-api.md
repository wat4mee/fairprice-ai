# Aqlli savat (OpenCesta g'oyasi): API shartnomasi

Xaridor savatga tovar soladi, tizim «qaysi do'konda (yoki qaysi 2–3 do'konda) hammasini arzonga olish mumkin» ni **yetkazib berish va minimal buyurtmani hisobga olib** hisoblaydi.
Ma'lumot sintetik. **Yetkazib berish narxi, bepul yetkazib berish chegarasi va minimal buyurtma sintetik** (do'kon turi va id'dan deterministik hisoblanadi), javobda `logistics_synthetic: true`.

## `POST /consumer/basket/plan`
JSON:
```json
{"items": [{"product_id": "p0068", "qty": 2}, {"product_id": "p0027", "qty": 1}], "max_stores": 3, "lang": "uz"}
```
- `items`: 1–12 ta, `qty` 1–20, `product_id` — variant id (`/consumer/search` javobidagi `variants[].id`). Takroriy id'lar qo'shiladi.
- `max_stores`: 1–3 (standart 3).

Javob `200`:
```json
{
  "source": "demo", "logistics_synthetic": true,
  "items": [{"product_id": "p0068", "qty": 2, "name": {"uz","ru","en"}, "pack": {"uz","ru","en"}, "offers_count": 6}],
  "single": { "...plan...": "eng arzon BITTA do'kon (hammasi bor va minimal buyurtma bajarilgan) yoki null" },
  "split":  { "...plan...": "2–3 do'konga bo'lib olish (eng arzon yig'indi) yoki null" },
  "recommended": "single | split | null",
  "saving_vs_single": 4200,
  "alternatives": [ "...plan..." ],
  "unavailable": [],
  "notes": ["split_saves", "free_delivery_gap:s11:12300"]
}
```
`plan`:
```json
{"stores": [
   {"store": {"id","name","type","city":{"uz","ru","en"},"rating"},
    "lines": [{"product_id","name":{...},"pack":{...},"qty","price","line_total","promo_verdict":"none|real|suspicious|fake","flags":1}],
    "goods_total": 20500, "delivery_fee": 15000, "free_delivery_from": 200000, "free_delivery_gap": 179500,
    "min_order": 50000, "min_order_ok": true, "delivery_days": 2, "grand_total": 35500}],
 "goods_total": 20500, "delivery_total": 15000, "grand_total": 35500, "stores_count": 1}
```
- `free_delivery_gap` — bepul yetkazib berishgacha yetmaydigan summa (0 bo'lsa yetkazib berish bepul).
- `recommended`: `split` faqat umumiy yig'indi (yetkazib berish bilan) `single`dan **kamida 3%** arzon bo'lsa, aks holda `single`. `single` yo'q bo'lsa (hech bir do'konda hammasi yo'q yoki minimal buyurtma bajarilmaydi) — `split`, ikkalasi ham yo'q bo'lsa `null`.
- `unavailable`: umuman biror do'konda ham bo'lmagan `product_id`lar.
- Soxta/shubhali chegirmali taklifni tanlash mumkin, lekin `promo_verdict` va `flags` ko'rsatiladi (UI belgilashi kerak).
- Xatolar: `400` (`items` bo'sh yoki 12 dan ko'p), `404` (`unknown_product` + `ids`), `422` (qty/max_stores noto'g'ri).

## `GET /consumer/basket/logistics`
`[{"store_id","name","type","delivery_fee","free_delivery_from","min_order","delivery_days"}]` — hamma do'konlar (sintetik), UI izohi uchun.

## Frontend uchun
- Savat brauzerda saqlanadi (`localStorage`, `compareList.ts` kabi), 12 tagacha, qty 1–20.
- Sarlavhada «Savat» havolasi (hisoblagich bilan), `/app/basket` sahifa, tovar sahifasida va kartalarda «Savatga qo'shish».
- Sahifa: savat ro'yxati (qty ±, o'chirish), tavsiya kartasi («Eng arzon: …, jami …»), «Bitta do'kon» va «Bo'lib olish» solishtirmasi, har bir do'kon bo'yicha tarkib (yetkazib berish, bepul yetkazib berishgacha qancha qolgani, minimal buyurtma), tejalgan summa, shubhali chegirma belgisi, «Do'konga o'tish» (demo: uydirma do'kon, tugma o'chiq yoki «namoyish» izohi bilan).
