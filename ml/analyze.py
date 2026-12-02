"""FairPrice AI — механизм детекции.

Чистые функции без БД: на вход данные о товаре, на выход вердикт по контракту API.
Слои:
  A — факты по правилу 30 дней: арифметика и история строго до начала скидки -> FACT
  B — сравнение с рынком (тот же товар у других)                           -> SIGNAL
  C — поведение продавца                                                   -> SIGNAL
  D — скачки цены во времени (TODO Umarxo'ja: ruptures)                    -> FACT/SIGNAL
  E — сумма известных платежей рассрочки и разница с обычной ценой (не полная стоимость при неполных условиях) -> INFO
  F — фейковый дефицит (счётчики не меняются)                              -> SIGNAL
"""
from __future__ import annotations

from dataclasses import dataclass, field
from datetime import datetime, timedelta, timezone
from statistics import median
from typing import Any

DAYS_REQUIRED = 30
MAX_HISTORY_GAP_HOURS = 24   # допустимый разрыв между снимками для подтверждения непрерывности окна
PCT_TOLERANCE = 2.0          # п.п. расхождения показанного % и расчётного
MARKET_MAX_MARGIN = 1.05     # старая цена выше максимума рынка более чем на 5%
MARKET_MEDIAN_RATIO = 1.30   # старая цена выше медианы рынка более чем в 1,3 раза
INSTALLMENT_TOLERANCE = 0.01 # 1% на округления
INSTALLMENT_REQUIRED_TERMS = ("down_payment", "fees", "contract_terms", "zero_pct_claimed")
SEVERITY_ORDER = {"FACT": 0, "SIGNAL": 1, "INFO": 2}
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
    severity: str  # FACT | SIGNAL | INFO
    text: str
    evidence: dict[str, Any] = field(default_factory=dict)

    def as_dict(self) -> dict[str, Any]:
        return {"layer": self.layer, "code": self.code, "severity": self.severity,
                "text": self.text, "evidence": self.evidence}


def _parse_ts(value: datetime | str) -> datetime:
    if isinstance(value, datetime):
        return value
    text = str(value).strip()
    if text.endswith("Z"):
        text = text[:-1] + "+00:00"
    return datetime.fromisoformat(text)


def _ts(s: dict) -> datetime:
    return _parse_ts(s["ts"])


def _has_tz(dts: list[datetime]) -> bool:
    return any(dt.tzinfo is not None and dt.utcoffset() is not None for dt in dts)


def _to_comparable_ts(dt: datetime, use_utc: bool) -> datetime:
    if not use_utc:
        return dt
    if dt.tzinfo is None or dt.utcoffset() is None:
        return dt.replace(tzinfo=timezone.utc)
    return dt.astimezone(timezone.utc)


def _sort_snapshots(snapshots: list[dict]) -> list[dict]:
    use_utc = _has_tz([_ts(s) for s in snapshots])
    return sorted(snapshots, key=lambda s: _to_comparable_ts(_ts(s), use_utc))


def _span_seconds(first: datetime, last: datetime) -> float:
    use_utc = _has_tz([first, last])
    return (_to_comparable_ts(last, use_utc) - _to_comparable_ts(first, use_utc)).total_seconds()


def _norm_id(value: Any) -> str | None:
    if value is None or isinstance(value, bool):
        return None
    text = str(value).strip()
    return text or None


def _norm_terms(value: Any) -> Any:
    if value is None:
        return None
    if isinstance(value, str):
        text = value.strip()
        return text or None
    if isinstance(value, dict):
        if not value:
            return None
        normalized: dict[str, Any] = {}
        for k in sorted(value.keys(), key=lambda key: str(key)):
            key_str = str(k).strip()
            if not key_str:
                return None
            val = value[k]
            if isinstance(val, str):
                val = val.strip()
                if not val:
                    return None
            elif val is None:
                return None
            normalized[key_str] = val
        return normalized
    return None


def _comparability_key(snapshot: dict) -> tuple[str, str, Any] | None:
    seller_id = _norm_id(snapshot.get("seller_id"))
    sku_id = _norm_id(snapshot.get("sku_id"))
    raw_terms = snapshot.get("terms") if "terms" in snapshot else snapshot.get("conditions")
    terms = _norm_terms(raw_terms)
    if seller_id is None or sku_id is None or terms is None:
        return None
    return (seller_id, sku_id, terms)


def _snapshot_id(snapshot: dict) -> str | None:
    raw = snapshot.get("snapshot_id") if snapshot.get("snapshot_id") is not None else snapshot.get("id")
    return _norm_id(raw)


