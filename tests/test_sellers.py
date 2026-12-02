from __future__ import annotations

import sys
import types
from fastapi.testclient import TestClient

from backend.app import main as app_main
from ml.build_cases import build
from ml.sellers import seller_stats


class _FakeResult:
    def __init__(self, rows=None):
        self._rows = rows

    def fetchone(self):
        if isinstance(self._rows, list):
            return self._rows[0] if self._rows else None
        return self._rows

    def fetchall(self):
        return self._rows if isinstance(self._rows, list) else []


class _FakeSellerConn:
    """In-memory имитация PostgreSQL для тестов продавца и build_cases."""

    def __init__(self, sellers=None, products=None, snapshots=None, cases=None):
        self.sellers = sellers or {}
        self.products = products or []
        self.snapshots = snapshots or []
        self.cases = cases or []

    def execute(self, sql: str, params=()):
        q = " ".join(sql.split())
        if q.startswith("SELECT on_platform_since FROM sellers WHERE id ="):
            s = self.sellers.get(params[0])
            return _FakeResult({"on_platform_since": s.get("on_platform_since")} if s else None)
        if q.startswith("SELECT id, store, name, on_platform_since FROM sellers WHERE id =") or q.startswith("SELECT id, name, on_platform_since FROM sellers WHERE id ="):
            s = self.sellers.get(params[0])
            return _FakeResult(dict(s) if s else None)
        if "SELECT DISTINCT ON (p.id) p.id, s.price, s.old_price FROM products p JOIN snapshots s" in q:
            sid = params[0]
            latest: dict[str, dict] = {}
            for p in self.products:
                if p.get("seller_id") != sid:
                    continue
                snaps = [s for s in self.snapshots if s["product_id"] == p["id"]]
                if snaps:
                    snaps.sort(key=lambda x: str(x["ts"]), reverse=True)
                    latest[p["id"]] = {"id": p["id"], "price": snaps[0]["price"], "old_price": snaps[0].get("old_price")}
            return _FakeResult(list(latest.values()))
        if q.startswith("SELECT c.id AS case_id, c.status, p.title, c.result_json->'prices' AS prices FROM cases c"):
            sid = params[0]
            prod_map = {p["id"]: p for p in self.products}
            rows = []
            for c in self.cases:
                p = prod_map.get(c["product_id"])
                if p and p.get("seller_id") == sid:
                    rj = c.get("result_json") or {}
                    rows.append({
                        "case_id": c["id"],
                        "status": c["status"],
                        "title": p["title"],
                        "prices": rj.get("prices"),
                    })
            return _FakeResult(rows)
        if q.startswith("SELECT p.id, p.title, p.store, p.url, p.category, p.seller_id FROM products p"):
            have_snaps = {s["product_id"] for s in self.snapshots}
            return _FakeResult([dict(p) for p in self.products if p.get("store") == "uzum" and p["id"] in have_snaps])
        if q.startswith("DELETE FROM cases"):
            return _FakeResult()
        if "FROM matches m" in q:
            return _FakeResult([])
        if q.startswith("SELECT id FROM cases WHERE product_id ="):
            pid = params[0]
            for c in self.cases:
                if c["product_id"] == pid:
                    return _FakeResult({"id": c["id"]})
            return _FakeResult(None)
        if q.startswith("SELECT COALESCE(MAX(") and "FROM cases" in q:
            return _FakeResult({"n": len(self.cases) + 1})
        if q.startswith("INSERT INTO cases"):
            cid, pid, status, reasons, cov, res = params
            rj = res.obj if hasattr(res, "obj") else res
            rec = {
                "id": cid,
                "product_id": pid,
                "status": status,
                "reasons_json": reasons.obj if hasattr(reasons, "obj") else reasons,
                "coverage_days": cov,
                "result_json": rj,
            }
            self.cases = [c for c in self.cases if c["id"] != cid] + [rec]
            return _FakeResult()
        if q.startswith("SELECT * FROM snapshots WHERE product_id ="):
            pid = params[0]
            return _FakeResult(sorted([dict(s) for s in self.snapshots if s["product_id"] == pid], key=lambda x: str(x["ts"])))
        raise AssertionError(f"Unexpected SQL: {q}")

    def close(self):
        return None


def test_seller_stats_empty_and_none():
    conn = _FakeSellerConn()
    assert seller_stats(conn, None) == {
        "products": 0,
        "discounted_share": 0.0,
        "same_ratio_share": 0.0,
        "median_discount_pct": None,
        "on_platform_since": None,
    }
    assert seller_stats(conn, "uzum:missing")["products"] == 0


