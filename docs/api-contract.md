# Контракт API FairPrice AI

Базовый адрес локально: `http://localhost:8000`. Документация Swagger: `/docs`.
Режим без БД для фронтенда и бота: `MOCK_MODE=1` (ответы из `backend/mocks/`).

## POST /check

Запрос: `{"url": "https://uzum.uz/uz/product/<slug>-<productId>?skuId=<sku>"}`

Ответ (реальный пример — `backend/mocks/check_example.json`):

```json
{
  "case_id": "c_1",
  "product": {"title": "...", "store": "uzum", "url": "...", "category": "smartphones"},
  "seller": {"id": "uzum:max007", "name": "MAXPOWER", "on_platform_since": "2024-05-05", "rating": 4.8, "orders": 8049},  // null, если продавец не определён
  "status": "FACT | SIGNAL | INSUFFICIENT_DATA | NORMAL",
  "coverage": {"days_observed": 0.0, "days_required": 30, "snapshots": 1},
  "reasons": [
    {"layer": "E", "code": "INSTALLMENT_MARKUP", "severity": "FACT",
     "text": "Muddatli to'lov: 4 628 960 × 3 oy = 13 886 880 so'm — narxdan 1 487 880 so'm (12.0%) qimmat...",
     "evidence": {"monthly": 4628960, "months": 3, "total": 13886880, "price": 12399000, "overpay": 1487880, "overpay_pct": 12.0}}
  ],
  "market": {"min": null, "median": null, "max": null, "matches": 0},
  "prices": {"current": 12399000, "old": 18500000, "card": null, "shown_discount_pct": 33},
  "summary_uz": "...",
  "protocol_url": "/cases/c_1/protocol.pdf"
}
```

Причины отсортированы: сначала FACT, потом SIGNAL. Коды причин:

| Слой | Код | Уровень |
| --- | --- | --- |
| A | `NO_REAL_DISCOUNT`, `PCT_MISMATCH`, `OLD_ABOVE_PRE_DISCOUNT_MIN` | FACT |
| B | `OLD_ABOVE_MARKET_MAX`, `OLD_ABOVE_MARKET_MEDIAN` | SIGNAL |
| C | `SELLER_ALWAYS_DISCOUNT`, `SELLER_SAME_MARKUP` | SIGNAL |
| D | (TODO Umarxo'ja: скачки цены, ruptures) | FACT / SIGNAL |
| E | `INSTALLMENT_MARKUP` | FACT |
| F | `STOCK_FROZEN`, `CARTS_FROZEN` | SIGNAL |

## Остальные эндпоинты

| Метод | Путь | Что возвращает |
| --- | --- | --- |
| GET | `/health` | `{"ok": true, "mock": false}` |
| GET | `/cases?status=&category=&limit=` | Список кейсов (FACT сверху) |
| GET | `/cases/{id}` | Ответ `/check` + `history: [{ts, price, old_price}]` |
| POST | `/cases/{id}/review` | `{"decision": "confirm" \| "reject", "comment": "..."}` |
| GET | `/stats` | KPI: products, snapshots, cases, FACT, SIGNAL |
| GET | `/cases/{id}/protocol.pdf` | PDF-протокол (TODO, сейчас 501) |
| GET | `/sellers/{id}` | Страница продавца (TODO, сейчас 501) |

## Iste'molchi API (`/consumer/*`) — sintetik baza

Ma'lumot uydirma (`docs/synthetic-data-spec.md`). Ishlaydi Postgres'siz va `MOCK_MODE`siz: `uvicorn backend.app.main:app`.
Har javobda `"note": "DEMO MA'LUMOT — sintetik"` bor, UI'da doim ko'rsatilsin. Real javob namunalari: `backend/mocks/synthetic/consumer_*.json`.

| Метод | Путь | Что возвращает |
| --- | --- | --- |
| GET | `/consumer/categories` | `[{code, name_uz, products, offers}]` — `food`, `electronics`, `medicine` |
| GET | `/consumer/search?q=&category=&limit=` | `{total, items:[{id,title,category,category_uz,subcategory,brand,unit,quality_score, offers_count,min_price,max_price,savings_pct,cheapest_store,has_real_deal}]}`, limit ≤ 100 |
| GET | `/consumer/products/{id}/offers` | `{product, offers:[offer]}`, narx bo'yicha o'sish tartibida |
| GET | `/consumer/products/{id}/history` | `{product, series:[{offer_id, store, min_30d, points:[{date,price,old_price}]}]}` (60 kun) |
| GET | `/consumer/deals?category=&limit=` | faqat `promo_verdict = real` aksiyalar, chegirma bo'yicha kamayish tartibida |

`offer`: `offer_id, store{id,name,type,city,rating}, price, old_price, shown_discount_pct, promo_label, promo_verdict, rating, stock_left, installment{monthly,months,total,overpay_pct}|null, price_vs_median, flags[{code,layer,severity,text}], badges[]`.

- `promo_verdict`: `none` — aksiya yo'q; `real` — tekshiruvdan o'tdi; `suspicious` — signal (shubhali); `fake` — qoida buzilishi (FACT).
- `badges`: `cheapest`, `best_quality` (eng yuqori reyting), `best_value` (reyting / nisbiy narx).
- `price_vs_median` — narx / shu tovarning do'konlardagi medianasi (≥ 1.25 bo'lsa «bozordan qimmat» belgisi mumkin).
- `flags[].text` — o'zbekcha tushuntirish, UI'da to'g'ridan-to'g'ri ko'rsatish mumkin.
- Hozircha `flags` bazaviy qoidalardan (A/B/E/F) keladi; Umarxo'ja detektorlari tayyor bo'lgach manba almashadi, **format o'zgarmaydi**.

## PDF-протокол — поля

Номер кейса, дата и время (UTC), ссылка на товар, продавец, текущая цена, заявленная старая цена, показанный %, рынок (min / median / max), статус, причины, покрытие («kuzatildi: N kun / 30»), график цены, пункт правил, SHA-256 снимка (`snapshots.sha256`), место для подписи инспектора.
