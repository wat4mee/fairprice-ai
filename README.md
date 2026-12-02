# FairPrice AI

**Модуль FAIR TECH для маркетплейсов: автоматически находит фейковые скидки, скрытые наценки рассрочки и фейковый дефицит и превращает каждый случай в доказательство для инспектора Комитета по конкуренции.**

Хакатон «AI Competition & Consumer Protection Challenge 2026», трек AI-12 «Выявление фейковых скидок». Команда **JSON**.

## Проблема

С 1 июня 2026 года цена до скидки должна быть самой низкой ценой за последние 30 дней (Правила розничной торговли, ПКМ № 75). На 11.11 на Uzum было больше 500 тысяч товаров со скидкой — вручную это не проверить.

## Что делает система

1. Собирает цены с Uzum (и второго магазина) каждые 1–2 часа, хранит сырые данные и их SHA-256.
2. Проверяет каждую карточку: 6 слоёв (A–F) → статус **FACT / SIGNAL / INSUFFICIENT_DATA / NORMAL** + причины + покрытие («наблюдали N дней / 30»).
3. Отдаёт результат инспектору (панель + PDF-протокол) и покупателю (Telegram-бот).

| Слой | Что ловит |
| --- | --- |
| A | Арифметика скидки и цена до скидки против минимума до её начала |
| B | Старая цена выше рынка (тот же товар у других продавцов) |
| C | Продавец: весь каталог «на скидке», одинаковая наценка |
| D | Скачки цены перед скидкой (ruptures) |
| E | Скрытая наценка рассрочки: платёж × месяцы > цены |
| F | Фейковый дефицит: «N dona qoldi» / «N kishining savatida» не меняются сутками |

## Архитектура

```
Uzum (GraphQL через Playwright) ─┐
2-й магазин ─────────────────────┼─> collector ─> PostgreSQL ─> ml/analyze ─> FastAPI ─┬─> панель инспектора (React)
Госданные (правила, ИПЦ) ────────┘                                                     ├─> PDF-протокол
                                                                                         └─> Telegram-бот
```

## Запуск

```bash
cp .env.example .env            # заполнить BOT_TOKEN и т. д.
docker compose up -d --build    # db + api + collector
docker compose --profile bot up -d   # + бот
open http://localhost:8000/docs
```

Без Docker, только API на моках (для фронтенда):

```bash
pip install -r requirements.txt
MOCK_MODE=1 uvicorn backend.app.main:app --reload
```

Тесты: `pytest -q`. Проверка сборщика вручную: `python -m collector.browser "iphone 15"` или `python -m collector.browser <ссылка на товар>` (нужен `playwright install chromium`).

## Структура

| Папка | Владелец | Что внутри |
| --- | --- | --- |
| `collector/` | Muhammadshahzod | Playwright-сбор Uzum, разбор, запись в БД |
| `backend/` | Muhammadshahzod | FastAPI, моки |
| `bot/` | Muhammadshahzod | Telegram-бот |
| `ml/` | Umarxo'ja | Механизм детекции (слои A–F) |
| `frontend/` | Asomiddin | Панель инспектора |
| `db/` | все | Схема PostgreSQL |
| `docs/` | все | Контракт API, заметки о данных Uzum, советы менторов, промпты команды |

## Команда

Nosirjonov Muhammadshahzod — backend, капитан · Abdujabbarov Umarxo'ja — ML / Data Science · Asomiddin Sattorjonov — frontend · Tursunov Temurbek — дизайн и питч.


## Установка на Mac

Рекомендуем **Python 3.12** (`brew install python@3.12`): на 3.14/3.15 часть библиотек ещё без готовых сборок.

```bash
python3.12 -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
playwright install chromium
pytest -q
```
