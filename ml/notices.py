"""Правило «48 часов»: уведомления о повышении цены/комиссии, синхронные скачки, выбросы.

Чистые функции без БД и сети. Правило 48 часов — ПРЕДЛОЖЕНИЕ для Комитета, не действующая норма.
Принцип fail-closed: нет данных для вывода — не обвиняем.
"""
from __future__ import annotations

from datetime import datetime, timedelta, timezone
from statistics import median
from typing import Any

NOTICE_MIN_HOURS = 48        # за сколько часов магазин обязан предупредить
INCREASE_MIN_PCT = 5.0       # с какого роста цены считаем «повышением»
NOTICE_PRICE_TOLERANCE = 0.03  # заявленная новая цена совпадает с фактической в пределах 3%
SYNC_WINDOW_HOURS = 24
SYNC_MIN_STORES = 3
COMMISSION_JUMP_PP = 3.0     # скачок комиссии в п.п., требующий проверки
COMMISSION_TOLERANCE_PP = 0.5
OUTLIER_MIN_DEV_PCT = 50.0
OUTLIER_MAD_K = 5.0


def _utc(value: datetime | str) -> datetime:
    dt = value if isinstance(value, datetime) else datetime.fromisoformat(str(value).replace("Z", "+00:00"))
    return dt.replace(tzinfo=timezone.utc) if dt.tzinfo is None else dt.astimezone(timezone.utc)


def detect_increases(series: list[dict], min_pct: float = INCREASE_MIN_PCT) -> list[dict]:
    """series: [{ts, price}] по возрастанию времени. Возвращает повышения цены между соседними снимками."""
    out = []
    for a, b in zip(series, series[1:]):
        if a["price"] and a["price"] > 0:
            pct = (b["price"] - a["price"]) / a["price"] * 100
            if pct >= min_pct:
                out.append({"at": _utc(b["ts"]), "old": a["price"], "new": b["price"], "pct": round(pct, 1)})
    return out


def check_notice(increase: dict, notices: list[dict], min_hours: int = NOTICE_MIN_HOURS) -> dict:
    """Было ли предупреждение о повышении: NO_NOTICE / TOO_LATE / OK.

    notices: [{submitted_at, new_price}] того же товара и магазина.
    """
    at = _utc(increase["at"])
    cands = [n for n in notices
             if _utc(n["submitted_at"]) <= at
             and abs(n["new_price"] - increase["new"]) <= increase["new"] * NOTICE_PRICE_TOLERANCE]
    if not cands:
        return {"result": "NO_NOTICE"}
    best = min(cands, key=lambda n: _utc(n["submitted_at"]))
    lead = (at - _utc(best["submitted_at"])).total_seconds() / 3600
    return {"result": "OK" if lead >= min_hours else "TOO_LATE", "lead_hours": round(lead, 1), "notice": best}


def detect_sync_increases(increases: list[dict], window_hours: int = SYNC_WINDOW_HOURS,
                          min_stores: int = SYNC_MIN_STORES) -> list[dict]:
    """increases: [{store, at, pct}] одного товара у разных магазинов. Возвращает группы синхронных повышений."""
    items = sorted(increases, key=lambda x: _utc(x["at"]))
    groups, seen = [], set()
    for i, first in enumerate(items):
        end = _utc(first["at"]) + timedelta(hours=window_hours)
        grp = [x for x in items[i:] if _utc(x["at"]) <= end]
        stores = {x["store"] for x in grp}
        key = frozenset(stores)
        if len(stores) >= min_stores and key not in seen:
            seen.add(key)
            groups.append({"stores": sorted(stores), "from": _utc(grp[0]["at"]), "to": _utc(grp[-1]["at"]),
                           "pct_min": min(x["pct"] for x in grp), "pct_max": max(x["pct"] for x in grp)})
    return groups


def check_commission(change: dict, notices: list[dict], min_hours: int = NOTICE_MIN_HOURS) -> dict:
    """change: {at, old, new}; notices: [{submitted_at, new_rate}] — та же логика, что и для цены."""
    at = _utc(change["at"])
    cands = [n for n in notices
             if _utc(n["submitted_at"]) <= at and abs(n["new_rate"] - change["new"]) <= COMMISSION_TOLERANCE_PP]
    if not cands:
        return {"result": "NO_NOTICE"}
    best = min(cands, key=lambda n: _utc(n["submitted_at"]))
    lead = (at - _utc(best["submitted_at"])).total_seconds() / 3600
    return {"result": "OK" if lead >= min_hours else "TOO_LATE", "lead_hours": round(lead, 1), "notice": best}


def commission_jump(old: float, new: float) -> bool:
    return new - old >= COMMISSION_JUMP_PP


def detect_outliers(prices: dict[str, int]) -> list[dict]:
    """Выбросы цены среди магазинов по медиане и MAD. Нужно ≥4 предложений."""
    if len(prices) < 4:
        return []
    vals = list(prices.values())
    med = median(vals)
    mad = median(abs(v - med) for v in vals) or med * 0.01
    out = []
    for store, p in prices.items():
        dev = abs(p - med) / med * 100
        z = abs(p - med) / (1.4826 * mad)
        if dev >= OUTLIER_MIN_DEV_PCT and z >= OUTLIER_MAD_K:
            out.append({"store": store, "price": p, "median": med, "deviation_pct": round(dev, 1)})
    return out


def recommend(kind: str, detail: dict | None = None) -> dict[str, str]:
    """Рекомендация инспектору по правилам (не решение): approve / review / reject."""
    d = detail or {}
    if kind == "OK":
        return {"action": "approve", "text": f"Xabarnoma {d.get('lead_hours', 48):.0f} soat oldin berilgan, qoidaga mos. Tasdiqlash tavsiya etiladi."}
    if kind == "NO_NOTICE":
        return {"action": "reject", "text": "Narx oshirilgan, lekin oldindan xabarnoma berilmagan. Buzilish sifatida rasmiylashtirish tavsiya etiladi."}
    if kind == "TOO_LATE":
        return {"action": "review", "text": f"Xabarnoma {d.get('lead_hours', 0):.0f} soat oldin berilgan, 48 soatdan kam. Inspektor ko'rib chiqishi kerak."}
    if kind == "SYNC":
        return {"action": "review", "text": "Bir necha do'kon narxni bir vaqtda oshirgan. Bu kelishuv belgisi bo'lishi mumkin, ayblov emas: tekshirish kerak."}
    if kind == "OUTLIER":
        return {"action": "review", "text": "Narx boshqa do'konlar medianidan keskin farq qiladi. Sabab so'rash tavsiya etiladi."}
    if kind == "FAKE_DISCOUNT":
        return {"action": "reject", "text": "Chizilgan narx oxirgi 30 kundagi eng past narxdan baland. Bayonnoma tuzish tavsiya etiladi."}
    if kind == "PENDING":
        return {"action": "review", "text": "Xabarnoma qabul qilindi, 48 soatlik muddat tugamagan. Sababni tekshirish kerak."}
    if kind == "COMMISSION_JUMP":
        return {"action": "review", "text": "Komissiya bir martada keskin oshmoqda. Narxga ta'siri mumkin: sababini so'rash tavsiya etiladi."}
    return {"action": "review", "text": "Qo'shimcha tekshiruv kerak."}
