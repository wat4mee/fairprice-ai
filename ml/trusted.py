"""Доверенные поля снимка: считаются сборщиком в момент наблюдения, не из тела запроса и не задним числом.

Чистые функции, без БД и сети. Принцип fail-closed: нет надёжного наблюдения — поле None,
и слой A остаётся в INSUFFICIENT_DATA, а не обвиняет продавца.
"""
from __future__ import annotations

from datetime import datetime, timedelta, timezone
from typing import Any

from .analyze import DAYS_REQUIRED, MAX_HISTORY_GAP_HOURS, _comparability_key, _parse_ts

# Условия предложения: обычная цена продажи (sellPrice), без рассрочки и карты.
TERMS_CASH: dict[str, str] = {"price_kind": "sellPrice"}

EMPTY: dict[str, Any] = {"discount_started_at": None, "discount_start_confirmed": None,
                         "history_complete_confirmed": None}


def _utc(value: datetime | str) -> datetime:
    dt = _parse_ts(value)
    return dt.replace(tzinfo=timezone.utc) if dt.tzinfo is None else dt.astimezone(timezone.utc)


def _discounted(price: Any, old: Any) -> bool:
    return price is not None and old is not None and old > price


def _history_complete(comparable: list[dict], start: datetime) -> bool:
    """Подтверждённая непрерывность: есть снимок не позже start−30д, и между снимками окна нет дыр > MAX_HISTORY_GAP_HOURS."""
    window_start = start - timedelta(days=DAYS_REQUIRED)
    ts = sorted(_utc(s["ts"]) for s in comparable if _utc(s["ts"]) < start)
    if not ts or ts[0] > window_start:
        return False
    anchor = max(t for t in ts if t <= window_start)
    points = [anchor, *[t for t in ts if t > window_start], start]
    return max(points[i] - points[i - 1] for i in range(1, len(points))) <= timedelta(hours=MAX_HISTORY_GAP_HOURS)


def derive_trusted_fields(history: list[dict], now: datetime, price: int | None, old_price: int | None,
                          seller_id: str | None, sku_id: str | None,
                          terms: dict | None = None) -> dict[str, Any]:
    """Поля подтверждения для НОВОГО снимка по уже сохранённым снимкам того же товара.

    Начало скидки подтверждается только наблюдённым переходом: предыдущий сопоставимый снимок
    (тот же продавец, sku и условия) был без скидки, а этот — со скидкой. Время начала — время этого
    снимка (первого со скидкой). Старые снимки без seller_id/sku_id/terms не сопоставимы и не достраиваются.
    """
    terms = TERMS_CASH if terms is None else terms
    if not _discounted(price, old_price):
        return dict(EMPTY)
    key = _comparability_key({"seller_id": seller_id, "sku_id": sku_id, "terms": terms})
    if key is None:
        return dict(EMPTY)
    now = _utc(now)
    comparable = [s for s in history if _comparability_key(s) == key and _utc(s["ts"]) < now]
    if not comparable:
        return dict(EMPTY)
    prev = max(comparable, key=lambda s: _utc(s["ts"]))
    if not _discounted(prev.get("price"), prev.get("old_price")):
        start = now  # наблюдённый переход «без скидки → со скидкой»
    elif prev.get("discount_start_confirmed") is True and prev.get("discount_started_at") is not None:
        start = _utc(prev["discount_started_at"])  # скидка уже идёт, начало подтверждено ранее
    else:
        return dict(EMPTY)
    complete = _history_complete(comparable, start)
    return {"discount_started_at": start, "discount_start_confirmed": True,
            "history_complete_confirmed": True if complete else None}


def trusted_confirmation(snaps: list[dict]) -> tuple[Any, bool | None, bool | None]:
    """Читает флаги из последнего сохранённого снимка (запись сборщика). Общая точка для /check и пакетной проверки."""
    if not snaps:
        return (None, None, None)
    last = snaps[-1]
    if last.get("discount_start_confirmed") is not True:
        return (None, None, None)
    return (last.get("discount_started_at"), True,
            True if last.get("history_complete_confirmed") is True else None)
