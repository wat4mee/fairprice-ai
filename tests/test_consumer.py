"""Iste'molchi API testlari: /consumer/* yagona demo bazasidan (demodata) oziqlanadi."""
from fastapi.testclient import TestClient

from backend.app.demo import D
from backend.app.main import app
from demodata.generate import HERO_ID

client = TestClient(app)


def test_categories():
    r = client.get("/consumer/categories").json()
    assert [c["code"] for c in r] == ["food", "electronics", "medicine"]
    assert [c["products"] for c in r] == [150, 150, 120]
    assert sum(c["offers"] for c in r) == len(D()["offers"])


def test_search_and_limit():
    r = client.get("/consumer/search", params={"q": "sut", "limit": 5}).json()
    assert r["note"].startswith("DEMO")
    assert 0 < len(r["items"]) <= 5 and r["total"] >= len(r["items"])
    for it in r["items"]:
        assert "sut" in f"{it['title']} {it['subcategory']} {it['brand']}".lower()
        assert it["min_price"] <= it["max_price"] and 3 <= it["offers_count"] <= 10
        assert it["category_uz"] and it["image"].startswith("/consumer/img/")
    assert len(client.get("/consumer/search", params={"limit": 100000}).json()["items"]) == 100
    assert client.get("/consumer/search", params={"q": "zzzz-yoq"}).json()["items"] == []
    only = client.get("/consumer/search", params={"category": "medicine", "limit": 100}).json()["items"]
    assert only and all(i["category"] == "medicine" for i in only)


def test_product_offers_sorted_with_badges():
    r = client.get(f"/consumer/products/{HERO_ID}/offers").json()
    prices = [o["price"] for o in r["offers"]]
    assert prices == sorted(prices)
    badges = [b for o in r["offers"] for b in o["badges"]]
    assert sorted(badges) == ["best_quality", "best_value", "cheapest"]
    assert "cheapest" in r["offers"][0]["badges"]
    assert {o["promo_verdict"] for o in r["offers"]} <= {"none", "real", "suspicious", "fake"}
    assert all(o["stock_left"] is None and o["installment"] is None for o in r["offers"])   # bazada bunday ma'lumot yo'q


def test_demo_product_tells_the_whole_story():
    """p0035: haqiqiy aksiya, soxta aksiya va yuqori narx — bitta tovarda (Xaridor ilovasining demo kartasi)."""
    offers = client.get(f"/consumer/products/{HERO_ID}/offers").json()["offers"]
    verdicts = {o["promo_verdict"] for o in offers}
    assert {"real", "fake", "none"} <= verdicts
    assert any(f["code"] == "PRICE_GOUGING" for o in offers for f in o["flags"])
    fake = next(o for o in offers if o["promo_verdict"] == "fake")
    assert any(f["code"] == "FAKE_DISCOUNT" and f["text"] for f in fake["flags"])


def test_consumer_and_regulator_agree():
    """Bitta baza: har bir FAKE_DISCOUNT buzilishi Xaridorda 'fake' verdikt va shu ogohlantirish bilan chiqadi."""
    fakes = [v for v in D()["violations"] if v["kind"] == "FAKE_DISCOUNT"]
    assert fakes
    for v in fakes[:15]:
        offers = client.get(f"/consumer/products/{v['product_id']}/offers").json()["offers"]
        o = next(o for o in offers if o["store"]["id"] == v["store_id"])
        assert o["promo_verdict"] == "fake"
        assert any(f["code"] == "FAKE_DISCOUNT" and f["text"] == v["summary_uz"] for f in o["flags"])
        assert o["price"] == D()["offers"][f"{v['product_id']}|{v['store_id']}"]["prices"][-1]


def test_unknown_product_404():
    assert client.get("/consumer/products/p9999/offers").status_code == 404
    assert client.get("/consumer/products/p9999/history").status_code == 404


def test_history_daily_points_and_30d_min():
    r = client.get(f"/consumer/products/{HERO_ID}/history").json()
    assert r["series"]
    for s in r["series"]:
        assert len(s["points"]) == 31 and s["points"][0]["date"] < s["points"][-1]["date"]
        assert s["min_30d"] <= min(p["price"] for p in s["points"])
    cur = D()["offers"][f"{HERO_ID}|{r['series'][0]['store']['id']}"]
    assert r["series"][0]["points"][-1]["price"] == cur["prices"][-1]


def test_deals_contain_only_real_promos():
    r = client.get("/consumer/deals", params={"limit": 100}).json()
    assert r["total"] > 0
    fakes = {(v["product_id"], v["store_id"]) for v in D()["violations"] if v["kind"] == "FAKE_DISCOUNT"}
    for it in r["items"]:
        pid, sid = it["offer_id"].split("|")
        assert (pid, sid) not in fakes and it["old_price"] > it["price"]
    pcts = [it["discount_pct"] for it in r["items"]]
    assert pcts == sorted(pcts, reverse=True)


def test_existing_endpoints_still_work():
    assert client.get("/health").status_code == 200
    assert client.get("/demo/products").status_code == 200
