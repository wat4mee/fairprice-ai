"""Iste'molchi API testlari: /consumer/* yagona demo bazasidan (demodata) oziqlanadi; tovarlar «oila»larga birlashgan."""
from fastapi.testclient import TestClient

from backend.app.demo import D
from backend.app.main import app
from demodata import i18n
from demodata.catalog import BASES
from demodata.generate import HERO_ID

client = TestClient(app)
LANGS = ("uz", "ru", "en")


def _search(**params):
    return client.get("/consumer/search", params=params).json()


def test_categories():
    r = client.get("/consumer/categories").json()
    assert [c["code"] for c in r] == ["food", "electronics", "medicine"]
    assert [c["products"] for c in r] == [150, 150, 120]
    assert sum(c["offers"] for c in r) == len(D()["offers"])
    assert sum(c["families"] for c in r) == 182                      # 420 ta tovar nom bo'yicha birlashgan (brendsiz)
    assert all(set(c["name"]) == set(LANGS) and all(c["name"].values()) for c in r)


def test_every_product_belongs_to_exactly_one_family():
    items = _search(limit=100)["items"]
    assert len(items) == 100 and _search(limit=100)["total"] == 182
    seen: set[str] = set()
    for it in items:
        ids = [v["id"] for v in it["variants"]]
        assert ids and not (set(ids) & seen)
        seen |= set(ids)
        # nom brendsiz (oddiy: «Sut»), qadoqlar har xil va kichigidan boshlab tartiblangan
        assert len({tuple(sorted(v["pack"].values())) for v in it["variants"]}) == len(ids)
        assert it["name"]["uz"] == it["base"]["uz"] and "«" not in it["name"]["uz"]
    assert max(len(i["variants"]) for i in items) <= 4


def test_translations_cover_the_whole_catalog():
    bases = {n for items in BASES.values() for _, n, *_ in items}
    subs = {s for items in BASES.values() for s, *_ in items}
    assert bases <= set(i18n.BASE) and subs <= set(i18n.SUBCATEGORY)
    for name in bases:
        uz, ru, en = i18n.BASE[name]
        assert uz and ru and en
    assert i18n.BASE["Sut"] == ("Sut", "Молоко", "Milk")
    assert i18n.pack_i18n("0,5 l") == {"uz": "0,5 l", "ru": "0,5 л", "en": "0.5 L"}
    assert i18n.pack_i18n("Yelka")["ru"] == "На плечо" and i18n.pack_i18n("128 GB")["en"] == "128 GB"
    cyr = [v[1] for v in i18n.BASE.values()]
    assert sum(any("а" <= c.lower() <= "я" or c == "ё" for c in s) for s in cyr) >= 80   # rus nomlari haqiqatan ruscha


def test_search_works_in_all_three_languages():
    uz = _search(q="sut", limit=100)
    ru = _search(q="молоко", limit=100)
    en = _search(q="milk", limit=100)
    assert ru["total"] == en["total"] >= 1                              # «молоко» va «milk» — bir xil tovarlar
    assert {i["id"] for i in ru["items"]} == {i["id"] for i in en["items"]}
    # o'zbekcha «sut» kategoriya nomiga («Sut mahsulotlari») ham mos keladi, shuning uchun to'plam kengroq
    assert {i["id"] for i in ru["items"]} <= {i["id"] for i in uz["items"]}
    first = en["items"][0]
    assert first["name"]["en"].startswith("Milk") and first["name"]["ru"].startswith("Молоко")
    assert _search(q="zzzz-yoq")["items"] == []
    only = _search(category="medicine", limit=100)["items"]
    assert only and all(i["category"]["code"] == "medicine" for i in only)
    assert len(_search(limit=100000)["items"]) == 100                  # limit chegaralanadi


def test_family_endpoint_accepts_family_or_variant_id():
    r = client.get(f"/consumer/families/{HERO_ID}").json()
    assert r["selected"] == HERO_ID and r["family"]["id"] == "shokolad"
    assert [v["id"] for v in r["variants"]][:2] == [HERO_ID, "p0013"]       # 90 g, 200 g
    by_family = client.get(f"/consumer/families/{r['family']['id']}").json()
    assert by_family["selected"] == r["variants"][0]["id"]
    assert client.get("/consumer/families/yoq-yoq").status_code == 404


def test_product_offers_sorted_with_badges_and_unit_prices():
    r = client.get(f"/consumer/products/{HERO_ID}/offers").json()
    assert r["family"]["id"] == "shokolad" and r["product"]["pack"]["ru"] == "90 г"
    prices = [o["price"] for o in r["offers"]]
    assert prices == sorted(prices)
    badges = [b for o in r["offers"] for b in o["badges"]]
    assert sorted(badges) == ["best_quality", "best_value", "cheapest"]
    o = r["offers"][0]
    assert o["unit_price"] == {"value": round(o["price"] / 0.09), "unit": "kg"}
    assert set(o["store"]["city"]) == set(LANGS)
    assert {x["promo_verdict"] for x in r["offers"]} <= {"none", "real", "suspicious", "fake"}


