"""Barqarorlik: SPA fallback, GZip, kengaytirilgan /health, kutilmagan xatolar JSON bo'lib qaytadi."""
from fastapi import FastAPI
from fastapi.testclient import TestClient

from backend.app import consumer
from backend.app.main import SPAStaticFiles, app

client = TestClient(app)


def test_spa_fallback_serves_index_for_client_routes_only(tmp_path):
    (tmp_path / "assets").mkdir()
    (tmp_path / "index.html").write_text("<html>spa</html>", encoding="utf-8")
    (tmp_path / "assets" / "a.js").write_text("console.log(1)", encoding="utf-8")
    mini = FastAPI()
    mini.mount("/app", SPAStaticFiles(directory=tmp_path, html=True), name="app")
    c = TestClient(mini)
    assert "spa" in c.get("/app/").text
    assert "spa" in c.get("/app/product/p0027").text                 # klient marshruti -> index.html
    assert "spa" in c.get("/app/search").text
    assert c.get("/app/assets/a.js").text == "console.log(1)"
    assert c.get("/app/assets/yoq.js").status_code == 404            # yo'q fayl index.html bilan almashtirilmaydi


def test_responses_are_gzipped():
    raw = client.get("/demo/products", headers={"accept-encoding": "identity"})
    gz = client.get("/demo/products", headers={"accept-encoding": "gzip"})
    assert gz.headers.get("content-encoding") == "gzip" and raw.headers.get("content-encoding") is None
    assert gz.json() == raw.json()
    assert len(raw.content) > 3 * int(gz.headers["content-length"])


def test_health_reports_state():
    h = client.get("/health").json()
    assert h["ok"] is True and h["source"] == "demo"
    assert set(h) >= {"ready", "warmup_s", "data", "app", "uptime_s", "time"}


def test_warm_up_fills_health_data():
    from backend.app import main

    main._warm_up()
    h = client.get("/health").json()
    assert h["ready"] is True and h["data"]["products"] == 420 and h["data"]["offers"] > 1800


def test_unhandled_error_is_json_not_html(monkeypatch):
    def boom():
        raise RuntimeError("test")

    monkeypatch.setattr(consumer, "_ix", boom)
    r = TestClient(app, raise_server_exceptions=False).get("/consumer/categories")
    assert r.status_code == 500 and r.headers["content-type"].startswith("application/json")
    assert "detail" in r.json()


def test_bad_params_do_not_crash():
    assert client.get("/consumer/search", params={"limit": -5}).status_code == 200
    assert client.get("/consumer/search", params={"limit": "abc"}).status_code == 422
    assert client.get("/consumer/search", params={"q": "x" * 5000}).json()["items"] == []
    assert client.get("/consumer/products/%00/offers").status_code == 404


def test_old_consumer_page_redirects_to_app_when_built():
    """Eski /consumer/ sahifasi yangi /app/ ga yo'naltiriladi (build bo'lsa); rasmlar va API ishlaydi."""
    from pathlib import Path
    from fastapi.testclient import TestClient
    from backend.app.main import app
    c = TestClient(app)
    built = (Path(__file__).resolve().parents[1] / "frontend/consumer-app/dist/index.html").exists()
    r = c.get("/consumer/", follow_redirects=False)
    if built:
        assert r.status_code == 307 and r.headers["location"] == "/app/"
    else:
        assert r.status_code == 200
    assert c.get("/consumer/categories").status_code == 200