def test_seller_stats_uses_latest_snapshot_and_same_ratio():
    sellers = {"uzum:s1": {"id": "uzum:s1", "store": "uzum", "name": "Shop1", "on_platform_since": "2025-01-10"}}
    products = [{"id": f"uzum:p{i}", "store": "uzum", "seller_id": "uzum:s1", "title": f"T{i}"} for i in range(10)]
    snapshots = []
    # 8 товаров: последний снимок со скидкой ~1.50 (±1%), 1 — без скидки (раньше была), 1 — другой коэффициент (2.0)
    for i in range(8):
        price = 100_000 + i * 1_000
        old_price = round(price * (1.50 + (0.004 if i % 2 == 0 else -0.004)))
        snapshots.append({"product_id": f"uzum:p{i}", "ts": "2026-12-01T10:00:00", "price": price, "old_price": old_price})
    snapshots.append({"product_id": "uzum:p8", "ts": "2026-12-01T08:00:00", "price": 100_000, "old_price": 150_000})
    snapshots.append({"product_id": "uzum:p8", "ts": "2026-12-01T10:00:00", "price": 100_000, "old_price": None})
    snapshots.append({"product_id": "uzum:p9", "ts": "2026-12-01T10:00:00", "price": 100_000, "old_price": 200_000})

    conn = _FakeSellerConn(sellers=sellers, products=products, snapshots=snapshots)
    st = seller_stats(conn, "uzum:s1")
    assert st["products"] == 10
    assert st["discounted_share"] == 0.9
    assert st["same_ratio_share"] == 0.8
    assert st["median_discount_pct"] == 33.5
    assert st["on_platform_since"] == "2025-01-10"


def test_build_cases_layer_c_threshold(monkeypatch):
    # < 10 товаров -> слой C не срабатывает; >= 10 -> срабатывает
    sellers = {
        "uzum:small": {"id": "uzum:small", "store": "uzum", "name": "Small", "on_platform_since": "2026-01-01"},
        "uzum:big": {"id": "uzum:big", "store": "uzum", "name": "Big", "on_platform_since": "2025-05-01"},
    }
    products = (
        [{"id": f"uzum:sp{i}", "store": "uzum", "url": f"u{i}", "title": f"SP{i}", "category": "other", "seller_id": "uzum:small"} for i in range(9)]
        + [{"id": f"uzum:bp{i}", "store": "uzum", "url": f"b{i}", "title": f"BP{i}", "category": "other", "seller_id": "uzum:big"} for i in range(10)]
    )
    snapshots = [
        {"product_id": p["id"], "ts": "2026-12-01T10:00:00", "price": 100_000, "old_price": 150_000, "raw_json": {}}
        for p in products
    ]
    conn = _FakeSellerConn(sellers=sellers, products=products, snapshots=snapshots)

    fake_store = types.ModuleType("collector.store")
    fake_store.connect = lambda: conn
    fake_store.get_snapshots = lambda _c, pid: [dict(s) for s in conn.snapshots if s["product_id"] == pid]
    monkeypatch.setitem(sys.modules, "collector.store", fake_store)

    build(conn)
    small_cases = [c for c in conn.cases if c["product_id"].startswith("uzum:sp")]
    big_cases = [c for c in conn.cases if c["product_id"].startswith("uzum:bp")]
    assert all(c["status"] == "INSUFFICIENT_DATA" for c in small_cases)
    assert all(c["status"] == "SIGNAL" for c in big_cases)
    codes = {r["code"] for r in big_cases[0]["reasons_json"]}
    assert {"SELLER_ALWAYS_DISCOUNT", "SELLER_SAME_MARKUP"} <= codes


def test_http_get_seller(monkeypatch):
    sellers = {"uzum:s1": {"id": "uzum:s1", "store": "uzum", "name": "Shop1", "on_platform_since": "2025-01-10"}}
    products = [{"id": "uzum:p1", "store": "uzum", "seller_id": "uzum:s1", "title": "Phone"}]
    snapshots = [{"product_id": "uzum:p1", "ts": "2026-12-01T10:00:00", "price": 100_000, "old_price": 150_000}]
    cases = [{"id": "c_1", "product_id": "uzum:p1", "status": "SIGNAL", "result_json": {"prices": {"current": 100_000, "old": 150_000}}}]
    conn = _FakeSellerConn(sellers=sellers, products=products, snapshots=snapshots, cases=cases)

    fake_store = types.ModuleType("collector.store")
    fake_store.connect = lambda: conn
    monkeypatch.setattr(app_main, "MOCK_MODE", False)
    monkeypatch.setitem(sys.modules, "collector.store", fake_store)

    client = TestClient(app_main.app)
    resp = client.get("/sellers/uzum:s1")
    assert resp.status_code == 200
    body = resp.json()
    assert body["seller"]["name"] == "Shop1"
    assert body["stats"]["products"] == 1
    assert body["stats"]["discounted_share"] == 1.0
    assert body["cases"] == [{"case_id": "c_1", "status": "SIGNAL", "title": "Phone", "prices": {"current": 100_000, "old": 150_000}}]

    assert client.get("/sellers/uzum:unknown").status_code == 404