def test_installment_and_scarcity_layers():
    """E va F qatlamlari: ataylab joylangan rassrochka ustamasi va sun'iy tanqislik topiladi, halollari — yo'q."""
    gt = D()["ground_truth"]

    def offer(pid, sid):
        offers = client.get(f"/consumer/products/{pid}/offers").json()["offers"]
        return next(o for o in offers if o["store"]["id"] == sid)

    bad = next(g for g in gt if g["scenario"] == "installment_bad")
    o = offer(bad["product_id"], bad["store_id"])
    assert o["installment"]["overpay_pct"] > 7
    f = next(f for f in o["flags"] if f["code"] == "INSTALLMENT_MARKUP")
    assert f["params"]["months"] == o["installment"]["months"] and f["params"]["overpay_pct"] == o["installment"]["overpay_pct"]

    ok = next(g for g in gt if g["scenario"] == "installment_ok")
    o = offer(ok["product_id"], ok["store_id"])
    assert o["installment"] and o["installment"]["overpay_pct"] <= 1 and not o["flags"]

    sc = next(g for g in gt if g["scenario"] == "scarcity")
    o = offer(sc["product_id"], sc["store_id"])
    f = next(f for f in o["flags"] if f["code"] == "FAKE_SCARCITY")
    assert f["params"]["hours"] == 72 and o["stock_left"] == f["params"]["stock"] <= 10

    calm = next(g for g in gt if g["scenario"] == "stock_ok")                 # o'zgarmas, lekin katta qoldiq
    o = offer(calm["product_id"], calm["store_id"])
    assert o["stock_left"] > 10 and not any(f["code"] == "FAKE_SCARCITY" for f in o["flags"])


def test_non_food_has_no_unit_price():
    phone = next(i for i in _search(q="telefon", limit=5)["items"])
    offers = client.get(f"/consumer/products/{phone['variants'][0]['id']}/offers").json()["offers"]
    assert all(o["unit_price"] is None for o in offers)


def test_demo_product_tells_the_whole_story():
    """p0035: haqiqiy aksiya, soxta aksiya va yuqori narx — bitta tovarda (Xaridor ilovasining demo kartasi)."""
    offers = client.get(f"/consumer/products/{HERO_ID}/offers").json()["offers"]
    assert {"real", "fake", "none"} <= {o["promo_verdict"] for o in offers}
    gouge = next(f for o in offers for f in o["flags"] if f["code"] == "PRICE_GOUGING")
    assert gouge["params"]["deviation_pct"] > 25 and gouge["params"]["store"]
    fake = next(o for o in offers if o["promo_verdict"] == "fake")
    f = next(f for f in fake["flags"] if f["code"] == "FAKE_DISCOUNT")
    assert f["text"] and f["params"]["pre_discount_min"] > 0                  # ilova matnni o'z tilida yasaydi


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
    assert r["series"] and r["family"]["id"] == "shokolad"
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
        assert it["family"]["name"]["ru"] and it["product"]["pack"]["en"]
    pcts = [it["discount_pct"] for it in r["items"]]
    assert pcts == sorted(pcts, reverse=True)


def test_existing_endpoints_still_work():
    assert client.get("/health").status_code == 200
    assert client.get("/demo/products").status_code == 200


def test_eggs_and_bread_are_priced_per_piece_not_per_kg():
    """Яйца и хлеб покупают штуками: unit_price в dona (яйца — цена / число штук в упаковке), у техники единицы нет."""
    eggs = _search(q="tuxum", limit=5)["items"][0]
    assert eggs["name"]["uz"] == "Tuxum"
    for v in eggs["variants"]:
        pieces = int(v["pack"]["uz"].split()[0])
        assert v["unit"] == "dona" and v["qty"] == pieces
        assert v["unit_price"] == {"value": round(v["min_price"] / pieces), "unit": "dona"}
    bread = next(i for i in _search(q="non", limit=10)["items"] if i["name"]["uz"] == "Non")
    assert all(v["unit_price"] == {"value": v["min_price"], "unit": "dona"} for v in bread["variants"])   # одна буханка = одна штука
    phone = _search(q="telefon", limit=3)["items"][0]
    assert all(v["unit_price"] is None for v in phone["variants"])


def test_compare_endpoint_side_by_side_and_winners():
    milk = _search(q="sut", limit=5)["items"][0]["variants"]
    two = [v["id"] for v in milk[:2]]
    r = client.get("/consumer/compare", params={"ids": ",".join(two)}).json()
    assert [i["product_id"] for i in r["items"]] == two and r["same_category"] is True
    for i in r["items"]:
        assert i["min_price"] <= i["median_price"] <= i["max_price"] and i["offers_count"] >= 3 and i["cheapest_store"]["name"]
        assert set(i["verdicts"]) == {"real", "fake", "suspicious"}
    assert r["comparable_units"] is True and r["winners"]["unit_price"] in two
    cheaper = min(r["items"], key=lambda i: i["unit_price"]["value"])
    assert r["winners"]["unit_price"] == cheaper["product_id"]
    phone = _search(q="telefon", limit=3)["items"][0]["variants"][0]["id"]
    mixed = client.get("/consumer/compare", params={"ids": f"{two[0]},{phone}"}).json()
    assert mixed["same_category"] is False and mixed["winners"]["price"] is None and mixed["comparable_units"] is False
    assert client.get("/consumer/compare", params={"ids": ""}).status_code == 400
    assert client.get("/consumer/compare", params={"ids": "p9999"}).status_code == 404
    assert len(client.get("/consumer/compare", params={"ids": ",".join(["p0027", "p0013", "p0001", "p0002"])}).json()["items"]) == 3
