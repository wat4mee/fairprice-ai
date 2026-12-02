"""Демо-платформа: сценарии генератора и /demo/* API."""
from fastapi.testclient import TestClient

from backend.app import main as app_main
from demodata.generate import build

client = TestClient(app_main.app)


def test_generator_is_deterministic():
    a, b = build(), build()
    assert a["offers"]["yog|demo_bozor"]["prices"] == b["offers"]["yog|demo_bozor"]["prices"]
    assert [v["kind"] for v in a["violations"]] == [v["kind"] for v in b["violations"]]


def test_scenarios_are_detected():
    d = build()
    kinds = {v["kind"] for v in d["violations"]}
    assert {"FAKE_DISCOUNT", "NO_NOTICE_INCREASE", "NOTICE_TOO_LATE", "SYNC_INCREASE", "PRICE_ANOMALY",
            "NO_NOTICE_COMMISSION"} <= kinds
    assert d["offers"]["yog|demo_bozor"]["verdict"]["status"] == "FACT"
    assert d["offers"]["tuxum|demo_market"]["verdict"]["status"] == "NORMAL"   # честная скидка
    status = {n["id"]: n["status"] for n in d["notices"]}
    assert status["n_1"] == "APPROVED" and status["n_2"] == "SUSPICIOUS"       # вовремя / поздно
    assert all(o["verdict"]["coverage"] is None or o["verdict"]["coverage"]["days_observed"] == 30.0
               for o in d["offers"].values())


def test_every_record_marked_demo():
    d = build()
    assert d["source"] == "demo"
    assert all(v["source"] == "demo" for v in d["violations"])
    assert all(n["source"] == "demo" for n in d["notices"])


def test_api_products_and_basket():
    r = client.get("/demo/products").json()
    assert len(r) == 10 and all(p["source"] == "demo" for p in r)
    yog = next(p for p in r if p["id"] == "yog")
    assert yog["cheapest"]["store_id"] == "demo_online"
    assert any(o["badge"] == "FAKE_DISCOUNT" for o in yog["offers"])
    one = client.get("/demo/products/yog").json()
    assert len(one["offers"][0]["history"]) == 61
    b = client.get("/demo/basket", params={"items": "yog,un,shakar,guruch,sut,non"}).json()
    assert b["cheapest"]["store_id"] == "demo_online" and b["saving_vs_next"] > 0
    assert client.get("/demo/basket", params={"items": "nope"}).status_code == 404


def test_api_notices_flow():
    assert len(client.get("/demo/notices", params={"kind": "COMMISSION"}).json()) == 2
    late = client.post("/demo/notices", json={"kind": "PRICE", "store_id": "demo_online", "product_id": "un",
                                              "old": 16500, "new": 18000, "reason": "test",
                                              "effective_at": "2026-12-03T00:00:00Z"}).json()
    assert late["status"] == "SUSPICIOUS" and late["recommendation"]["action"] == "review"
    ok = client.post("/demo/notices", json={"kind": "PRICE", "store_id": "demo_online", "product_id": "un",
                                            "old": 16500, "new": 18000, "reason": "test"}).json()
    assert ok["status"] == "PENDING" and ok["hours_left"] == 48.0
    done = client.post(f"/demo/notices/{ok['id']}/review", json={"decision": "reject", "comment": "x"}).json()
    assert done["status"] == "REJECTED"
    assert client.post("/demo/notices", json={"kind": "PRICE", "store_id": "demo_online", "product_id": "zzz",
                                              "old": 1, "new": 2, "reason": "t"}).status_code == 400


def test_api_violations_cartels_index():
    assert any(v["kind"] == "FAKE_DISCOUNT" for v in client.get("/demo/violations").json())
    assert len(client.get("/demo/cartels").json()) == 1
    idx = client.get("/demo/index").json()
    assert 0 < idx["score"] < 100 and idx["source"] == "demo"
