"""Тесты валидации импорта прайс-листа (POST /demo/import/validate)."""
from __future__ import annotations

import copy

from fastapi.testclient import TestClient

from backend.app.demo import D
from backend.app.main import app

client = TestClient(app)


def test_valid_json_import_no_increase_and_no_mutation():
    d = D()
    before_offers = copy.deepcopy(d["offers"])
    before_notices = copy.deepcopy(d["notices"])

    cur_price = d["offers"]["non|demo_online"]["prices"][-1]
    resp = client.post(
        "/demo/import/validate",
        json={
            "store_id": "demo_online",
            "rows": [
                {"product_id": "non", "price": cur_price, "date": "2026-12-02"},
                {"product_id": "yog", "price": d["offers"]["yog|demo_online"]["prices"][-1], "date": "2026-12-02T12:00:00Z"},
            ],
        },
    )
    assert resp.status_code == 200
    body = resp.json()
    assert body["source"] == "demo"
    assert body["rows_total"] == 2
    assert body["rows_valid"] == 2
    assert body["errors"] == []
    assert body["increases"] == []
    # Состояние демо-набора не должно меняться.
    assert d["offers"] == before_offers
    assert d["notices"] == before_notices


def test_valid_csv_import_detects_no_notice_increase():
    d = D()
    old_un = d["offers"]["un|demo_online"]["prices"][-1]
    new_un = int(round(old_un * 1.15))
    old_non = d["offers"]["non|demo_online"]["prices"][-1]

    csv_body = (
        "store_id,product_id,price,date\n"
        f"demo_online,un,{new_un},2026-12-03\n"
        f"demo_online,non,{old_non},2026-12-03\n"
    )
    resp = client.post(
        "/demo/import/validate",
        content=csv_body,
        headers={"Content-Type": "text/csv"},
    )
    assert resp.status_code == 200
    body = resp.json()
    assert body["source"] == "demo"
    assert body["rows_total"] == 2
    assert body["rows_valid"] == 2
    assert body["errors"] == []
    assert len(body["increases"]) == 1
    inc = body["increases"][0]
    assert inc["product_id"] == "un"
    assert inc["old"] == old_un
    assert inc["new"] == new_un
    assert inc["pct"] >= 5.0
    assert inc["notice"] == "NO_NOTICE"


def test_increase_with_notice_ok_and_too_late(monkeypatch):
    d = D()
    # В демо-наборе есть уведомление n_3: demo_bozor + yog (подано 2026-12-01T19:00:00Z, на +8%).
    n3 = next(n for n in d["notices"] if n["store_id"] == "demo_bozor" and n["product_id"] == "yog")
    target_price = int(n3["new"])

    # К 4 декабря заявленное повышение уже вступило в силу: уведомление подано ровно за 48 ч.
    r_ok = client.post(
        "/demo/import/validate",
        json={
            "store_id": "demo_bozor",
            "rows": [{"product_id": "yog", "price": target_price, "date": "2026-12-04"}],
        },
    )
    assert r_ok.status_code == 200
    inc_ok = r_ok.json()["increases"]
    assert len(inc_ok) == 1
    assert inc_ok[0]["product_id"] == "yog"
    assert inc_ok[0]["notice"] == "OK"

    # Новая цена замечена до заявленного начала: это уведомление её ещё не покрывает.
    r_late = client.post(
        "/demo/import/validate",
        json={
            "store_id": "demo_bozor",
            "rows": [{"product_id": "yog", "price": target_price, "date": "2026-12-03"}],
        },
    )
    assert r_late.status_code == 200
    inc_late = r_late.json()["increases"]
    assert len(inc_late) == 1
    assert inc_late[0]["notice"] == "NO_NOTICE"

    from copy import deepcopy
    from backend.app import demo_import

    late_data = deepcopy(d)
    late_notice = next(n for n in late_data["notices"] if n["id"] == n3["id"])
    late_notice["submitted_at"] = "2026-12-02T19:00:00Z"  # За 24 ч до заявленного начала.
    monkeypatch.setattr(demo_import, "D", lambda: late_data)
    resp = client.post("/demo/import/validate", json={
        "store_id": "demo_bozor",
        "rows": [{"product_id": "yog", "price": target_price, "date": "2026-12-04"}],
    })
    assert resp.status_code == 200
    assert resp.json()["increases"][0]["notice"] == "TOO_LATE"


def test_invalid_rows_collected_in_errors_not_400():
    d = D()
    cur_non = d["offers"]["non|demo_online"]["prices"][-1]

    resp = client.post(
        "/demo/import/validate",
        json={
            "store_id": "demo_online",
            "rows": [
                {"product_id": "non", "price": cur_non, "date": "2026-12-02"},
                {"product_id": "unknown_prod", "price": 10000, "date": "2026-12-02"},
                {"store_id": "unknown_store", "product_id": "non", "price": 10000, "date": "2026-12-02"},
                {"product_id": "non", "price": -500, "date": "2026-12-02"},
                {"product_id": "non", "price": 12.5, "date": "2026-12-02"},
                {"product_id": "non", "price": 10000, "date": "not-a-date"},
                {"store_id": "demo_mini", "product_id": "non", "price": 5000, "date": "2026-12-02"},
            ],
        },
    )
    assert resp.status_code == 200
    body = resp.json()
    assert body["source"] == "demo"
    assert body["rows_total"] == 7
    assert body["rows_valid"] == 1
    assert len(body["errors"]) == 6
    assert [e["row"] for e in body["errors"]] == [2, 3, 4, 5, 6, 7]


def test_over_1000_rows_returns_413():
    rows = [{"product_id": "non", "price": 4800, "date": "2026-12-02"}] * 1001
    resp = client.post("/demo/import/validate", json={"store_id": "demo_online", "rows": rows})
    assert resp.status_code == 413

    # То же самое для CSV (1001 строка данных).
    csv_lines = ["store_id,product_id,price,date"] + ["demo_online,non,4800,2026-12-02"] * 1001
    resp_csv = client.post(
        "/demo/import/validate",
        content="\n".join(csv_lines),
        headers={"Content-Type": "text/csv"},
    )
    assert resp_csv.status_code == 413
