import pytest

from ml.drivers import calculate, decompose, describe, unknown
from ml.insights import aggregates
from backend.app.demo import D


@pytest.mark.parametrize("args,first", [
    ({"sync": {"pct_min": 8, "stores": 3}, "category": 3, "peers": [9, 8, 0]}, "sync"),
    ({"fee": {"old_rate": 8, "new_rate": 15}, "category": 2, "peers": [4, 0, 2]}, "commission"),
])
def test_shares_add_up_and_strongest_first(args, first):
    factors, left = decompose(10, **args)
    assert factors[0]["code"] == first
    assert sum(r["share_pct"] for r in factors) + left == pytest.approx(100)


def test_unknown_and_non_price_signals_do_not_claim_a_share():
    assert describe(unknown("p|s"))["text"]["uz"] == "Sabab aniqlanmadi."
    factors, left = decompose(4, signals=[("scarcity", {"hours": 12})])
    assert factors[0]["share_pct"] == 0 and left == 100


def test_observations_and_aggregate_totals():
    data = D()
    rows = calculate(data)
    assert any(any(f["code"] == "sync" for f in r["factors"]) for r in rows.values())
    for row in rows.values():
        assert sum(f["share_pct"] for f in row["factors"]) + row["unexplained_pct"] == pytest.approx(100)
        assert row["new_price"] > row["old_price"]
    a = aggregates(data)
    assert sum(r["offers"] for r in a["price_index"]) == len(data["offers"])
    assert sum(r["count"] for r in a["kinds"]) == len(data["violations"])
    assert len(a["trend"]) == data["history_days"] + 1