def _snapshot_ref(snapshot: dict) -> str | None:
    for key in ("snapshot_ref", "url", "sha256"):
        val = _norm_id(snapshot.get(key))
        if val is not None:
            return val
    return None


def coverage_days(snapshots: list[dict]) -> float:
    if len(snapshots) < 2:
        return 0.0
    ordered = _sort_snapshots(snapshots)
    span_sec = _span_seconds(_ts(ordered[0]), _ts(ordered[-1]))
    return round(span_sec / 86400, 1)


# ---------------------------------------------------------------- слой A
def check_discount_arithmetic(snapshot: dict, shown_discount_pct: float | None) -> list[Reason]:
    """Проверка арифметики текущего снимка (не зависит от 30-дневной истории)."""
    reasons: list[Reason] = []
    price, old = snapshot.get("price"), snapshot.get("old_price")

    if old is not None and old > 0 and price is not None:
        calc_pct = (old - price) / old * 100
        if price >= old:
            reasons.append(Reason("A", "NO_REAL_DISCOUNT", "FACT",
                f"Joriy narx ({fmt(price)} so'm) chizilgan narxdan ({fmt(old)} so'm) past emas — haqiqiy chegirma yo'q.",
                {"price": price, "old_price": old}))
        if shown_discount_pct is not None and abs(shown_discount_pct - calc_pct) > PCT_TOLERANCE:
            reasons.append(Reason("A", "PCT_MISMATCH", "FACT",
                f"Ko'rsatilgan chegirma {shown_discount_pct:.0f}%, hisob bo'yicha esa {calc_pct:.1f}%.",
                {"shown_pct": shown_discount_pct, "calculated_pct": round(calc_pct, 1)}))
    return reasons


def _evaluate_historical_30d(snapshots: list[dict],
                             discount_started_at: datetime | str | None = None,
                             discount_start_confirmed: bool | None = None,
                             history_complete_confirmed: bool | None = None) -> tuple[list[Reason], bool]:
    """Исторический FACT и флаг достаточности подтверждённой 30-дневной истории."""
    if not snapshots:
        return ([], False)
    ordered = _sort_snapshots(snapshots)
    last = ordered[-1]
    price, old = last.get("price"), last.get("old_price")
    if old is None or price is None or old <= price:
        return ([], False)

    # Дата начала скидки должна быть явно подтверждена (fail-closed: не выводим из первого дисконта).
    confirmed = discount_start_confirmed if discount_start_confirmed is not None else last.get("discount_start_confirmed")
    if confirmed is not True:
        return ([], False)
    raw_start = discount_started_at if discount_started_at is not None else last.get("discount_started_at")
    if raw_start is None:
        return ([], False)

    start_ts = _parse_ts(raw_start)
    last_ts = _ts(last)
    use_utc = _has_tz([*(_ts(s) for s in ordered), start_ts])
    start_ts_cmp = _to_comparable_ts(start_ts, use_utc)
    last_ts_cmp = _to_comparable_ts(last_ts, use_utc)
    if start_ts_cmp > last_ts_cmp:
        return ([], False)

    current_key = _comparability_key(last)
    if current_key is None:
        return ([], False)

    window_start = start_ts_cmp - timedelta(days=DAYS_REQUIRED)
    comparable_before_start = []
    eligible = []
    for s in ordered:
        s_ts_cmp = _to_comparable_ts(_ts(s), use_utc)
        if s_ts_cmp >= start_ts_cmp:
            continue
        if _comparability_key(s) != current_key:
            continue
        s_price = s.get("price")
        if s_price is None or s_price <= 0:
            continue
        comparable_before_start.append(s)
        if window_start <= s_ts_cmp < start_ts_cmp:
            eligible.append(s)

    if not eligible:
        return ([], False)

    completeness_confirmed = (
        history_complete_confirmed
        if history_complete_confirmed is not None
        else last.get("history_complete_confirmed")
    )
    comparable_before_ts = sorted(_to_comparable_ts(_ts(s), use_utc) for s in comparable_before_start)
    earliest_before_start = comparable_before_ts[0]
    has_sufficient_history = False
    if completeness_confirmed is True and earliest_before_start <= window_start:
        left_anchor = max(t for t in comparable_before_ts if t <= window_start)
        eligible_ts = sorted(_to_comparable_ts(_ts(s), use_utc) for s in eligible)
        points = [left_anchor, *eligible_ts, start_ts_cmp]
        max_gap = max(points[i] - points[i - 1] for i in range(1, len(points)))
        has_sufficient_history = max_gap <= timedelta(hours=MAX_HISTORY_GAP_HOURS)

    min_snap = min(eligible, key=lambda s: (s["price"], _to_comparable_ts(_ts(s), use_utc)))
    pre_min = min_snap["price"]
    if old > pre_min:
        snap_id = _snapshot_id(min_snap)
        snap_ref = _snapshot_ref(min_snap)
        snap_marker = f"ID: {snap_id}" if snap_id is not None else (f"havola: {snap_ref}" if snap_ref else None)
        snap_part = f", {snap_marker}" if snap_marker else ""
        text = (f"Chegirma boshlanishidan ({start_ts.isoformat()}) oldin 30 kun ichida "
                f"({_ts(min_snap).isoformat()}{snap_part}) aynan shu taklif {fmt(pre_min)} so'm narxda qayd etilgan, "
                f"lekin chizilgan narx {fmt(old)} so'm.")
        return ([Reason("A", "OLD_ABOVE_PRE_DISCOUNT_MIN", "FACT", text,
            {
                "pre_discount_min": pre_min,
                "pre_discount_min_at": _ts(min_snap).isoformat(),
                "pre_discount_min_snapshot_id": snap_id,
                "pre_discount_min_snapshot_ref": snap_ref,
                "claimed_old_price": old,
                "discount_started_at": start_ts.isoformat(),
                "discount_start_confirmed": True,
                "window_days": DAYS_REQUIRED,
                "seller_id": current_key[0],
                "sku_id": current_key[1],
                "terms": current_key[2],
                "comparable_snapshots": len(eligible),
            })], has_sufficient_history)
    return ([], has_sufficient_history)


