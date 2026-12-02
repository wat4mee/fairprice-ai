"""Тесты генератора синтетической базы: воспроизводимость, объёмы, корректность заложенных нарушений."""
from collections import Counter, defaultdict
from statistics import median

import pytest

from data_gen.catalog import CATEGORY_NORMS
from data_gen.generate import ANOMALY_TYPES, build


@pytest.fixture(scope="module")
def db():
    return build(seed=42)


def _index(db):
    offers = {o["id"]: o for o in db["offers"]}
    hist = defaultdict(list)
    for r in db["price_history"]:
        hist[r["offer_id"]].append(r)
    truth = {t["entity_id"]: t["anomaly_type"] for t in db["ground_truth"] if t["entity_type"] == "offer"}
    return offers, hist, truth


def test_deterministic():
    assert build(seed=42) == build(seed=42)
    assert build(seed=42)["offers"] != build(seed=7)["offers"]


def test_volumes(db):
    assert len(db["products"]) >= 400
    assert Counter(p["category"] for p in db["products"]) == {"food": 150, "electronics": 150, "medicine": 120}
    assert len(db["stores"]) == 15
    per_product = Counter(o["product_id"] for o in db["offers"])
    assert all(3 <= n <= 10 for n in per_product.values())
    assert len(db["price_history"]) == len(db["offers"]) * 60


def test_everything_marked_synthetic(db):
    for name in ("stores", "products", "offers", "commission_rates", "category_norms"):
        assert all(r["is_synthetic"] is True for r in db[name]), name


def test_no_answers_leak(db):
    # внутренние параметры генератора не должны попадать в данные, которые видит детектор
    assert not any("risk" in s or "price_level" in s for s in db["stores"])
    assert not any("anomaly" in o or "is_anomaly" in o for o in db["offers"])


def test_last_history_day_matches_offer(db):
    offers, hist, _ = _index(db)
    for oid, o in offers.items():
        last = hist[oid][-1]
        assert (last["price"], last["old_price"]) == (o["price"], o["old_price"])
        assert len(hist[oid]) == 60


def test_anomaly_share_and_all_types_present(db):
    offers, _, truth = _index(db)
    share = len(truth) / len(offers)
    assert 0.08 <= share <= 0.16, share
    assert set(truth.values()) == set(ANOMALY_TYPES)


def _promo_start(rows):
    return next(i for i, r in enumerate(rows) if r["old_price"])


def test_fake_discount_old_price_above_30d_min(db):
    offers, hist, truth = _index(db)
    ids = [o for o, t in truth.items() if t == "FAKE_DISCOUNT"]
    assert ids
    for oid in ids:
        rows = hist[oid]
        s = _promo_start(rows)
        prior_min = min(r["price"] for r in rows[max(0, s - 30):s])
        assert rows[-1]["old_price"] > prior_min * 1.15      # нарушение правила 30 дней заметно


def test_honest_promos_follow_the_rule(db):
    offers, hist, truth = _index(db)
    honest = [o for o, ofr in offers.items() if ofr["old_price"] and truth.get(o) in (None, "PCT_MISMATCH")]
    assert len(honest) > 50
    for oid in honest:
        rows = hist[oid]
        s = _promo_start(rows)
        assert rows[-1]["old_price"] == min(r["price"] for r in rows[max(0, s - 30):s])
        assert rows[-1]["price"] < rows[-1]["old_price"]


def test_pct_mismatch_is_at_least_5pp(db):
    offers, _, truth = _index(db)
    for oid in [o for o, t in truth.items() if t == "PCT_MISMATCH"]:
        o = offers[oid]
        calc = (o["old_price"] - o["price"]) / o["old_price"] * 100
        assert o["shown_discount_pct"] - calc >= 5


def test_price_gouging_is_far_above_fair_price(db):
    # «Адекватная» цена = ref_price товара; допускаем разброс магазинов до +5% и комиссии до +5%.
    offers, _, truth = _index(db)
    ref = {p["id"]: p["ref_price"] for p in db["products"]}
    ids = [o for o, t in truth.items() if t == "PRICE_GOUGING"]
    assert ids
    for oid in ids:
        assert offers[oid]["price"] / ref[offers[oid]["product_id"]] >= 1.25
    # а у честных предложений медиана отношения близка к 1
    ratios = [o["price"] / ref[o["product_id"]] for o in db["offers"] if o["id"] not in truth]
    assert 0.93 <= median(ratios) <= 1.07


def test_installment(db):
    offers, _, truth = _index(db)
    for oid, o in offers.items():
        if not o["installment_months"]:
            continue
        ratio = o["installment_monthly"] * o["installment_months"] / o["price"]
        if truth.get(oid) == "INSTALLMENT_MARKUP":
            assert 1.07 <= ratio <= 1.26
        else:
            assert ratio <= 1.01        # честная рассрочка: только округление


def test_scarcity_counters_frozen_72h_and_clean_ones_move(db):
    _, _, truth = _index(db)
    series = defaultdict(list)
    for r in db["counter_history"]:
        series[r["offer_id"]].append(r)
    frozen = [o for o, t in truth.items() if t == "FAKE_SCARCITY"]
    assert frozen
    for oid in frozen:
        assert len({r["stock_left"] for r in series[oid]}) == 1
        assert len({r["in_carts"] for r in series[oid]}) == 1
        assert len(series[oid]) == 19
    # у честных (кроме немногих «трудных» примеров) счётчики меняются
    moving = sum(1 for oid, rows in series.items() if oid not in truth and len({r["stock_left"] for r in rows}) > 1)
    still = sum(1 for oid, rows in series.items() if oid not in truth and len({r["stock_left"] for r in rows}) == 1)
    assert moving > 20 * still


def test_high_commission(db):
    gt = [t["entity_id"] for t in db["ground_truth"] if t["anomaly_type"] == "HIGH_COMMISSION"]
    assert len(gt) == 3
    flagged = set(gt)
    for r in db["commission_rates"]:
        ratio = r["commission_pct"] / CATEGORY_NORMS[r["category"]]["commission_norm_pct"]
        if f"{r['store_id']}:{r['category']}" in flagged:
            assert ratio >= 1.5
        else:
            assert ratio <= 1.2


def test_only_marketplaces_have_commission(db):
    types = {s["id"]: s["type"] for s in db["stores"]}
    assert {types[r["store_id"]] for r in db["commission_rates"]} == {"marketplace"}
