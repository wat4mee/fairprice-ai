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


def notice_for(change, lead, **overrides):
    return {"id": "notice", "old_price": change["old"], "new_price": change["new"],
            "submitted_at": change["at"] - lead, "effective_at": change["at"], **overrides}


def test_exactly_48_hours_is_timely_but_one_second_less_is_late():
    change = N.detect_increases(series(100, 110))[0]
    exact = notice_for(change, timedelta(hours=48))
    assert N.check_notice(change, [exact])["result"] == "OK"
    late = notice_for(change, timedelta(hours=48, seconds=-1))
    result = N.check_notice(change, [late])
    assert result["result"] == "TOO_LATE" and result["lead_hours"] < 48
    assert "48 soat oldin berilgan" not in N.recommend("TOO_LATE", result)["text"]


def test_use_declared_start_not_later_observation():
    change = N.detect_increases(series(100, 110))[0]
    effective = change["at"] - timedelta(hours=6)
    row = notice_for(change, timedelta(hours=50), effective_at=effective)
    result = N.check_notice(change, [row])
    assert result["result"] == "TOO_LATE" and result["lead_hours"] == 44


def test_decreases_bad_data_and_duplicate_timestamps_do_not_create_jumps():
    assert N.detect_increases(series(100, 99, 99), min_pct=0) == []
    assert N.detect_increases(series(100, None, 125)) == []
    ambiguous = series(100, 120, 140)
    ambiguous[1]["ts"] = ambiguous[0]["ts"]
    assert N.detect_increases(ambiguous) == []


def test_notice_applies_to_its_own_jump_even_after_return_to_old_price():
    first, second, third = N.detect_increases(series(100, 110, 120, 100, 110))
    only_first = notice_for(first, timedelta(hours=60))
    assert N.check_notice(first, [only_first])["result"] == "OK"
    assert N.check_notice(second, [only_first])["result"] == "NO_NOTICE"
    assert N.check_notice(third, [only_first])["result"] == "NO_NOTICE"


def test_conflicting_or_incomplete_matching_notice_does_not_accuse():
    ch = N.detect_increases(series(100, 110))[0]
    n = notice_for(ch, timedelta(hours=48))
    uncertain = {k: v for k, v in n.items() if k != "effective_at"}
    assert N.check_notice(ch, [uncertain])["result"] == "INSUFFICIENT"
    other = dict(n, id="other", effective_at=ch["at"] - timedelta(hours=1))
    assert N.check_notice(ch, [n, other])["result"] == "INSUFFICIENT"
    wrong_old = dict(n, old_price=95)
    assert N.check_notice(ch, [wrong_old])["result"] == "NO_NOTICE"
    after_start = dict(n, submitted_at=ch["at"] + timedelta(seconds=1))
    assert N.check_notice(ch, [after_start])["result"] == "NO_NOTICE"


def test_commission_drop_and_exact_boundary():
    increase = {"at": T, "previous_at": T-timedelta(hours=12), "old": 0, "new": 3}
    n = {"submitted_at": T-timedelta(hours=48), "effective_at": T, "old_rate": 0, "new_rate": 3}
    assert N.check_commission(increase, [n])["result"] == "OK"
    assert N.check_commission(dict(increase, old=3, new=2), [])["result"] == "INSUFFICIENT"
    assert not N.commission_jump(3, 2)
    rec = N.recommend("NO_NOTICE", {"kind": "COMMISSION"})
    assert rec["action"] == "review" and rec["text"].startswith("Komissiya")


def test_sync_exact_window_duplicate_store_and_disjoint_recurrence():
    a = [{"store": s, "at": T+timedelta(hours=h), "pct": 9}
         for s, h in (("a", 0), ("a", 4), ("b", 12), ("c", 24))]
    assert len(N.detect_sync_increases(a)) == 1
    assert N.detect_sync_increases(a[:-1]) == []
    assert N.detect_sync_increases([a[0], a[2], dict(a[3], at=a[3]["at"]+timedelta(seconds=1))]) == []
    assert len(N.detect_sync_increases(a+[dict(v, at=v["at"]+timedelta(days=3)) for v in a])) == 2


def test_mad_requires_four_valid_prices_and_consensus_at_zero():
    assert N.detect_outliers({"a": 100, "b": 101, "c": 250, "d": 0, "e": float("nan")}) == []
    assert N.detect_outliers({"a": 100, "b": 100, "c": 100, "d": 149}) == []
    assert [x["store"] for x in N.detect_outliers({"a": 100, "b": 100, "c": 100, "d": 150})] == ["d"]


def test_overpriced_flags_one_clearly_highest_store():
    out = N.detect_overpriced({"a": 100, "b": 101, "c": 99, "d": 102, "e": 135})
    assert [x["store"] for x in out] == ["e"]
    assert out[0]["median"] == 100.5 and 34 <= out[0]["deviation_pct"] <= 35
    assert N.detect_overpriced({"a": 100, "b": 101, "c": 135}) == []                       # меньше четырёх цен
    assert N.detect_overpriced({"a": 100, "b": 101, "c": 99, "d": 102, "e": 110}) == []     # < +25%
    assert N.detect_overpriced({"a": 100, "b": 101, "c": 99, "d": 102, "e": 160}) == []     # ≥ +50% — это выброс
    assert [x["store"] for x in N.detect_outliers({"a": 100, "b": 101, "c": 99, "d": 102, "e": 160})] == ["e"]
    assert N.detect_overpriced({"a": 100, "b": 101, "c": 99, "d": 135, "e": 134}) == []     # два дорогих сразу — не обвиняем
    assert N.detect_overpriced({"a": 100, "b": 101, "c": 99, "d": 102, "e": float("nan")}) == []
    assert N.detect_overpriced({"a": 100, "b": 101, "c": 99, "d": 102, "e": -5}) == []


def test_installment_markup():
    out = N.detect_installment_markup(12_399_000, 4_628_960, 3)          # реальный кейс iPhone 15 Pro: +12%
    assert out["total"] == 13_886_880 and out["overpay"] == 1_487_880 and out["overpay_pct"] == 12.0
    assert N.detect_installment_markup(1000, 334, 3) is None              # округление до 1% — не наценка
    assert N.detect_installment_markup(1000, 400, 3)["overpay_pct"] == 20.0
    for bad in ((0, 100, 3), (1000, 0, 3), (1000, 100, 0), (1000, 100, 2.5), (float("nan"), 100, 3), (1000, -5, 3)):
        assert N.detect_installment_markup(*bad) is None


def test_frozen_counters():
    flat = [5] * 19                                                       # 18 интервалов × 4 ч = 72 ч
    out = N.detect_frozen_counters(flat, [40] * 19, 4)
    assert out == {"stock": 5, "carts": 40, "hours": 72, "points": 19, "carts_frozen": True}
    assert N.detect_frozen_counters(flat, [40 + i for i in range(19)], 4)["carts_frozen"] is False
    assert N.detect_frozen_counters([5, 5, 4] + [4] * 16, None, 4) is None    # остаток менялся
    assert N.detect_frozen_counters([120] * 19, None, 4) is None               # большой неизменный остаток — не давление
    assert N.detect_frozen_counters([5] * 8, None, 4) is None                  # мало замеров
    assert N.detect_frozen_counters([5] * 12, None, 1) is None                 # меньше суток
    assert N.detect_frozen_counters([5] * 18 + [None], None, 4) is None        # пропуски — не обвиняем


def test_gouging_recommendation_is_review_only():
    r = N.recommend("GOUGING")
    assert r["action"] == "review" and r["text"]