def check_historical_30d(snapshots: list[dict],
                         discount_started_at: datetime | str | None = None, *,
                         discount_start_confirmed: bool | None = None,
                         history_complete_confirmed: bool | None = None) -> list[Reason]:
    """Исторический FACT только при подтверждённой дате начала скидки,
    совпадении продавца/SKU/условий и снимке в окне 30 дней строго до начала скидки."""
    reasons, _ = _evaluate_historical_30d(
        snapshots,
        discount_started_at=discount_started_at,
        discount_start_confirmed=discount_start_confirmed,
        history_complete_confirmed=history_complete_confirmed,
    )
    return reasons


def layer_a(snapshots: list[dict], shown_discount_pct: float | None, *,
            discount_started_at: datetime | str | None = None,
            discount_start_confirmed: bool | None = None,
            history_complete_confirmed: bool | None = None) -> list[Reason]:
    ordered = _sort_snapshots(snapshots)
    return (check_discount_arithmetic(ordered[-1], shown_discount_pct)
            + check_historical_30d(
                ordered,
                discount_started_at=discount_started_at,
                discount_start_confirmed=discount_start_confirmed,
                history_complete_confirmed=history_complete_confirmed,
            ))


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
    monthly = last.get("installment_monthly")
    months = last.get("installment_months")
    price = last.get("price")
    if (not monthly or not months or not price
            or isinstance(monthly, bool) or isinstance(months, bool) or isinstance(price, bool)
            or monthly <= 0 or months <= 0 or price <= 0):
        return []
    total = monthly * months
    if total <= price * (1 + INSTALLMENT_TOLERANCE):
        return []

    over = total - price
    over_pct = round(over / price * 100, 1)
    pct_str = f"{over_pct:.0f}" if float(over_pct).is_integer() else f"{over_pct:.1f}"

    raw_inst_terms = last.get("installment_terms")
    if isinstance(raw_inst_terms, dict):
        missing_terms = [k for k in INSTALLMENT_REQUIRED_TERMS if raw_inst_terms.get(k) is None]
    else:
        missing_terms = list(INSTALLMENT_REQUIRED_TERMS)

    explicit_complete = last.get("installment_terms_complete")
    if explicit_complete is False:
        terms_complete = False
    elif explicit_complete is True:
        terms_complete = True
    else:
        terms_complete = len(missing_terms) == 0

    if not terms_complete:
        text = (f"Muddatli to'lovning ma'lum to'lovlar yig'indisi: {fmt(monthly)} × {months} oy = {fmt(total)} so'm, "
                f"oddiy narxdan +{fmt(over)} so'm (+{pct_str}%). "
                "Boshlang'ich to'lov, majburiy komissiya, shartnoma shartlari va '0%' da'vosi noma'lum "
                "(bu to'liq qiymat emas) — farq o'zi yakuniy holatni o'zgartirmaydi.")
    else:
        text = (f"Muddatli to'lovning ma'lum to'lovlar yig'indisi: {fmt(monthly)} × {months} oy = {fmt(total)} so'm, "
                f"oddiy narxdan +{fmt(over)} so'm (+{pct_str}%). "
                "Farq yakuniy holatni avtomatik o'zgartirmaydi.")

    return [Reason("E", "INSTALLMENT_MARKUP", "INFO", text,
        {
            "monthly": monthly,
            "months": months,
            "total": total,
            "known_payments_sum": total,
            "is_full_cost": terms_complete,
            "price": price,
            "base_price_type": "regular",
            "overpay": over,
            "overpay_pct": over_pct,
            "terms_complete": terms_complete,
            "missing_terms": missing_terms,
            "affects_status": False,
        })]


