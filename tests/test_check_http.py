from __future__ import annotations

import json
import sys
import types
from pathlib import Path

from fastapi.testclient import TestClient

from backend.app import main as app_main
from collector.parsers import sha256_of

FIXTURES = Path(__file__).resolve().parent / "fixtures"


class _FakeResult:
    def __init__(self, rows: list[dict] | dict | None = None):
        self._rows = rows

    def fetchone(self):
        if isinstance(self._rows, list):
            return self._rows[0] if self._rows else None
        return self._rows

    def fetchall(self):
        return self._rows if isinstance(self._rows, list) else []


class _FakeConn:
    """In-memory имитация PostgreSQL строго по колонкам db/schema.sql."""

    def __init__(self):
        self.products: dict[str, dict] = {}
        self.snapshots: list[dict] = []
        self.cases: list[dict] = []
        self._next_snap_id = 1

    def execute(self, sql: str, params=()):
        q = " ".join(sql.split())
        if "FROM matches m" in q:
            return _FakeResult([])
        if q.startswith("SELECT count(*) AS n FROM cases"):
            return _FakeResult({"n": len(self.cases)})
        if q.startswith("SELECT COALESCE(MAX(") and "FROM cases" in q:  # следующий номер кейса (max+1)
            return _FakeResult({"n": len(self.cases) + 1})
        if q.startswith("SELECT title, store, url, category FROM products WHERE id ="):
            p = self.products[params[0]]
            return _FakeResult({
                "title": p["title"],
                "store": p["store"],
                "url": p["url"],
                "category": p.get("category"),
            })
        if q.startswith("INSERT INTO cases"):
            self.cases.append({
                "id": params[0],
                "product_id": params[1],
                "status": params[2],
                "reasons_json": params[3].obj if hasattr(params[3], "obj") else params[3],
                "coverage_days": params[4],
                "result_json": params[5].obj if hasattr(params[5], "obj") else params[5],
            })
            return _FakeResult()
        raise AssertionError(f"Unexpected SQL in test fake: {q}")

    def close(self) -> None:
        return None


def _install_io_stubs(monkeypatch, fixture: dict) -> _FakeConn:
    conn = _FakeConn()
    page = fixture["collected_page"]
    trusted = fixture.get("derive_trusted", False)

    # Инициализируем существующие снимки строго полями db/schema.sql (без неподключённых ML-полей).
    for row in fixture.get("existing_snapshots", []):
        snap_id = row.get("id", conn._next_snap_id)
        conn._next_snap_id = max(conn._next_snap_id, snap_id + 1)
        conn.snapshots.append({
            "id": snap_id,
            "product_id": None,  # привязывается к pid при upsert_product
            "ts": row["ts"],
            "price": row["price"],
            "old_price": row.get("old_price"),
            "card_price": row.get("card_price"),
            "installment_monthly": row.get("installment_monthly"),
            "installment_months": row.get("installment_months"),
            "stock_left": row.get("stock_left"),
            "in_carts": row.get("in_carts"),
            "source": row.get("source", "product_page"),
            "raw_json": row.get("raw_json", {}),
            "sha256": row.get("sha256", sha256_of(row.get("raw_json", {}))),
        })

    fake_browser = types.ModuleType("collector.browser")

    async def collect_product(_url: str) -> dict:
        return dict(page)

    fake_browser.collect_product = collect_product

    fake_store = types.ModuleType("collector.store")
    fake_store.connect = lambda: conn

    def upsert_product(_conn, p: dict, category: str | None = None, seller_id: str | None = None) -> None:
        conn.products[p["id"]] = {**p, "category": category, "seller_id": seller_id}
        for s in conn.snapshots:
            if s["product_id"] is None:
                s["product_id"] = p["id"]

    def insert_snapshot(_conn, product_id: str, s: dict, source: str) -> str:
        raw = s.get("raw") or {}
        digest = sha256_of(raw)
        snap_id = conn._next_snap_id
        conn._next_snap_id += 1
        conn.snapshots.append({
            "id": snap_id,
            "product_id": product_id,
            "ts": s["ts"],
            "price": s["price"],
            "old_price": s.get("old_price"),
            "card_price": s.get("card_price"),
            "installment_monthly": s.get("installment_monthly"),
            "installment_months": s.get("installment_months"),
            "stock_left": s.get("stock_left"),
            "in_carts": s.get("in_carts"),
            "source": source,
            "raw_json": raw,
            "sha256": digest,
        })
        if trusted:
            from ml.analyze import _parse_ts
            from ml.trusted import TERMS_CASH, derive_trusted_fields
            from collector.parsers import parse_product_url

            row = conn.snapshots[-1]
            seller_id = (s.get("seller") or {}).get("id")
            sku_id = parse_product_url(s["url"])[1]
            row.update(seller_id=seller_id, sku_id=sku_id, terms=TERMS_CASH)
            row.update(derive_trusted_fields(
                conn.snapshots[:-1], _parse_ts(s["ts"]), s["price"], s.get("old_price"), seller_id, sku_id,
            ))
        return digest

    def get_snapshots(_conn, product_id: str) -> list[dict]:
        return sorted(
            [dict(s) for s in conn.snapshots if s["product_id"] == product_id],
            key=lambda s: str(s["ts"]),
        )

    def upsert_seller(_conn, seller: dict) -> str:
        return seller["id"]

    fake_store.upsert_seller = upsert_seller
    fake_store.upsert_product = upsert_product
    fake_store.insert_snapshot = insert_snapshot
    fake_store.get_snapshots = get_snapshots

    fake_psycopg = types.ModuleType("psycopg")
    fake_psycopg_types = types.ModuleType("psycopg.types")
    fake_psycopg_json = types.ModuleType("psycopg.types.json")

    class Jsonb:
        def __init__(self, obj):
            self.obj = obj

    fake_psycopg_json.Jsonb = Jsonb
    fake_psycopg_types.json = fake_psycopg_json
    fake_psycopg.types = fake_psycopg_types

    monkeypatch.setattr(app_main, "MOCK_MODE", False)
    monkeypatch.setitem(sys.modules, "collector.browser", fake_browser)
    monkeypatch.setitem(sys.modules, "collector.store", fake_store)
    monkeypatch.setitem(sys.modules, "psycopg", fake_psycopg)
    monkeypatch.setitem(sys.modules, "psycopg.types", fake_psycopg_types)
    monkeypatch.setitem(sys.modules, "psycopg.types.json", fake_psycopg_json)
    return conn


