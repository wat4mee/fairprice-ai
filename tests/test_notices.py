"""Правило 48 часов (ml/notices.py): чистые функции."""
from datetime import datetime, timedelta, timezone

from ml import notices as N

T = datetime(2026, 12, 1, 12, 0, tzinfo=timezone.utc)


def series(*prices):
    return [{"ts": T + timedelta(hours=12 * i), "price": p} for i, p in enumerate(prices)]


def test_increase_below_threshold_ignored():
    assert N.detect_increases(series(100, 102, 104)) == []
    inc = N.detect_increases(series(100, 100, 110))
    assert len(inc) == 1 and inc[0]["pct"] == 10.0 and inc[0]["new"] == 110


def test_check_notice_results():
    inc = {"at": T + timedelta(days=5), "old": 100, "new": 110}
    assert N.check_notice(inc, [])["result"] == "NO_NOTICE"
    assert N.check_notice(inc, [{"submitted_at": T + timedelta(days=2), "new_price": 110}])["result"] == "OK"
    late = N.check_notice(inc, [{"submitted_at": T + timedelta(days=4), "new_price": 110}])
    assert late["result"] == "TOO_LATE" and late["lead_hours"] == 24.0
    assert N.check_notice(inc, [{"submitted_at": T + timedelta(days=2), "new_price": 150}])["result"] == "NO_NOTICE"
    assert N.check_notice(inc, [{"submitted_at": T + timedelta(days=6), "new_price": 110}])["result"] == "NO_NOTICE"


def test_sync_needs_three_stores_in_window():
    inc = [{"store": s, "at": T + timedelta(hours=h), "pct": p} for s, h, p in (("a", 0, 8), ("b", 6, 9), ("c", 12, 10))]
    g = N.detect_sync_increases(inc)
    assert len(g) == 1 and g[0]["stores"] == ["a", "b", "c"] and g[0]["pct_max"] == 10
    assert N.detect_sync_increases(inc[:2]) == []
    far = [dict(inc[0]), dict(inc[1]), {"store": "c", "at": T + timedelta(hours=40), "pct": 9}]
    assert N.detect_sync_increases(far) == []


def test_commission_rules():
    ch = {"at": T + timedelta(days=5), "old": 8.0, "new": 11.0}
    assert N.check_commission(ch, [])["result"] == "NO_NOTICE"
    assert N.check_commission(ch, [{"submitted_at": T + timedelta(days=2), "new_rate": 11.0}])["result"] == "OK"
    assert N.commission_jump(10, 14) and not N.commission_jump(10, 11)


def test_outliers_need_four_offers_and_big_deviation():
    assert N.detect_outliers({"a": 100, "b": 101, "c": 300}) == []
    out = N.detect_outliers({"a": 100, "b": 101, "c": 99, "d": 102, "e": 220})
    assert [o["store"] for o in out] == ["e"]
    assert N.detect_outliers({"a": 100, "b": 101, "c": 99, "d": 102, "e": 110}) == []
