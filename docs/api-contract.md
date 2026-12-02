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

## Iste'molchi API (`/consumer/*`) — sintetik baza

Ma'lumot uydirma, yagona demo bazasi (`demodata/generate.py`, 420 tovar × 15 do'kon): Xaridor ilovasi, Qo'mita paneli va PDF bir xil narx va buzilishlarni ko'rsatadi. Ishlaydi Postgres'siz: `uvicorn backend.app.main:app`.
Har javobda `"note": "DEMO MA'LUMOT — sintetik"` bor, UI'da doim ko'rsatilsin. Namunalar: `backend/mocks/synthetic/consumer_*.json` (`python -m backend.app.export_mocks`).

**Oila (family).** Bir xil tovar (nom + brend) bitta «oila»: ichida qadoq variantlari (0,5 l / 1 l ...). Narx faqat bir xil qadoq ichida solishtiriladi. `id` oilasi: `sut-mehr`. Variant id — eski tovar id (`p0035`). Hamma matn maydonlari `I18n` = `{uz, ru, en}`; brend va do'kon nomlari tarjima qilinmaydi.

| Метод | Путь | Что возвращает |
| --- | --- | --- |
| GET | `/consumer/categories` | `[{code, name:I18n, families, products, offers}]` — `food`, `electronics`, `medicine` |
| GET | `/consumer/search?q=&category=&limit=` | `{total, items:[family + {variants[], offers_count, min_price, max_price, savings_pct, cheapest_store, has_real_deal}]}`; `q` uz/ru/en nomlari, brend va kategoriya bo'yicha qidiradi; limit ≤ 100; narxlar — birinchi (kichik) variant uchun |
| GET | `/consumer/families/{id}` | `{family, variants[], selected}`; `id` — oila yoki variant id (variant bo'lsa `selected` = shu variant) |
| GET | `/consumer/products/{variantId}/offers` | `{family, product:{id,pack,unit,qty}, offers:[offer]}`, narx bo'yicha o'sish tartibida |
| GET | `/consumer/products/{variantId}/history` | `{family, product, series:[{offer_id, store, min_30d, points:[{date,price,old_price}]}]}` (30 kun, sutkasiga bitta nuqta; `old_price` faqat oxirgi nuqtada) |
| GET | `/consumer/deals?category=&limit=` | `{items:[{family, product:{id,pack}, offer_id, store, price, old_price, discount_pct}]}` — faqat `promo_verdict = real`, chegirma bo'yicha kamayish tartibida |

`family`: `{id, name:I18n, base:I18n, brand, category:{code,name:I18n}, subcategory:I18n, quality_score, image}`.
`variant`: `{id, pack:I18n, unit, qty, offers_count, min_price, unit_price:{value,unit}|null}`.
`offer`: `{offer_id, store:{id,name,type,city:I18n,rating}, price, old_price, shown_discount_pct, promo_verdict, rating, unit_price:{value,unit}|null, price_vs_median, flags[], badges[]}`; `flag`: `{code, layer, severity, text, params}`.

- `promo_verdict`: `none` — aksiya yo'q; `real` — tekshiruvdan o'tdi; `suspicious` — signal (shubhali); `fake` — qoida buzilishi (FACT).
- `badges`: `cheapest`, `best_quality` (eng yuqori reyting), `best_value` (reyting / nisbiy narx).
- `price_vs_median` — narx / shu variantning do'konlardagi medianasi (≥ 1.25 bo'lsa «bozordan qimmat» belgisi mumkin).
- `unit_price` — faqat oziq-ovqat (kg / L), qolganlarda `null`.
- `flags[].text` — o'zbekcha zaxira matn; ilova `code` + `params` (`increase_pct`, `old_price`, `new_price`, `lead_hours`, `deviation_pct`, `median`, `pre_discount_min`, `pct_min`, `pct_max`, `n`, `store`) bo'yicha matnni foydalanuvchi tilida yasaydi.
- `offer_id` = `"<variant>|<do'kon>"`. `product.image`/`family.image` — rasm yo'li (`/consumer/img/<slug>.jpg`, fayl bo'lmasa `placeholder.svg`).
- Demo tovar `p0035` (oila `shokolad-yashil-vodiy`): haqiqiy aksiya, soxta aksiya va yuqori narx bitta tovarda.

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

