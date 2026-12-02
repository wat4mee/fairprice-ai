# Как Uzum отдаёт данные (проверено 2 декабря 2026)

## Главное

- HTML страницы почти пустой (~10 КБ), `application/ld+json` без цен. **Цены рендерятся JavaScript'ом.**
- Прямой `api.uzum.uz/api/v2/product/{id}` → 404.
- Данные идут из **GraphQL `graphql.uzum.uz`** с заголовком `authorization: Bearer <гостевой токен>`, `apollographql-client-name: web-customers`. Токен выдаёт сам сайт, поэтому сбор идёт через **headless-браузер (Playwright)**: мы просто читаем ответы GraphQL, которые получает страница. Свой токен не копируем.

## Поиск / каталог: операция `MakeSearch_ItemsAndFilters`

Переменные: `queryInput: {text, filters, sort: "BY_RELEVANCE_DESC", pagination: {offset, limit: 48}, ...}`.
Первая страница приходит в SSR; следующие — по кнопке «Yana koʻrsatish 48» (это и ловит `collector/browser.py`).

Поля карточки `items[].catalogCard`:

| Поле | Что это |
| --- | --- |
| `discovery.productId`, `discovery.defaultSkuId`, `discovery.id` | ID товара / SKU / группы |
| `discovery.title` | Название |
| `discovery.priceBlock.sellPrice.amount` | **Текущая цена** |
| `discovery.priceBlock.fullPrice.amount` | **Зачёркнутая «старая» цена** (null, если скидки нет) |
| `discovery.priceBlock.sellerPrice.amount`, `finalPrice` | Цена продавца / итоговая |
| `installmentPrice.priceBlock.text` | «467 499 so'mdan» — минимальный платёж в месяц (число месяцев тут не указано) |
| `discovery.feedback.{rating, quantity}` | Рейтинг и число отзывов |
| `promoFutureInfo.{minFuturePrice, minFuturePriceDate}` | Будущая промо-цена (интересно для слоя D) |

## Страница товара (`document.body.innerText`)

Реальный фрагмент:

```
12 399 000
 so'm
18 500 000

3 oy
6 oy
12 oy
24 oy
4 628 960 so'm
× 3 oy
...
98 dona xarid qilish mumkin
95 kishining savatida
```

Заголовок страницы: `... 12399000 so'mga 33% chegirma bilan. Uzum Market` — отсюда показанный % скидки.
Разбор — `collector/parsers.py::parse_product_text`, тест на этом фрагменте — `tests/test_parsers.py`.

## TODO

- Продавец и «Sotuvchi Uzumda … dan beri» на странице товара.
- Платежи рассрочки для 6 / 12 / 24 месяцев (сейчас берём выбранный по умолчанию — 3 мес.).
- Проверить, что URL `.../product/<slug>-<productId>?skuId=<sku>` из `parse_search_response` открывает товар.
- Второй магазин (Texnomart / Asaxiy / Olcha) — посмотреть в DevTools, у кого чище данные.

## Продавец (проверено 2 декабря 2026)

- На карточке товара есть ссылка на магазин: `<a href="/uz/shop/max007">` с текстом `MAXPOWER | 4.8 | 2518 baho | Do'konga o'tish`. Из неё берём slug (id продавца = `uzum:<slug>`), название и рейтинг.
- Дата регистрации — только на странице магазина `/uz/shop/<slug>`: строка `Sotuvchi Uzumda 5-may 2024-yildan beri`, рядом `8 049 buyurtmalar`. Месяцы по-узбекски (yanvar … dekabr), разбор — `parse_shop_text`.
- URL товара из поиска: `/uz/product/<slug>-<productId>?skuId=<sku>`. Uzum сам перенаправляет на канонический slug, поэтому достаточно productId и skuId (проверено на заведомо неверном slug).
- Страницу магазина открываем одной короткой загрузкой после товара, с паузой; если она не открылась — проверка товара не падает, `seller` остаётся без даты.