def test_http_check_single_snapshot_iphone_returns_insufficient_and_e_info(monkeypatch):
    fixture = json.loads((FIXTURES / "check_single_snapshot_iphone.json").read_text(encoding="utf-8"))
    conn = _install_io_stubs(monkeypatch, fixture)

    client = TestClient(app_main.app)
    resp = client.post("/check", json={"url": fixture["request_url"]})
    assert resp.status_code == 200
    body = resp.json()

    assert body["case_id"] == "c_1"
    assert body["status"] == "INSUFFICIENT_DATA"
    assert body["coverage"]["D"]["reason"] == "UNKNOWN_OFFER"
    assert {k: v for k, v in body["coverage"].items() if k != "D"} == {"days_observed": 0.0, "days_required": 30, "snapshots": 1}
    assert body["market"] == {"min": None, "median": None, "max": None, "matches": 0}
    assert body["prices"] == {
        "current": 12_399_000,
        "old": 18_500_000,
        "card": None,
        "shown_discount_pct": 33,
    }
    assert len(body["reasons"]) == 1
    reason = body["reasons"][0]
    assert reason["layer"] == "E"
    assert reason["code"] == "INSTALLMENT_MARKUP"
    assert reason["severity"] == "INFO"
    assert reason["evidence"]["known_payments_sum"] == 13_886_880
    assert reason["evidence"]["overpay"] == 1_487_880
    assert reason["evidence"]["overpay_pct"] == 12.0
    assert reason["evidence"]["is_full_cost"] is False
    assert reason["evidence"]["terms_complete"] is False
    assert reason["evidence"]["affects_status"] is False
    assert body["summary_uz"].startswith("Xulosa uchun ma'lumot yetarli emas.")
    assert conn.cases[0]["status"] == "INSUFFICIENT_DATA"


def test_http_check_legacy_history_is_not_evidence(monkeypatch):
    fixture = json.loads((FIXTURES / "check_synthetic_historical_fact.json").read_text(encoding="utf-8"))
    _install_io_stubs(monkeypatch, fixture)

    client = TestClient(app_main.app)
    resp = client.post("/check", json={"url": fixture["request_url"]})
    assert resp.status_code == 200
    body = resp.json()

    # Исторический снимок до PR #7 не содержит доверенных полей; не дополняем его задним числом.
    assert body["status"] == "INSUFFICIENT_DATA"
    assert body["coverage"]["D"]["reason"] == "UNKNOWN_OFFER"
    assert {k: v for k, v in body["coverage"].items() if k != "D"} == {"days_observed": 17.0, "days_required": 30, "snapshots": 2}
    assert body["reasons"] == []