`badge` предложения: `FAKE_DISCOUNT`, `HONEST_DISCOUNT`, `NO_NOTICE_INCREASE`, `NOTICE_TOO_LATE`, `SYNC_INCREASE`, `PRICE_ANOMALY`, `PRICE_GOUGING`, `OK`.
`status` уведомления: `PENDING`, `APPROVED`, `SUSPICIOUS`, `REJECTED`. Виды нарушений: `FAKE_DISCOUNT` (FACT, слой A, тот же `ml.analyze`),
`NO_NOTICE_INCREASE`, `NOTICE_TOO_LATE`, `NO_NOTICE_COMMISSION` (FACT по предложенному правилу), `SYNC_INCREASE`, `PRICE_ANOMALY`, `PRICE_GOUGING` (SIGNAL).
Рекомендация (`recommendation.action`: `approve` / `review` / `reject`) формируется правилами в `ml/notices.py`; это подсказка инспектору, не решение.

### Сопоставление уведомлений и сигналы (только синтетическое демо)

- Уведомление относится к одному повышению одного магазина/товара (или маркетплейса).
  Сверяются заявленные старая и новая цены (допуск 3%), для комиссии — 0,5 п.п.,
  и заявленное время начала: строго после предыдущего снимка и не позднее первого
  снимка с повышением. Уведомление, поданное после начала повышения, не засчитывается.
  При ровно 48 часах уведомление своевременно; меньше 48 — поздно. Время берём от
  заявленного начала, а не от момента более позднего наблюдения. Совпавшее уведомление
  применяется только к своему событию. При неоднозначном совпадении или недостаточных
  полях возвращается внутренний результат `INSUFFICIENT`, не нарушение. Снижение цены
  и отсутствие изменения не считаются повышением.
- В `evidence` событий цены/комиссии при наличии добавляются `previous_observed_at`,
  `notice_id` и `effective_at`; существующие поля сохраняются. События по 48 часам
  дополнительно помечаются `rule_basis: "PROPOSED_48H"`. Этот сценарий иллюстрирует
  предложение, не действующую норму. При вводе через POST некорректная дата (в том
  числе без часового пояса) или значение, не описывающее повышение, возвращает 400.
- `SYNC_INCREASE` — только SIGNAL: минимум три различных магазина с сопоставимым
  предложением, окно не более 24 часов включительно. Повтор одного магазина не
  увеличивает число участников. Повторный отдельный эпизод возможен.
- `PRICE_GOUGING` («yuqori narx») — только SIGNAL: не менее четырёх сопоставимых положительных цен;
  цена магазина выше медианы ДРУГИХ магазинов на 25% и более, но менее чем на 50% (от +50% — `PRICE_ANOMALY`),
  и выше самой дорогой из остальных не менее чем на 10%. Два дорогих магазина сразу не обвиняются.
  В `evidence`: `store`, `price`, `median` (остальных), `deviation_pct`.
- `PRICE_ANOMALY` — только SIGNAL: не менее четырёх сопоставимых положительных
  цен от разных магазинов. Пустая/невалидная выборка не даёт сигнала. Нулевой MAD
  сам по себе недостаточен; допустимо сигнализировать при трёх одинаковых
  опорных ценах и отклонении не менее 50%.
- Рекомендация формируется шаблоном и не меняет категорию, статус или решение
  инспектора. Позднее уведомление о комиссии остаётся на рассмотрении, без
  переиспользования кода нарушений цены.

Для предварительного POST `/demo/import/validate` время из строки — момент нового снимка.
Уведомление, которое вступает в силу позже, не покрывает более раннюю цену даже при совпадении суммы.
Проверка не сохраняет прайс-лист и не меняет статус уведомлений.
