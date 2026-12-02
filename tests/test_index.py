from __future__ import annotations

import sys
import types
from fastapi.testclient import TestClient

from backend.app import main as app_main
from backend.app.main import compute_fair_index


class _FakeResult:
    def __init__(self, rows=None):
        self._rows = rows

    def fetchall(self):
        return self._rows if isinstance(self._rows, list) else []


class _FakeIndexConn:
    def __init__(self, rows):
        self._rows = rows

    def execute(self, sql: str, params=()):
        q = " ".join(sql.split())
        if "FROM cases c JOIN products p" in q:
            return _FakeResult([
                r for r in self._rows
                if r.get("store", "uzum") == "uzum"
            ])
        raise AssertionError(f"Unexpected SQL: {q}")

    def close(self):
        return None


OFF = {"memory_gb": 128, "offers": [{"price": 100}, {"price": 110}]}
MKT = {"matches": 5, "max": 120}


def test_compute_fair_index_market_based():
    rows = [
        # smartphones: old 115 <= 120*1.05 -> halol; old 200 -> soxta => 50.0
        {"category": "smartphones", "status": "INSUFFICIENT_DATA", "prices": {"current": 100, "old": 115}, "market": MKT},
        {"category": "smartphones", "status": "SIGNAL", "prices": {"current": 100, "old": 200}, "market": MKT},
        # без зачёркнутой цены / без рынка — не учитываются
        {"category": "smartphones", "status": "NORMAL", "prices": {"current": 100, "old": None}, "market": MKT},
        {"category": "smartphones", "status": "INSUFFICIENT_DATA", "prices": {"current": 100, "old": 130}},
        {"category": "smartphones", "status": "INSUFFICIENT_DATA", "prices": {"current": 100, "old": 130},
         "market": {"matches": 2, "max": 500}},
        # официальные цены (память известна): 115 <= 110*1.05=115.5 -> halol
        {"category": "laptops", "status": "INSUFFICIENT_DATA", "prices": {"current": 90, "old": 115}, "official_offers": OFF},
        # память неизвестна — официальные не учитываются
        {"category": "laptops", "status": "INSUFFICIENT_DATA", "prices": {"current": 90, "old": 300},
         "official_offers": {"memory_gb": None, "offers": [{"price": 100}]}},
    ]
    res = compute_fair_index(rows)
    assert res["score"] == 66.7 and res["cases"] == 3
    assert res["by_category"] == [
        {"category": "smartphones", "score": 50.0, "cases": 2},
        {"category": "laptops", "score": 100.0, "cases": 1},
    ]


def test_compute_fair_index_empty():
    res = compute_fair_index([])
    assert res["score"] is None and res["cases"] == 0 and res["by_category"] == []
    assert "Halol" in res["formula"]


def test_http_get_index(monkeypatch):
    rows = [
        {"store": "uzum", "category": "smartphones", "status": "INSUFFICIENT_DATA", "prices": {"current": 100, "old": 110}, "market": MKT},
        {"store": "uzum", "category": "smartphones", "status": "SIGNAL", "prices": {"current": 100, "old": 150}, "market": MKT},
        {"store": "asaxiy", "category": "smartphones", "status": "NORMAL", "prices": {"current": 100, "old": 120}, "market": MKT},
    ]
    conn = _FakeIndexConn(rows)
    fake_store = types.ModuleType("collector.store")
    fake_store.connect = lambda: conn
    monkeypatch.setattr(app_main, "MOCK_MODE", False)
    monkeypatch.setitem(sys.modules, "collector.store", fake_store)

    client = TestClient(app_main.app)
    resp = client.get("/index")
    assert resp.status_code == 200
    body = resp.json()
    assert body["score"] == 50.0
    assert body["by_category"] == [{"category": "smartphones", "score": 50.0, "cases": 2}]
