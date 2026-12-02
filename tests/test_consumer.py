"""Iste'molchi API testlari (sintetik baza, xotirada)."""
from fastapi.testclient import TestClient

from backend.app.main import app
from ml.synth_adapter import get_data

client = TestClient(app)


def test_categories():
    r = client.get("/consumer/categories").json()
    assert [c["code"] for c in r] == ["food", "electronics", "medicine"]
    assert sum(c["products"] for c in r) == 420


def test_search_and_limit():
    r = client.get("/consumer/search", params={"q": "sut", "limit": 5}).json()
    assert r["note"].startswith("DEMO")
    assert 0 < len(r["items"]) <= 5 and r["total"] >= len(r["items"])
    for it in r["items"]:
        assert "sut" in it["title"].lower() or "sut" in it["subcategory"].lower()
        assert it["min_price"] <= it["max_price"] and 3 <= it["offers_count"] <= 10
    # limit chegaralanadi, bo'sh so'rov hamma narsani qaytaradi
    assert len(client.get("/consumer/search", params={"limit": 100000}).json()["items"]) == 100
    assert client.get("/consumer/search", params={"q": "zzzz-yoq"}).json()["items"] == []
    only = client.get("/consumer/search", params={"category": "medicine", "limit": 100}).json()["items"]
    assert only and all(i["category"] == "medicine" for i in only)


def test_product_offers_sorted_with_badges():
    pid = client.get("/consumer/search", params={"q": "sut"}).json()["items"][0]["id"]
    r = client.get(f"/consumer/products/{pid}/offers").json()
    prices = [o["price"] for o in r["offers"]]
    assert prices == sorted(prices)
    badges = [b for o in r["offers"] for b in o["badges"]]
    assert sorted(badges) == ["best_quality", "best_value", "cheapest"]
    assert "cheapest" in r["offers"][0]["badges"]
    assert {o["promo_verdict"] for o in r["offers"]} <= {"none", "real", "suspicious", "fake"}


def test_unknown_product_404():
    assert client.get("/consumer/products/p9999/offers").status_code == 404
    assert client.get("/consumer/products/p9999/history").status_code == 404


def test_history_has_60_days_and_30d_min():
    r = client.get("/consumer/products/p0001/history").json()
    assert r["series"]
    for s in r["series"]:
        assert len(s["points"]) == 60
        assert s["min_30d"] == min(p["price"] for p in s["points"][-30:])


def test_deals_contain_only_real_promos():
    d = get_data(42)
    r = client.get("/consumer/deals", params={"limit": 100}).json()
    assert r["total"] > 0
    for it in r["items"]:
        assert d.promo_verdict(it["offer_id"]) == "real"
        assert it["old_price"] > it["price"]
    pcts = [it["discount_pct"] for it in r["items"]]
    assert pcts == sorted(pcts, reverse=True)


def test_fake_promos_are_not_in_deals_and_are_flagged():
    d = get_data(42)
    fake = [o for o, t in d.truth.items() if t == "FAKE_DISCOUNT"]
    assert sum(d.promo_verdict(o) == "fake" for o in fake) == len(fake)      # bazaviy qoida hammasini ushlaydi
    deals = client.get("/consumer/deals", params={"limit": 100}).json()["items"]
    assert not {i["offer_id"] for i in deals} & set(fake)


def test_installment_shown_with_overpay():
    d = get_data(42)
    oid = next(o for o, t in d.truth.items() if t == "INSTALLMENT_MARKUP")
    pid = d.offers[oid]["product_id"]
    offer = next(o for o in client.get(f"/consumer/products/{pid}/offers").json()["offers"] if o["offer_id"] == oid)
    assert offer["installment"]["overpay_pct"] >= 7
    assert "INSTALLMENT_MARKUP" in [f["code"] for f in offer["flags"]]


def test_existing_endpoints_still_work():
    assert client.get("/health").status_code == 200
