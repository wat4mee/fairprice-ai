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
    {"layer": "E", "code": "INSTALLMENT_MARKUP", "severity": "INFO",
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
| D | `PRICE_SPIKE_BEFORE_DISCOUNT` | SIGNAL |
| E | `INSTALLMENT_MARKUP` | **INFO** (справочно: `evidence.affects_status=false`, статус не меняет, в жалобу не идёт; при `is_full_cost=false` сумма — это «известные платежи», не полная стоимость) |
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

## PDF-протокол — поля

Номер кейса, дата и время (UTC), ссылка на товар, продавец, текущая цена, заявленная старая цена, показанный %, рынок (min / median / max), статус, причины, покрытие («kuzatildi: N kun / 30»), график цены, пункт правил, SHA-256 снимка (`snapshots.sha256`), место для подписи инспектора.


**Уровни причин:** `FACT`, `SIGNAL`, `INFO`. `INFO` — нейтральный справочный блок (не красный и не оранжевый), не влияет на `status`.

### Покрытие D (скачок обычной цены)

Необязательное поле `coverage.D` для ответов анализатора. Объект содержит:
`status` (`EVALUATED` или `INSUFFICIENT_DATA`), `reason` (nullable),
`snapshots`, `hours_observed`, `required_snapshots`, `required_hours`.
Причины недоступности: `NO_ACTIVE_DISCOUNT`, `UNCONFIRMED_START`,
`UNKNOWN_OFFER`, `TOO_FEW_OBSERVATIONS`, `SHORT_HISTORY`, `GAP_IN_HISTORY`,
`CONFLICTING_OBSERVATIONS`. D не подменяет покрытие A и не меняет статус
на основании одной лишь нехватки данных. Старые ответы могут не содержать D.

`PRICE_SPIKE_BEFORE_DISCOUNT` отражает устойчивое повышение обычной цены
с последующим возвратом к прежнему уровню около начала скидки. Это сигнал,
а не доказательство нарушения. Evidence: `baseline_price`, `peak_price`,
`after_price`, `increase_pct`, `rise_observed_at`, `fall_observed_at`,
`discount_observed_at`, `rise_snapshot_id`, `fall_snapshot_id`, `seller_id`,
`sku_id`, `terms`, `hours_observed`, `snapshots`. Указанные даты — даты
наблюдений, а не точные даты изменения на площадке.

## Демо-платформа `/demo/*` (синтетические данные)

Данные генерирует `demodata/generate.py` (seed=42, 31 день истории, шаг 12 ч, вымышленные магазины). Всё помечено `"source": "demo"`,
к реальной БД и `/stats`, `/metrics`, `/index` отношения не имеет. «Правило 48 часов» и уведомления о комиссии — **предложение**
для Комитета, не действующая норма. «Сейчас» внутри набора фиксировано: `GET /demo/meta` → `now`.

| Метод | Путь | Что возвращает |
| --- | --- | --- |
| GET | `/demo/meta` | `now`, магазины, маркетплейсы |
| GET | `/demo/products?q=` | товары: `offers[]` (по цене за единицу), `cheapest`, `badge` каждого предложения |
| GET | `/demo/products/{id}` | то же + `history[]` (61 точка, `{ts, price}`) в каждом предложении |
| GET | `/demo/basket?items=yog,un,...` | магазины с полным набором, `total`, `cheapest`, `saving_vs_next` |
| GET | `/demo/notices?status=&kind=` | лента уведомлений (`PRICE` / `COMMISSION`), `hours_left`, `recommendation` |
| POST | `/demo/notices` | магазин подаёт уведомление `{kind, store_id, product_id?, old, new, reason, effective_at?}`; `effective_at` по умолчанию +48 ч |
| POST | `/demo/notices/{id}/review` | `{decision: confirm\|reject, comment}` → статус `APPROVED` / `REJECTED` |
| GET | `/demo/violations?kind=&severity=` | нарушения с доказательствами |
| GET | `/demo/cartels` | синхронные повышения (≥3 магазинов за 24 ч), SIGNAL |
| GET | `/demo/commissions` | история комиссий маркетплейсов и их уведомления |
| GET | `/demo/index` | `score` = доля предложений без нарушений |

`badge` предложения: `FAKE_DISCOUNT`, `HONEST_DISCOUNT`, `NO_NOTICE_INCREASE`, `NOTICE_TOO_LATE`, `SYNC_INCREASE`, `PRICE_ANOMALY`, `OK`.
`status` уведомления: `PENDING`, `APPROVED`, `SUSPICIOUS`, `REJECTED`. Виды нарушений: `FAKE_DISCOUNT` (FACT, слой A, тот же `ml.analyze`),
`NO_NOTICE_INCREASE`, `NOTICE_TOO_LATE`, `NO_NOTICE_COMMISSION` (FACT по предложенному правилу), `SYNC_INCREASE`, `PRICE_ANOMALY` (SIGNAL).
Рекомендация (`recommendation.action`: `approve` / `review` / `reject`) формируется правилами в `ml/notices.py`; это подсказка инспектору, не решение.
