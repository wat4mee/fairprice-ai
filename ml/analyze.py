"""FairPrice AI — механизм детекции.

Чистые функции без БД: на вход данные о товаре, на выход вердикт по контракту API.
Слои:
  A — факты по правилу 30 дней (арифметика)            -> FACT
  B — сравнение с рынком (тот же товар у других)        -> SIGNAL
  C — поведение продавца                                -> SIGNAL
  D — скачки цены во времени (TODO Umarxo'ja: ruptures) -> FACT/SIGNAL
  E — скрытая наценка рассрочки (арифметика)            -> FACT
  F — фейковый дефицит (счётчики не меняются)           -> SIGNAL
"""
from __future__ import annotations

from dataclasses import dataclass, field
from datetime import datetime
from statistics import median
from typing import Any

DAYS_REQUIRED = 30
PCT_TOLERANCE = 2.0          # п.п. расхождения показанного % и расчётного
MARKET_MAX_MARGIN = 1.05     # старая цена выше максимума рынка более чем на 5%
MARKET_MEDIAN_RATIO = 1.30   # старая цена выше медианы рынка более чем в 1,3 раза
INSTALLMENT_TOLERANCE = 0.01 # 1% на округления
SELLER_DISCOUNT_SHARE = 0.80
SELLER_MIN_PRODUCTS = 10
FROZEN_MIN_SNAPSHOTS = 10
FROZEN_MIN_HOURS = 24


def fmt(n: float | int | None) -> str:
    """12399000 -> '12 399 000'."""
    if n is None:
        return "—"
    return f"{int(round(n)):,}".replace(",", " ")


@dataclass
class Reason:
    layer: str
    code: str
    severity: str  # FACT | SIGNAL
    text: str
    evidence: dict[str, Any] = field(default_factory=dict)

    def as_dict(self) -> dict[str, Any]:
        return {"layer": self.layer, "code": self.code, "severity": self.severity,
                "text": self.text, "evidence": self.evidence}


def _ts(s: dict) -> datetime:
    t = s["ts"]
    return t if isinstance(t, datetime) else datetime.fromisoformat(str(t))


def coverage_days(snapshots: list[dict]) -> float:
    if len(snapshots) < 2:
        return 0.0
    span = _ts(snapshots[-1]) - _ts(snapshots[0])
    return round(span.total_seconds() / 86400, 1)


# ---------------------------------------------------------------- слой A
def layer_a(snapshots: list[dict], shown_discount_pct: float | None) -> list[Reason]:
    reasons: list[Reason] = []
    last = snapshots[-1]
    price, old = last["price"], last.get("old_price")

    if old:
        calc_pct = (old - price) / old * 100
        if price >= old:
            reasons.append(Reason("A", "NO_REAL_DISCOUNT", "FACT",
                f"Joriy narx ({fmt(price)} so'm) chizilgan narxdan ({fmt(old)} so'm) past emas — haqiqiy chegirma yo'q.",
                {"price": price, "old_price": old}))
        if shown_discount_pct is not None and abs(shown_discount_pct - calc_pct) > PCT_TOLERANCE:
            reasons.append(Reason("A", "PCT_MISMATCH", "FACT",
                f"Ko'rsatilgan chegirma {shown_discount_pct:.0f}%, hisob bo'yicha esa {calc_pct:.1f}%.",
                {"shown_pct": shown_discount_pct, "calculated_pct": round(calc_pct, 1)}))

    # Начало скидки внутри окна наблюдения: был снимок без скидки, потом скидка появилась.
    start = None
    for i in range(1, len(snapshots)):
        prev_old = snapshots[i - 1].get("old_price")
        prev_no_discount = not prev_old or prev_old <= snapshots[i - 1]["price"]
        cur_old = snapshots[i].get("old_price")
        if prev_no_discount and cur_old and cur_old > snapshots[i]["price"]:
            start = i
    if start is not None:
        # Правило: «цена до скидки» = минимум за 30 дней ДО скидки; более старые цены не считаем.
        t0 = _ts(snapshots[start])
        window = [s["price"] for s in snapshots[:start]
                  if (t0 - _ts(s)).total_seconds() <= DAYS_REQUIRED * 86400]
        pre_min = min(window) if window else None
        claimed = snapshots[start]["old_price"]
        if pre_min is not None and claimed > pre_min:
            reasons.append(Reason("A", "OLD_ABOVE_PRE_DISCOUNT_MIN", "FACT",
                f"Chegirmadan oldin tovar {fmt(pre_min)} so'mga sotilgan, lekin chizilgan narx {fmt(claimed)} so'm.",
                {"pre_discount_min": pre_min, "claimed_old_price": claimed,
                 "discount_started_at": str(_ts(snapshots[start]))}))
    return reasons


# ---------------------------------------------------------------- слой B
def layer_b(snapshots: list[dict], market_prices: list[int]) -> list[Reason]:
    old = snapshots[-1].get("old_price")
    if not old or not market_prices:
        return []
    mx, md = max(market_prices), median(market_prices)
    reasons: list[Reason] = []
    if old > mx * MARKET_MAX_MARGIN:
        reasons.append(Reason("B", "OLD_ABOVE_MARKET_MAX", "SIGNAL",
            f"Chizilgan narx {fmt(old)} so'm, bozordagi eng yuqori narx esa {fmt(mx)} so'm (+{(old / mx - 1) * 100:.0f}%).",
            {"old_price": old, "market_max": mx, "market_median": md, "matches": len(market_prices)}))
    elif old > md * MARKET_MEDIAN_RATIO:
        reasons.append(Reason("B", "OLD_ABOVE_MARKET_MEDIAN", "SIGNAL",
            f"Chizilgan narx bozor medianasidan {old / md:.2f} baravar yuqori ({fmt(old)} va {fmt(md)} so'm).",
            {"old_price": old, "market_median": md, "matches": len(market_prices)}))
    return reasons


