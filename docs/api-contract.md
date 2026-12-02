# Контракт API FairPrice AI

Базовый адрес локально: `http://localhost:8000`. Документация Swagger: `/docs`.
Реальные эндпоинты Uzum (`/check`, `/cases*`, `/stats`, `/sellers`, реальный PDF, `/index`) удалены из `main` и остаются только в истории git. Текущий сервер работает полностью на синтетических данных без PostgreSQL и внешних ключей.

## Служебный эндпоинт

| Метод | Путь | Что возвращает |
| --- | --- | --- |
| GET | `/health` | `{"ok": true, "time": "..."}` |

## Демо-платформа `/demo/*` (синтетические данные)

Данные генерирует `demodata/generate.py` (`SEED = 42`, 420 товаров × 15 вымышленных магазинов, 4 маркетплейса, 31 день истории, шаг 12 ч, с `ground_truth`). Всё помечено `"source": "demo"`. «Правило 48 часов» и уведомления о комиссии — **предложение** для Комитета, не действующая норма. «Сейчас» внутри набора фиксировано: `GET /demo/meta` → `now`.

| Метод | Путь | Что возвращает |
| --- | --- | --- |
| GET | `/demo/meta` | `now`, магазины, маркетплейсы |
| GET | `/demo/products?q=` | товары: `offers[]` (по цене за единицу), `cheapest`, `badge` каждого предложения |
| GET | `/demo/products/{id}` | то же + `history[]` (61 точка, `{ts, price}`) в каждом предложении |
| GET | `/demo/basket?items=p0001,...` | магазины с полным набором, `total`, `cheapest`, `saving_vs_next` |
| GET | `/demo/notices?status=&kind=` | лента уведомлений (`PRICE` / `COMMISSION`), `hours_left`, `recommendation` |
| GET | `/demo/notices/{id}` | карточка одного уведомления |
| POST | `/demo/notices` | магазин подаёт уведомление `{kind, store_id, product_id?, old, new, reason, effective_at?}`; `effective_at` по умолчанию +48 ч |
| POST | `/demo/notices/{id}/review` | `{decision: confirm\|reject, comment}` → статус `APPROVED` / `REJECTED` |
| GET | `/demo/violations?kind=&severity=` | нарушения с доказательствами |
| GET | `/demo/violations/{id}/protocol.pdf` | A4 PDF-протокол нарушения (WeasyPrint, с 30-дневным графиком и пометкой демо) |
| GET | `/demo/cartels` | синхронные повышения (≥3 магазинов за 24 ч), SIGNAL |
| GET | `/demo/commissions` | история комиссий маркетплейсов и их уведомления |
| GET | `/demo/index` | `score` = доля предложений без нарушений |
| POST | `/demo/import/validate` | проверка прайс-листа (JSON или `text/csv`, ≤1000 строк, без сохранения) |

`badge` предложения: `FAKE_DISCOUNT`, `HONEST_DISCOUNT`, `NO_NOTICE_INCREASE`, `NOTICE_TOO_LATE`, `SYNC_INCREASE`, `PRICE_GOUGING`, `PRICE_ANOMALY`, `OK`.
`status` уведомления: `PENDING`, `APPROVED`, `SUSPICIOUS`, `REJECTED`.
Виды нарушений: `FAKE_DISCOUNT` (FACT, слой A, тот же `ml.analyze`), `NO_NOTICE_INCREASE`, `NOTICE_TOO_LATE`, `NO_NOTICE_COMMISSION` (FACT по предложенному правилу), `SYNC_INCREASE`, `PRICE_GOUGING`, `PRICE_ANOMALY` (SIGNAL).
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
- `PRICE_GOUGING` («yuqori narx», `ml/notices.py::detect_overpriced`) — только SIGNAL:
  не менее четырёх сопоставимых положительных цен; цена магазина выше медианы других
  магазинов на 25% и более, но менее чем на 50% (от +50% — `PRICE_ANOMALY`), и выше
  самой дорогой из остальных не менее чем на 10%. Два дорогих магазина сразу не обвиняются.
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

## Слои детектора `ml/analyze.py` (используются демо-генератором)

Причины отсортированы: сначала FACT, потом SIGNAL, затем INFO.

| Слой | Код | Уровень |
| --- | --- | --- |
| A | `NO_REAL_DISCOUNT`, `PCT_MISMATCH`, `OLD_ABOVE_PRE_DISCOUNT_MIN` | FACT |
| B | `OLD_ABOVE_MARKET_MAX`, `OLD_ABOVE_MARKET_MEDIAN` | SIGNAL |
| C | `SELLER_ALWAYS_DISCOUNT`, `SELLER_SAME_MARKUP` | SIGNAL |
| D | `PRICE_SPIKE_BEFORE_DISCOUNT` | SIGNAL |
| E | `INSTALLMENT_MARKUP` | **INFO** (справочно: `evidence.affects_status=false`, статус не меняет) |
| F | `STOCK_FROZEN`, `CARTS_FROZEN` | SIGNAL |

### Покрытие D (скачок обычной цены)

Необязательное поле `coverage.D` для ответов анализатора: `status` (`EVALUATED` / `INSUFFICIENT_DATA`), `reason` (nullable), `snapshots`, `hours_observed`, `required_snapshots`, `required_hours`. `PRICE_SPIKE_BEFORE_DISCOUNT` отражает устойчивое повышение обычной цены с возвратом около начала скидки и является сигналом, а не доказательством нарушения.

## Iste'molchi API (`/consumer/*`) — sintetik baza

Ma'lumot uydirma (`docs/synthetic-data-spec.md`). Ishlaydi Postgres'siz: `uvicorn backend.app.main:app`.
Har javobda `"note": "DEMO MA'LUMOT — sintetik"` bor, UI'da doim ko'rsatilsin.

| Метод | Путь | Что возвращает |
| --- | --- | --- |
| GET | `/consumer/categories` | `[{code, name_uz, products, offers}]` — `food`, `electronics`, `medicine` |
| GET | `/consumer/search?q=&category=&limit=` | `{total, items:[...]}`, limit ≤ 100 |
| GET | `/consumer/products/{id}/offers` | `{product, offers:[offer]}`, narx bo'yicha o'sish tartibida |
| GET | `/consumer/products/{id}/history` | `{product, series:[{offer_id, store, min_30d, points:[{date,price,old_price}]}]}` |
| GET | `/consumer/deals?category=&limit=` | faqat `promo_verdict = real` aksiyalar, chegirma bo'yicha kamayish tartibida |
