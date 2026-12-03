# Контракт API FairPrice AI

Базовый адрес локально: `http://localhost:8000`. Документация Swagger: `/docs`.
Реальные эндпоинты Uzum (`/check`, `/cases*`, `/stats`, `/sellers`, реальный PDF, `/index`) удалены из `main` и остаются только в истории git. Текущий сервер работает полностью на синтетических данных без PostgreSQL и внешних ключей.

## Служебный эндпоинт

| Метод | Путь | Что возвращает |
| --- | --- | --- |
| GET | `/health` | `{"ok": true, "source": "demo", "ready": true, "data": {products, stores, offers, violations}, "app": true, "uptime_s": 123}` |

## Iste'molchi API (`/consumer/*`) — sintetik baza

Ma'lumot uydirma, yagona demo bazasi (`demodata/generate.py`, 420 tovar × 15 do'kon): Xaridor ilovasi, Qo'mita paneli va PDF bir xil narx va buzilishlarni ko'rsatadi. Ishlaydi Postgres'siz: `uvicorn backend.app.main:app`.
Har javobda `"note": "DEMO MA'LUMOT — sintetik"` bor, UI'da doim ko'rsatilsin. Namunalar: `backend/mocks/synthetic/consumer_*.json` (`python -m backend.app.export_mocks`).

**Oila (family).** Bir xil tovar (nom, brendsiz: «Sut», «Non», «Telefon») bitta «oila»: ichida qadoq variantlari (0,5 l / 1 l ...). Narx faqat bir xil qadoq ichida solishtiriladi. `id` oilasi: `sut-mehr`. Variant id — eski tovar id (`p0027`). Hamma matn maydonlari `I18n` = `{uz, ru, en}`; brend va do'kon nomlari tarjima qilinmaydi.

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
`offer`: `{offer_id, store:{id,name,type,city:I18n,rating}, price, old_price, shown_discount_pct, promo_verdict, rating, unit_price:{value,unit}|null, price_vs_median, installment:{monthly,months,total,overpay_pct}|null, stock_left:int|null, flags[], badges[]}`; `flag`: `{code, layer, severity, text, params}`.

- `promo_verdict`: `none` — aksiya yo'q; `real` — tekshiruvdan o'tdi; `suspicious` — signal (shubhali); `fake` — qoida buzilishi (FACT).
- `badges`: `cheapest`, `best_quality` (eng yuqori reyting), `best_value` (reyting / nisbiy narx).
- `price_vs_median` — narx / shu variantning do'konlardagi medianasi (≥ 1.25 bo'lsa «bozordan qimmat» belgisi mumkin).
- `variant.unit` — `kg`, `L`, `dona` yoki `pack`; birlikni AI (Gemini) aniqlaydi, Python fasovka bo'yicha tekshiradi (`ml/units.py`, kesh `backend/data/llm/units.json`). `GET /consumer/unit-stats` — `{source, note, bases, units:{kg,L,dona,pack}, by_category, examples:{unit:[I18n]}, ai:{classified,rejected,missing}}`.
- `GET /consumer/compare?ids=p1,p2,p3` — 2–3 variant yonma-yon: `{note, items:[{product_id, family, pack, unit, offers_count, min_price, median_price, max_price, spread_pct, cheapest_store, unit_price, verdicts:{real,fake,suspicious}, flags}], same_category, comparable_units, winners:{price, unit_price, quality, spread}}`. Turli toifada `winners.price` yo'q, birliklar farq qilsa `winners.unit_price` yo'q, ichma-ich bo'lsa g'olib `null`.
- `unit_price` — faqat oziq-ovqat: kg / L, non va tuxum (Non, Baton, Lavash, Tuxum) uchun esa `dona` (donasiga narx); qolganlarda `null`. `installment` — faqat muddatli to'lov bor takliflarda; `stock_left` — do'kon ko'rsatgan qoldiq.
- `flags[].text` — o'zbekcha zaxira matn; ilova `code` + `params` (`increase_pct`, `old_price`, `new_price`, `lead_hours`, `deviation_pct`, `median`, `pre_discount_min`, `pct_min`, `pct_max`, `n`, `store`) bo'yicha matnni foydalanuvchi tilida yasaydi.
- `offer_id` = `"<variant>|<do'kon>"`. `product.image`/`family.image` — rasm yo'li (`/consumer/img/<slug>.jpg`, fayl bo'lmasa `placeholder.svg`).
- Demo tovar `p0027` (oila `shokolad`): haqiqiy aksiya, soxta aksiya va yuqori narx bitta tovarda.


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

