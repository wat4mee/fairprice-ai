from datetime import datetime, timedelta, timezone

import pytest

from ml.analyze import analyze, layer_d
from ml.trusted import TERMS_CASH

START = datetime(2026, 12, 2, tzinfo=timezone.utc)


def series(prices, step=4):
    return [
        {"id": i + 1, "ts": START + timedelta(hours=(i - 9) * step),
         "seller_id": "shop", "sku_id": "sku", "terms": TERMS_CASH,
         "price": price, "old_price": 100 if i >= 9 else None}
        for i, price in enumerate(prices)
    ]


def evaluate(rows, confirmed=True):
    return layer_d(rows, discount_started_at=START, discount_start_confirmed=confirmed)


SPIKE = [100] * 5 + [130] * 4 + [95] * 4


def test_d_signal_reaches_analyze_with_snapshot_evidence():
    result = analyze(series(SPIKE), discount_started_at=START, discount_start_confirmed=True)
    reason, = result["reasons"]
    assert result["status"] == reason["severity"] == "SIGNAL"
    assert reason["code"] == "PRICE_SPIKE_BEFORE_DISCOUNT"
    assert reason["evidence"]["rise_snapshot_id"] == "6"
    assert reason["evidence"]["fall_snapshot_id"] == "10"
    assert reason["evidence"]["increase_pct"] == 30
    assert result["coverage"]["D"]["hours_observed"] == 48


@pytest.mark.parametrize("prices", [[100] * 9 + [95] * 4, [100] * 5 + [130] + [100] * 3 + [95] * 4,
                                     [100] * 5 + [107] * 4 + [99] * 4])
def test_d_flat_one_point_or_small_change_is_not_signal(prices):
    reasons, cov = evaluate(series(prices))
    assert not reasons
    assert cov["status"] == "EVALUATED"


@pytest.mark.parametrize("key,value", [("seller_id", "other"), ("sku_id", "other"), ("terms", {"price_kind": "card"})])
def test_d_never_compares_other_offers(key, value):
    rows = series(SPIKE)
    for row in rows[5:9]:
        row[key] = value
    assert evaluate(rows)[1]["reason"] == "TOO_FEW_OBSERVATIONS"


def test_d_short_history_is_insufficient_and_creates_no_signal():
    reasons, cov = evaluate(series(SPIKE, step=3))
    assert not reasons
    assert cov["reason"] == "SHORT_HISTORY"
    assert cov["hours_observed"] == 36


def test_d_does_not_bridge_long_gap():
    rows = series(SPIKE)
    for row in rows[:5]:
        row["ts"] -= timedelta(hours=20)
    assert evaluate(rows)[1]["reason"] == "GAP_IN_HISTORY"


def test_d_flags_conflicting_same_time_but_ignores_identical_duplicate():
    rows = series(SPIKE)
    assert evaluate(rows + [dict(rows[1])])[1]["snapshots"] == 13
    assert evaluate(rows + [{**rows[1], "price": 110}])[1]["reason"] == "CONFLICTING_OBSERVATIONS"


def test_d_requires_confirmed_start_and_offer():
    rows = series(SPIKE)
    assert evaluate(rows, confirmed=False)[1]["reason"] == "UNCONFIRMED_START"
    rows[-1].pop("terms")
    assert evaluate(rows)[1]["reason"] == "UNKNOWN_OFFER"