def test_http_check_mixed_current_handler_no_false_fact_from_e(monkeypatch):
    fixture = json.loads((FIXTURES / "check_synthetic_mixed_a_fact_e_info.json").read_text(encoding="utf-8"))
    _install_io_stubs(monkeypatch, fixture)

    client = TestClient(app_main.app)
    resp = client.post("/check", json={"url": fixture["request_url"]})
    assert resp.status_code == 200
    body = resp.json()

    assert body["coverage"]["D"]["reason"] == "UNKNOWN_OFFER"
    assert {k: v for k, v in body["coverage"].items() if k != "D"} == {"days_observed": 17.0, "days_required": 30, "snapshots": 2}
    # Без подтверждённых полей снимка слой E (INFO) не повышает статус до FACT.
    assert body["status"] == "INSUFFICIENT_DATA"
    assert len(body["reasons"]) == 1
    e_reason = body["reasons"][0]
    assert e_reason["layer"] == "E"
    assert e_reason["code"] == "INSTALLMENT_MARKUP"
    assert e_reason["severity"] == "INFO"
    assert e_reason["evidence"]["affects_status"] is False
    assert e_reason["evidence"]["known_payments_sum"] == 4_468_800
    assert e_reason["evidence"]["is_full_cost"] is False



def test_http_check_same_sku_twice_observes_transition(monkeypatch):
    fixture = json.loads((FIXTURES / "check_single_snapshot_iphone.json").read_text(encoding="utf-8"))
    fixture["derive_trusted"] = True
    page = fixture["collected_page"]
    page.update(ts="2026-12-02T08:30:00Z", seller={"id": "uzum:test", "name": "Test seller"},
                price=1000, old_price=None, shown_discount_pct=None,
                installment_monthly=None, installment_months=None)
    _install_io_stubs(monkeypatch, fixture)
    client = TestClient(app_main.app)
    request = {"url": fixture["request_url"], "discount_start_confirmed": True}
    first = client.post("/check", json=request)
    assert first.status_code == 200
    assert not any(r["code"] == "OLD_ABOVE_PRE_DISCOUNT_MIN" for r in first.json()["reasons"])
    page.update(ts="2026-12-02T09:30:00Z", price=950, old_price=1100)
    second = client.post("/check", json=request)
    assert second.status_code == 200
    result = second.json()
    reason, = result["reasons"]
    assert (result["status"], reason["code"]) == ("FACT", "OLD_ABOVE_PRE_DISCOUNT_MIN")
    assert reason["evidence"]["pre_discount_min_snapshot_id"] == "1"
    assert reason["evidence"]["pre_discount_min"] == 1000
    assert result["coverage"]["D"]["status"] == "INSUFFICIENT_DATA"

def _check_with_failure(monkeypatch, exc):
    fixture = json.loads((FIXTURES / "check_single_snapshot_iphone.json").read_text(encoding="utf-8"))
    _install_io_stubs(monkeypatch, fixture)

    async def boom(_url: str) -> dict:
        raise exc

    sys.modules["collector.browser"].collect_product = boom
    return TestClient(app_main.app).post("/check", json={"url": fixture["request_url"]})


def test_http_check_uzum_blocked_returns_fast_503(monkeypatch):
    from collector.parsers import UzumBlocked
    resp = _check_with_failure(monkeypatch, UzumBlocked("HTTP 403"))
    assert resp.status_code == 503
    assert "Uzum hozir bu serverdan ochilmayapti" in resp.json()["detail"]


def test_http_check_timeout_returns_504(monkeypatch):
    import asyncio
    monkeypatch.setattr(app_main, "CHECK_TIMEOUT_S", 0.05)

    async def slow(_url: str) -> dict:
        await asyncio.sleep(1)
        return {}

    fixture = json.loads((FIXTURES / "check_single_snapshot_iphone.json").read_text(encoding="utf-8"))
    _install_io_stubs(monkeypatch, fixture)
    sys.modules["collector.browser"].collect_product = slow
    resp = TestClient(app_main.app).post("/check", json={"url": fixture["request_url"]})
    assert resp.status_code == 504


def test_http_check_blocked_returns_cached_case(monkeypatch):
    # Uzum блокирует сервер, но товар уже есть в базе — отдаём последний анализ с пометкой source=cache
    from collector.parsers import UzumBlocked
    cached = {"case_id": "c_9", "status": "SIGNAL", "source": "cache", "cache_note": "bazadagi oxirgi tahlil"}
    monkeypatch.setattr(app_main, "_cached_case", lambda pid, sku: cached)
    resp = _check_with_failure(monkeypatch, UzumBlocked("HTTP 403"))
    assert resp.status_code == 200 and resp.json()["source"] == "cache"


def test_cached_case_lookup(monkeypatch):
    import types

    class _Res:
        def __init__(self, row): self.row = row
        def fetchone(self): return self.row

    class _Conn:
        def execute(self, sql, params=()):
            assert params[0] == "uzum:777" and params[1] == "123"
            return _Res({"result_json": {"case_id": "c_5", "status": "SIGNAL"}, "last_ts": "2026-12-02 10:00:00"})
        def close(self): pass

    fake = types.ModuleType("collector.store"); fake.connect = lambda: _Conn()
    monkeypatch.setitem(sys.modules, "collector.store", fake)
    res = app_main._cached_case("123", "777")
    assert res["case_id"] == "c_5" and res["source"] == "cache" and "2026-12-02 10:00" in res["cache_note"]
    assert app_main._cached_case(None, None) is None
