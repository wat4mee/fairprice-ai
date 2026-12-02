"""Доверенные поля снимка: считаются сборщиком по наблюдениям, fail-closed."""
from datetime import datetime, timedelta, timezone

from ml.analyze import analyze
from ml.trusted import TERMS_CASH, derive_trusted_fields, trusted_confirmation

T0 = datetime(2026, 11, 1, tzinfo=timezone.utc)
KEYS = ("discount_started_at", "discount_start_confirmed", "history_complete_confirmed")


def snap(ts, price, old=None, seller="uzum:s1", sku="uzum:77", **extra):
    return {"ts": ts, "price": price, "old_price": old, "seller_id": seller, "sku_id": sku,
            "terms": TERMS_CASH, **extra}


def derive(history, now, price, old, seller="uzum:s1", sku="uzum:77"):
    return derive_trusted_fields(history, now, price, old, seller, sku)


def run_analyze(snaps):
    return analyze(snaps, shown_discount_pct=47, market_prices=[],
                   **dict(zip(KEYS, trusted_confirmation(snaps))))


def test_no_discount_or_no_history_gives_nothing():
    assert derive([], T0, 100, None)["discount_start_confirmed"] is None
    assert derive([], T0, 100, 200)["discount_start_confirmed"] is None  # нет предыдущего наблюдения


def test_unknown_seller_or_sku_gives_nothing():
    hist = [snap(T0, 200)]
    assert derive(hist, T0 + timedelta(hours=1), 100, 200, seller=None)["discount_start_confirmed"] is None
    assert derive(hist, T0 + timedelta(hours=1), 100, 200, sku=None)["discount_start_confirmed"] is None


def test_observed_transition_confirms_start():
    now = T0 + timedelta(hours=1)
    r = derive([snap(T0, 200)], now, 100, 200)
    assert r["discount_start_confirmed"] is True and r["discount_started_at"] == now
    assert r["history_complete_confirmed"] is None  # покрытия 30 дней нет


def test_old_snapshots_without_seller_are_not_comparable():
    hist = [snap(T0, 200, seller=None, sku=None)]
    hist[0].pop("terms")
    assert derive(hist, T0 + timedelta(hours=1), 100, 200)["discount_start_confirmed"] is None


def test_other_seller_or_terms_not_comparable():
    now = T0 + timedelta(hours=1)
    assert derive([snap(T0, 200, seller="uzum:other")], now, 100, 200)["discount_start_confirmed"] is None
    other_terms = snap(T0, 200)
    other_terms["terms"] = {"price_kind": "installment"}
    assert derive([other_terms], now, 100, 200)["discount_start_confirmed"] is None


def test_ongoing_discount_carries_confirmed_start_only():
    start = T0 + timedelta(hours=1)
    prev = snap(start, 100, 200, discount_started_at=start, discount_start_confirmed=True)
    r = derive([snap(T0, 200), prev], start + timedelta(hours=1), 100, 200)
    assert r["discount_started_at"] == start and r["discount_start_confirmed"] is True
    unconfirmed = snap(start, 100, 200)  # скидка уже шла в первом нашем снимке — начало неизвестно
    assert derive([unconfirmed], start + timedelta(hours=1), 100, 200)["discount_start_confirmed"] is None


def _history(days, step_hours, gap_at=None):
    out, t, end = [], T0, T0 + timedelta(days=days)
    while t < end:
        out.append(snap(t, 100))
        t += timedelta(hours=step_hours)
        if gap_at is not None and out[-1]["ts"] < gap_at <= t:
            t += timedelta(hours=30)  # сборщик «молчал» больше суток
    return out, end


def test_full_30_day_history_confirms_completeness():
    hist, now = _history(31, 6)
    r = derive(hist, now, 80, 150)
    assert r["discount_start_confirmed"] is True and r["history_complete_confirmed"] is True


def test_gap_over_24h_breaks_completeness():
    hist, now = _history(31, 6, gap_at=T0 + timedelta(days=15))
    r = derive(hist, now, 80, 150)
    assert r["discount_start_confirmed"] is True and r["history_complete_confirmed"] is None


def test_end_to_end_fact_only_with_full_trusted_history():
    hist, now = _history(31, 6)
    t = derive(hist, now, 80, 150)
    res = run_analyze(hist + [snap(now, 80, 150, **t)])
    assert res["status"] == "FACT"
    assert any(r["code"] == "OLD_ABOVE_PRE_DISCOUNT_MIN" for r in res["reasons"])


def test_short_history_fact_but_not_complete():
    # Наблюдённый переход даёт FACT по уже виденной цене, но полнота 30 дней НЕ подтверждена.
    now = T0 + timedelta(hours=1)
    t = derive([snap(T0, 100)], now, 80, 150)
    assert t["history_complete_confirmed"] is None
    res = run_analyze([snap(T0, 100), snap(now, 80, 150, **t)])
    assert res["status"] == "FACT" and res["coverage"]["days_observed"] < 1


def test_discount_already_running_at_first_sight_is_never_fact():
    # Скидка была в первом же нашем снимке: перехода не видели, начало не подтверждено — только INSUFFICIENT.
    snaps = []
    for i in range(3):
        ts = T0 + timedelta(hours=i)
        t = derive(snaps, ts, 80, 150)
        snaps.append(snap(ts, 80, 150, **t))
    assert run_analyze(snaps)["status"] != "FACT"


def test_trusted_confirmation_ignores_unconfirmed():
    assert trusted_confirmation([]) == (None, None, None)
    assert trusted_confirmation([snap(T0, 100, 200, discount_started_at=T0)]) == (None, None, None)
    ok = snap(T0, 100, 200, discount_started_at=T0, discount_start_confirmed=True)
    assert trusted_confirmation([ok]) == (T0, True, None)
