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
                if r.get("store", "uzum") == "uzum" and r.get("status") in ("NORMAL", "SIGNAL", "FACT")
            ])
        raise AssertionError(f"Unexpected SQL: {q}")

    def close(self):
        return None


def test_compute_fair_index_formula_and_filters():
    rows = [
        # smartphones: 1 NORMAL, 1 FACT (с old) -> 50.0%
        {"category": "smartphones", "status": "NORMAL", "prices": {"current": 100, "old": 120}},
        {"category": "smartphones", "status": "FACT", "prices": {"current": 100, "old": 150}},
        # без зачёркнутой цены — не учитывается
        {"category": "smartphones", "status": "NORMAL", "prices": {"current": 100, "old": None}},
        {"category": "smartphones", "status": "NORMAL", "prices": {"current": 100, "old": 0}},
        # INSUFFICIENT_DATA — не учитывается
        {"category": "smartphones", "status": "INSUFFICIENT_DATA", "prices": {"current": 100, "old": 130}},
        # laptops: 2 NORMAL, 1 SIGNAL -> 66.7%
        {"category": "laptops", "status": "NORMAL", "prices": {"current": 500, "old": 600}},
        {"category": "laptops", "status": "NORMAL", "prices": {"current": 500, "old": 600}},
        {"category": "laptops", "status": "SIGNAL", "prices": {"current": 500, "old": 700}},
    ]
    res = compute_fair_index(rows)
    # Всего учтено: 3 NORMAL из 5 -> 60.0
    assert res["score"] == 60.0
    assert "100 * NORMAL / (NORMAL + SIGNAL + FACT)" in res["formula"]
    assert res["by_category"] == [
        {"category": "laptops", "score": 66.7, "cases": 3},
        {"category": "smartphones", "score": 50.0, "cases": 2},
    ]


def test_compute_fair_index_empty():
    res = compute_fair_index([])
    assert res["score"] == 0.0
    assert res["by_category"] == []
    assert "INSUFFICIENT_DATA" in res["formula"]


def test_http_get_index(monkeypatch):
    rows = [
        {"store": "uzum", "category": "smartphones", "status": "NORMAL", "prices": {"current": 100, "old": 120}},
        {"store": "uzum", "category": "smartphones", "status": "SIGNAL", "prices": {"current": 100, "old": 150}},
        {"store": "uzum", "category": "smartphones", "status": "INSUFFICIENT_DATA", "prices": {"current": 100, "old": 150}},
        {"store": "asaxiy", "category": "smartphones", "status": "NORMAL", "prices": {"current": 100, "old": 120}},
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
    assert "formula" in body