`badge` предложения: `FAKE_DISCOUNT`, `HONEST_DISCOUNT`, `NO_NOTICE_INCREASE`, `NOTICE_TOO_LATE`, `SYNC_INCREASE`, `PRICE_GOUGING`, `PRICE_ANOMALY`, `INSTALLMENT_MARKUP`, `FAKE_SCARCITY`, `OK`.
`status` уведомления: `PENDING`, `APPROVED`, `SUSPICIOUS`, `REJECTED`.
Виды нарушений: `FAKE_DISCOUNT` (FACT, слой A, тот же `ml.analyze`), `NO_NOTICE_INCREASE`, `NOTICE_TOO_LATE`, `NO_NOTICE_COMMISSION` (FACT по предложенному правилу), `SYNC_INCREASE`, `PRICE_GOUGING`, `PRICE_ANOMALY` (SIGNAL). Также SIGNAL: `INSTALLMENT_MARKUP` (слой E) и `FAKE_SCARCITY` (слой F).
Рекомендация (`recommendation.action`: `approve` / `review` / `reject`) формируется правилами в `ml/notices.py`; это подсказка инспектору, не решение.

### Правовые основания нарушений (добавочное поле `legal`)

`GET /demo/violations` и `GET /demo/cartels` сохраняют существующие поля и добавляют
`legal: LegalBasis[]` каждому нарушению. Отдельного JSON `/demo/violations/{id}` нет;
PDF по существующему маршруту использует тот же реестр `backend/data/legal/legal_basis.json`.

```ts
type LegalBasis = {
  act: string; act_no: string | null; date: string | null;
  lex_url: string; // только https://lex.uz/; для предложения — справочный документ, не основание
  article: string | null;
  quote_uz: string | null; // дословный оригинал; не транслитерировать и не переводить как цитату
  definition_uz: string;
  status: 'fact_basis' | 'signal_basis' | 'proposal';
  act_i18n?: { uz: string; ru: string; en: string };
  definition_i18n?: { uz: string; ru: string; en: string };
  source_location?: string; // точное место в документе, включая часть/пункт
  source_version?: string; // дата проверенной редакции или дата проверки
};
```

- Все девять известных типов имеют непустой `legal`. `fact_basis` означает наличие
  проверяемой нормы для сопоставления фактов, а не установленную виновность.
- `signal_basis` — только основание для проверки: сигнал не доказывает нарушение,
  решение принимает инспектор. Порог детектора не считается законным пределом цены.
- `NO_NOTICE_INCREASE`, `NOTICE_TOO_LATE`, `NO_NOTICE_COMMISSION` — только `proposal`:
  `article`, `quote_uz`, `act_no`, `date` равны `null`; ссылка справочная. 48 часов и
  уведомление о комиссии — предложения проекта, не действующая норма.
- Если подходящая норма не подтверждена, возвращается `proposal` с объяснением,
  без выдуманного номера статьи и без приписывания проектного текста закону.
- Для `FAKE_DISCOUNT` проверен пункт 187²² (1-е приложение к ПКМ №75 от
  13.02.2003): 30-дневный минимум с исключением сельскохозяйственной продукции.
  Исключение явно указано в цитате и определении; применимость проверяет инспектор.
- Источник 221-I от 26.04.1996 используется в заданной редакции 23.01.2025.
  Статические ссылки/цитаты проверены вручную; сеть и LLM при запросе не используются.
- UI и PDF показывают «Yuridik maslahat emas, namoyish». Поле `severity` и логика
  детекторов не меняются; правовая квалификация и применимость исключений требуют
  проверки инспектором. Клиенты, ещё не получившие `legal`, продолжают работать.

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
- `INSTALLMENT_MARKUP` (слой E) — только SIGNAL: платёж × месяцы больше цены более чем на 1%. Наценка законна, если указана явно, поэтому это подсказка инспектору проверить раскрытие. В `evidence`: `price`, `monthly`, `months`, `total`, `overpay`, `overpay_pct`.
- `FAKE_SCARCITY` (слой F) — только SIGNAL: «осталось N» не менялось ≥ 24 ч (не менее 10 замеров, шаг 4 ч за 72 ч), и остаток ≤ 10. Неизменный большой остаток — обычный склад, не сигнал. В `evidence`: `stock`, `carts`, `hours`, `points`.
- `INSTALLMENT_MARKUP` (слой E) — только SIGNAL: платёж × месяцы больше цены более чем на 1%. Наценка законна, если указана явно, поэтому это подсказка инспектору проверить раскрытие. В `evidence`: `price`, `monthly`, `months`, `total`, `overpay`, `overpay_pct`.
- `FAKE_SCARCITY` (слой F) — только SIGNAL: «осталось N» не менялось ≥ 24 ч (не менее 10 замеров, шаг 4 ч за 72 ч), и остаток ≤ 10. Неизменный большой остаток — обычный склад, не сигнал. В `evidence`: `stock`, `carts`, `hours`, `points`.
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