# ---------------------------------------------------------------- слой F
def _frozen(snapshots: list[dict], key: str) -> int | None:
    vals = [s.get(key) for s in snapshots if s.get(key) is not None]
    if len(vals) < FROZEN_MIN_SNAPSHOTS:
        return None
    hours = _span_seconds(_ts(snapshots[0]), _ts(snapshots[-1])) / 3600
    if hours >= FROZEN_MIN_HOURS and len(set(vals)) == 1:
        return vals[0]
    return None


def layer_f(snapshots: list[dict]) -> list[Reason]:
    hours = round(_span_seconds(_ts(snapshots[0]), _ts(snapshots[-1])) / 3600) if len(snapshots) > 1 else 0
    reasons: list[Reason] = []
    stock = _frozen(snapshots, "stock_left")
    if stock is not None:
        reasons.append(Reason("F", "STOCK_FROZEN", "SIGNAL",
            f"\"{stock} dona xarid qilish mumkin\" yozuvi {hours} soat davomida o'zgarmagan.",
            {"value": stock, "hours": hours, "snapshots": len(snapshots)}))
    carts = _frozen(snapshots, "in_carts")
    if carts is not None:
        reasons.append(Reason("F", "CARTS_FROZEN", "SIGNAL",
            f"\"{carts} kishining savatida\" yozuvi {hours} soat davomida o'zgarmagan.",
            {"value": carts, "hours": hours, "snapshots": len(snapshots)}))
    return reasons


# ---------------------------------------------------------------- итог
def analyze(snapshots: list[dict], *, shown_discount_pct: float | None = None,
            market_prices: list[int] | None = None, seller_stats: dict | None = None,
            discount_started_at: datetime | str | None = None,
            discount_start_confirmed: bool | None = None,
            history_complete_confirmed: bool | None = None) -> dict:
    """snapshots — по возрастанию времени, хотя бы один.
    Возвращает часть ответа /check: status, coverage, reasons, market, prices."""
    if not snapshots:
        raise ValueError("нужен хотя бы один снимок")
    snapshots = _sort_snapshots(snapshots)
    market_prices = market_prices or []

    arith_reasons = check_discount_arithmetic(snapshots[-1], shown_discount_pct)
    hist_reasons, has_confirmed_30d_history = _evaluate_historical_30d(
        snapshots,
        discount_started_at=discount_started_at,
        discount_start_confirmed=discount_start_confirmed,
        history_complete_confirmed=history_complete_confirmed,
    )
    reasons = (arith_reasons
               + hist_reasons
               + layer_b(snapshots, market_prices)
               + layer_c(seller_stats)
               + layer_e(snapshots)
               + layer_f(snapshots))

    last = snapshots[-1]
    has_discount = bool(last.get("old_price")) and last["old_price"] > last["price"]
    cov = coverage_days(snapshots)
    status_reasons = [r for r in reasons if r.layer != "E"]
    if any(r.severity == "FACT" for r in status_reasons):
        status = "FACT"
    elif any(r.severity == "SIGNAL" for r in status_reasons):
        status = "SIGNAL"
    elif has_discount and not has_confirmed_30d_history:
        status = "INSUFFICIENT_DATA"
    else:
        status = "NORMAL"

    old = last.get("old_price")
    return {
        "status": status,
        "coverage": {"days_observed": cov, "days_required": DAYS_REQUIRED, "snapshots": len(snapshots)},
        "reasons": [r.as_dict() for r in sorted(reasons, key=lambda r: SEVERITY_ORDER.get(r.severity, 99))],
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
