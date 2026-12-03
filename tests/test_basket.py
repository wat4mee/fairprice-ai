"""Aqlli savat: bitta do'kon va bo'lib olish, yetkazib berish va minimal buyurtma (sintetik shartlar)."""
from itertools import combinations, product

from fastapi.testclient import TestClient

from backend.app import basket, consumer
from backend.app.demo import D
from backend.app.main import app

client = TestClient(app)
MILK, CHOC, ONION = "p0068", "p0027", "p0001"


def plan(items, **kw):
    return client.post("/consumer/basket/plan", json={"items": [{"product_id": p, "qty": q} for p, q in items], **kw})


def _brute(items: dict[str, int], max_stores: int):
    """Mustaqil tekshiruv: hamma bo'lish variantlarini sinab, eng arzon yig'indini topadi."""
    ix, stores = consumer._ix(), consumer._ix()["stores"]
    best = None
    pids = list(items)
    for k in range(1, max_stores + 1):
        for subset in combinations(sorted(stores), k):
            options = [[s for s in subset if s in ix["by_product"][p]] for p in pids]
            if not all(options):
                continue
            for pick in product(*options):
                if len(set(pick)) != k:
                    continue
                per: dict[str, int] = {}
                for p, s in zip(pids, pick):
                    per[s] = per.get(s, 0) + consumer._current(p, s) * items[p]
                ok = True
                grand = 0
                for s, goods in per.items():
                    lg = basket.logistics(stores[s])
                    ok &= goods >= lg["min_order"]
                    grand += goods + (0 if lg["free_delivery_from"] and goods >= lg["free_delivery_from"] else lg["delivery_fee"])
                if ok and (best is None or grand < best):
                    best = grand
    return best


def test_plan_is_consistent_and_matches_brute_force():
    items = {MILK: 2, CHOC: 1, ONION: 3}
    r = plan(items.items()).json()
    assert r["logistics_synthetic"] is True and r["unavailable"] == []
    for p in (r["single"], r["split"]):
        assert p["grand_total"] == p["goods_total"] + p["delivery_total"]
        for s in p["stores"]:
            assert s["grand_total"] == s["goods_total"] + s["delivery_fee"] and s["min_order_ok"]
            assert s["goods_total"] == sum(x["line_total"] for x in s["lines"])
            assert (s["delivery_fee"] == 0) == (s["free_delivery_gap"] == 0 and s["free_delivery_from"] > 0)
    assert r["single"]["stores_count"] == 1 and 2 <= r["split"]["stores_count"] <= 3
    best = min(r["single"]["grand_total"], r["split"]["grand_total"])
    assert best == _brute(items, 3)                                  # eng arzon yig'indi mustaqil hisob bilan mos
    cheaper = r["split"]["grand_total"] <= r["single"]["grand_total"] * 0.97
    assert r["recommended"] == ("split" if cheaper else "single")
    assert r["saving_vs_single"] == (r["single"]["grand_total"] - r["split"]["grand_total"] if cheaper else 0)
    assert all(a["grand_total"] >= r["single"]["grand_total"] for a in r["alternatives"])


def test_max_stores_one_has_no_split_and_duplicates_merge():
    r1 = plan([(MILK, 1)], max_stores=1).json()
    assert r1["split"] is None and r1["recommended"] == "single"
    dup = plan([(MILK, 1), (MILK, 2)], max_stores=1).json()          # takroriy id'lar qo'shiladi
    assert dup["items"][0]["qty"] == 3


def test_min_order_is_enforced_for_stores():
    """Minimal buyurtma bajarilmagan do'kon (kam summa) hech qaysi tavsiyada qatnashmaydi."""
    r = plan([(ONION, 1)]).json()
    for p in (r["single"], r["split"], *r["alternatives"]):
        if p:
            assert all(s["goods_total"] >= s["min_order"] for s in p["stores"])


def test_validation_and_unknown_products():
    assert plan([]).status_code == 422
    assert plan([(MILK, 0)]).status_code == 422
    assert plan([(MILK, 21)]).status_code == 422
    assert plan([(MILK, 1)], max_stores=4).status_code == 422
    r = plan([("p9999", 1)])
    assert r.status_code == 404 and r.json()["detail"]["ids"] == ["p9999"]
    many = client.post("/consumer/basket/plan", json={"items": [{"product_id": p[0], "qty": 1} for p in D()["products"][:13]]})
    assert many.status_code == 400


def test_logistics_is_deterministic_and_covers_all_stores():
    a = client.get("/consumer/basket/logistics").json()
    assert a == client.get("/consumer/basket/logistics").json() and len(a) == len(D()["stores"])
    assert all(x["delivery_fee"] > 0 and x["delivery_days"] >= 1 for x in a)


def test_flagged_offers_are_marked_not_hidden():
    g = next(x for x in D()["ground_truth"] if x["scenario"] == "fake")
    r = plan([(g["product_id"], 1)], max_stores=1).json()
    lines = [ln for p in (r["single"], *r["alternatives"]) if p for s in p["stores"] for ln in s["lines"]]
    assert lines and all("promo_verdict" in ln and "flags" in ln for ln in lines)