# ---------------------------------------------------------------- слой C
def layer_c(seller_stats: dict | None) -> list[Reason]:
    """seller_stats: {"products": int, "discounted_share": float, "same_ratio_share": float}.
    TODO Umarxo'ja: заменить пороги на Isolation Forest по признакам всех продавцов."""
    if not seller_stats or seller_stats.get("products", 0) < SELLER_MIN_PRODUCTS:
        return []
    reasons: list[Reason] = []
    share = seller_stats.get("discounted_share", 0)
    if share >= SELLER_DISCOUNT_SHARE:
        reasons.append(Reason("C", "SELLER_ALWAYS_DISCOUNT", "SIGNAL",
            f"Sotuvchi katalogining {share * 100:.0f}% doim chegirmada.", dict(seller_stats)))
    same = seller_stats.get("same_ratio_share", 0)
    if same >= 0.5:
        reasons.append(Reason("C", "SELLER_SAME_MARKUP", "SIGNAL",
            f"Sotuvchi tovarlarining {same * 100:.0f}% ida eski narx joriy narxga bir xil koeffitsient bilan qo'yilgan.",
            dict(seller_stats)))
    return reasons


# ---------------------------------------------------------------- слой E
def layer_e(snapshots: list[dict]) -> list[Reason]:
    last = snapshots[-1]
    monthly, months, price = last.get("installment_monthly"), last.get("installment_months"), last["price"]
    if not monthly or not months:
        return []
    total = monthly * months
    if total > price * (1 + INSTALLMENT_TOLERANCE):
        over = total - price
        return [Reason("E", "INSTALLMENT_MARKUP", "FACT",
            f"Muddatli to'lov: {fmt(monthly)} × {months} oy = {fmt(total)} so'm — narxdan {fmt(over)} so'm "
            f"({over / price * 100:.1f}%) qimmat. Ustama aniq ko'rsatilganini tekshiring.",
            {"monthly": monthly, "months": months, "total": total, "price": price,
             "overpay": over, "overpay_pct": round(over / price * 100, 1)})]
    return []


# ---------------------------------------------------------------- слой F
def _frozen(snapshots: list[dict], key: str) -> tuple[int, int, int] | None:
    """(значение, часов, число снимков), если счётчик не менялся. Часы — только по снимкам, где он есть."""
    rows = [(s[key], _ts(s)) for s in snapshots if s.get(key) is not None]
    if len(rows) < FROZEN_MIN_SNAPSHOTS:
        return None
    hours = (rows[-1][1] - rows[0][1]).total_seconds() / 3600
    if hours >= FROZEN_MIN_HOURS and len({v for v, _ in rows}) == 1:
        return rows[0][0], round(hours), len(rows)
    return None


def layer_f(snapshots: list[dict]) -> list[Reason]:
    reasons: list[Reason] = []
    stock = _frozen(snapshots, "stock_left")
    if stock is not None:
        value, hours, n = stock
        reasons.append(Reason("F", "STOCK_FROZEN", "SIGNAL",
            f"\"{value} dona xarid qilish mumkin\" yozuvi {hours} soat davomida o'zgarmagan.",
            {"value": value, "hours": hours, "snapshots": n}))
    carts = _frozen(snapshots, "in_carts")
    if carts is not None:
        value, hours, n = carts
        reasons.append(Reason("F", "CARTS_FROZEN", "SIGNAL",
            f"\"{value} kishining savatida\" yozuvi {hours} soat davomida o'zgarmagan.",
            {"value": value, "hours": hours, "snapshots": n}))
    return reasons


# ---------------------------------------------------------------- итог
def analyze(snapshots: list[dict], *, shown_discount_pct: float | None = None,
            market_prices: list[int] | None = None, seller_stats: dict | None = None) -> dict:
    """snapshots — по возрастанию времени, хотя бы один.
    Возвращает часть ответа /check: status, coverage, reasons, market, prices."""
    if not snapshots:
        raise ValueError("нужен хотя бы один снимок")
    snapshots = sorted(snapshots, key=_ts)
    market_prices = market_prices or []

    reasons = (layer_a(snapshots, shown_discount_pct) + layer_b(snapshots, market_prices)
               + layer_c(seller_stats) + layer_e(snapshots) + layer_f(snapshots))

    last = snapshots[-1]
    has_discount = bool(last.get("old_price")) and last["old_price"] > last["price"]
    cov = coverage_days(snapshots)
    if any(r.severity == "FACT" for r in reasons):
        status = "FACT"
    elif reasons:
        status = "SIGNAL"
    elif has_discount and not market_prices and cov < 1:
        status = "INSUFFICIENT_DATA"
    else:
        status = "NORMAL"

    old = last.get("old_price")
    return {
        "status": status,
        "coverage": {"days_observed": cov, "days_required": DAYS_REQUIRED, "snapshots": len(snapshots)},
        "reasons": [r.as_dict() for r in sorted(reasons, key=lambda r: r.severity != "FACT")],
        "market": {
            "min": min(market_prices) if market_prices else None,
            "median": median(market_prices) if market_prices else None,
            "max": max(market_prices) if market_prices else None,
            "matches": len(market_prices),
        },
        "prices": {
            "current": last["price"],
            "old": old,
            "card": last.get("card_price"),
            "shown_discount_pct": shown_discount_pct if shown_discount_pct is not None
            else (round((old - last["price"]) / old * 100) if old else None),
        },
    }