### Xaridor uchun dalilli tushuntirishlar

`GET /consumer/products/{id}/offers` javobidagi har bir `flags[]` elementida ixtiyoriy
`explain: {uz, ru, en}` bor. Matn shu buzilish dalilining joriy xeshiga tegishli.
Model ishlamasa tekshirilgan shablon ko‘rsatiladi. PDF’dagi «Tizim tushuntirishi (AI)»
bo‘limi faqat haqiqiy, joriy Gemini keshi mavjud bo‘lganda chiqadi. Asosiy manba dalillar jadvali.

`python -m ml.gen_explanations` va `python -m ml.insights` natijalarni har paketdan so‘ng
atomar saqlaydi; qayta ishga tushirilganda joriy kesh saqlanadi. `--retry-templates`
faqat shablon yozuvlarni qayta yaratadi. Har til va har dalil alohida tekshiriladi.
Model `ListModels` orqali tanlanadi: matn uchun barqaror Flash Lite ustuvor,
moslashtirish uchun `embedContent` qobiliyati talab qilinadi. Kalitlar navbat bilan
ishlatiladi, ammo 429 dagi kutish barcha kalitlarga umumiy qo‘llanadi; kalit almashtirish
kvota kutishini bekor qilmaydi. Hech qanday test haqiqiy Gemini API’ga murojaat qilmaydi.

### Bozor tahlili va narx omillari

- `GET /consumer/insights` sintetik kuzatuvlardan hisoblangan `price_index, store_risk, kinds, trend, commissions, narratives, drivers_summary, matching` maydonlarini beradi. Indeks har bir qadoqning do‘kon narxini o‘sha qadoqning bozor medianasiga nisbatan hisoblaydi (mediana = 100). Dinamika doimiy takliflar savatidagi boshlang‘ich narxga nisbatan o‘rtacha foiz o‘zgarishidir. Xavf reytingi signal sonining taklif soniga nisbati bo‘yicha. Sinxron signal har ishtirokchiga bir marta, komissiya signali o‘z platformasiga yoziladi.
- `GET /consumer/products/{id}/drivers?store={id}` aniq qadoq va do‘kon uchun vaqt qatoridagi **eng katta kuzatilgan ketma-ket o‘sish**ni beradi (teng bo‘lsa oxirgisi). Do‘kon berilmasa eng arzon taklif olinadi. Noma’lum qadoq yoki taklif — 404. Javobda `offer_id, status, observed_at, old_price, new_price, change_pct, factors[{code,share_pct,evidence}], unexplained_pct, text, sources` bor. `status=unknown` o‘sish kuzatilmaganini yoki ma’lumot yetishmasligini bildiradi.
- Ulushlar — o‘sishga mos kelgan kuzatuvlarning hisobiy taqsimoti. Komissiya uchun sotuvchining sof tushumi o‘zgarmagan ssenariy olinadi. Sinxron va kategoriya qismlarida avval hisoblangan o‘sish takror hisoblanmaydi. Do‘konga xos qism boshqa taqqoslanuvchi do‘konlardagi eng katta o‘sishdan ortgan qismdir. Qoldiq ochiq beriladi. Qoldiq ko‘rsatkichi, muddatli to‘lov va aksiya oldi belgilariga pul ta’siri tasdiqlanmagani uchun ulush ajratilmaydi.

### Xaridor yordamchisi

`POST /consumer/assistant` uchun kirish `{message, lang, product_id?, store?}`. Xabar 1–500 belgi,
til `uz | ru | en`. Joriy jarayonda har IP uchun harakatlanuvchi bir daqiqalik oynada 10 so‘rov.
Javob `{source:"demo", mode:"gemini"|"simple"|"facts", text, rows[], links[]}`.
`rows[]` elementlari `{product_id?, name, pack?, store?, price?, detail?}`; narx so‘mda. Havolalar
server topgan tovar variantlariga tegishli. Dalil nazoratidan o‘tmagan javobda `mode=facts` va faqat
jadval beriladi. 422 — kiritma yaroqsiz, 429 — tezlik chegarasi. So‘rov yozishmalari saqlanmaydi.

`/consumer/insights.matching` sintetik taklif nomlarini ma’lum katalog oilalariga bog‘lash tajribasidir.
`examples, groups, metrics[{method,status,precision,recall,f1,coverage}]`. Har ikkala usul bir xil
nom va katalogni oladi. Noaniq takliflar mustaqil guruhlar hisoblanadi. Embedding hisoblanmagan
bo‘lsa, uning metrikalari `null`, `status: "unavailable"`.
