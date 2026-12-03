"""Тесты серверной защиты (deny-by-default HTTP Basic Auth) для /regulator и закрытых API."""
from __future__ import annotations

import base64

import pytest
from fastapi.testclient import TestClient

from backend.app import demo_protocol
from backend.app.demo import D
from backend.app.inspector_auth import MIN_PBKDF2_ITERATIONS, hash_password
from backend.app.main import app

client = TestClient(app)

TEST_USER = "inspector_test"
TEST_PASS = "Sup3r-T3st-Pass!"
TEST_HASH = hash_password(TEST_PASS, iterations=MIN_PBKDF2_ITERATIONS, salt="authtestsalt01")


def _basic(user: str, password: str) -> dict[str, str]:
    token = base64.b64encode(f"{user}:{password}".encode("utf-8")).decode("ascii")
    return {"Authorization": f"Basic {token}"}


@pytest.fixture(autouse=True)
def _clean_auth_env(monkeypatch):
    monkeypatch.delenv("INSPECTOR_AUTH_USER", raising=False)
    monkeypatch.delenv("INSPECTOR_AUTH_PASSWORD_HASH", raising=False)
    monkeypatch.delenv("INSPECTOR_AUTH_PASSWORD", raising=False)


def _public_paths() -> list[str]:
    pid = D()["products"][0][0]
    return [
        "/",
        "/health",
        "/app/",
        "/consumer/",
        "/consumer/categories",
        "/consumer/insights",
        "/consumer/search?q=sut",
        "/consumer/deals",
        "/demo/meta",
        "/demo/products",
        "/demo/public-summary",
        f"/demo/products/{pid}",
        f"/demo/basket?items={pid}",
    ]


def _closed_get_paths() -> list[str]:
    return [
        "/regulator",
        "/regulator/",
        "/regulator/cases",
        "/regulator/messages",
        "/demo/violations",
        "/demo/violations/v_2/protocol.pdf",
        "/demo/cartels",
        "/demo/notices",
        "/demo/notices/n_6",
        "/demo/commissions",
        "/demo/index",
    ]


def test_public_storefront_stays_open_when_unconfigured_and_configured(monkeypatch):
    for path in _public_paths():
        resp = client.get(path)
        assert resp.status_code == 200, f"{path} failed unconfigured: {resp.status_code}"

    monkeypatch.setenv("INSPECTOR_AUTH_USER", TEST_USER)
    monkeypatch.setenv("INSPECTOR_AUTH_PASSWORD_HASH", TEST_HASH)

    for path in _public_paths():
        resp = client.get(path)
        assert resp.status_code == 200, f"{path} failed configured: {resp.status_code}"


def test_fail_closed_403_when_auth_not_configured(monkeypatch):
    for path in _closed_get_paths():
        resp = client.get(path)
        assert resp.status_code == 403, f"expected 403 on GET {path}, got {resp.status_code}"
        assert resp.headers.get("cache-control") == "no-store"

    assert client.post("/demo/notices", json={"kind": "COMMISSION"}).status_code == 403
    assert client.post("/demo/notices/n_6/review", json={"decision": "confirm"}).status_code == 403
    assert client.post("/demo/import/validate", json={"store_id": "s01", "rows": []}).status_code == 403

    # Невалидный формат хэша также должен оставаться закрытым (403), без фолбэка.
    monkeypatch.setenv("INSPECTOR_AUTH_USER", TEST_USER)
    monkeypatch.setenv("INSPECTOR_AUTH_PASSWORD_HASH", "pbkdf2_sha256$100$short$nothex")
    assert client.get("/regulator/", headers=_basic(TEST_USER, TEST_PASS)).status_code == 403


def test_401_challenge_when_missing_or_invalid_credentials(monkeypatch):
    monkeypatch.setenv("INSPECTOR_AUTH_USER", TEST_USER)
    monkeypatch.setenv("INSPECTOR_AUTH_PASSWORD_HASH", TEST_HASH)

    bad_headers_list = [
        {},
        {"Authorization": "Bearer wrong-scheme"},
        {"Authorization": "Basic !!!invalid-base64!!!"},
        {"Authorization": "Basic " + base64.b64encode(b"nocolon").decode("ascii")},
        _basic("wrong_user", TEST_PASS),
        _basic(TEST_USER, "wrong_pass"),
    ]

    for hdrs in bad_headers_list:
        for path in _closed_get_paths():
            resp = client.get(path, headers=hdrs)
            assert resp.status_code == 401, f"expected 401 on GET {path} with {hdrs}, got {resp.status_code}"
            assert 'Basic realm="FairPrice Inspector"' in resp.headers.get("www-authenticate", "")
            assert resp.headers.get("cache-control") == "no-store"

        for post_path, body in (
            ("/demo/notices", {"kind": "COMMISSION"}),
            ("/demo/notices/n_6/review", {"decision": "confirm"}),
            ("/demo/import/validate", {"store_id": "s01", "rows": []}),
        ):
            resp = client.post(post_path, json=body, headers=hdrs)
            assert resp.status_code == 401
            assert 'Basic realm="FairPrice Inspector"' in resp.headers.get("www-authenticate", "")


def test_authorized_inspector_flow_with_pbkdf2_and_plain_fallback(monkeypatch):
    monkeypatch.setenv("INSPECTOR_AUTH_USER", TEST_USER)
    monkeypatch.setenv("INSPECTOR_AUTH_PASSWORD_HASH", TEST_HASH)
    monkeypatch.setattr(demo_protocol, "render_demo_protocol", lambda vid: b"%PDF-1.4\n%%EOF\n")

    hdrs = _basic(TEST_USER, TEST_PASS)
    for path in _closed_get_paths():
        resp = client.get(path, headers=hdrs)
        assert resp.status_code == 200, f"expected 200 on GET {path}, got {resp.status_code}"
        assert resp.headers.get("cache-control") == "private, no-store"

    val_resp = client.post("/demo/import/validate", json={"store_id": "s01", "rows": []}, headers=hdrs)
    assert val_resp.status_code == 200
    assert val_resp.headers.get("cache-control") == "private, no-store"

    created = client.post(
        "/demo/notices",
        json={
            "kind": "COMMISSION",
            "store_id": "s02",
            "old": 10.0,
            "new": 12.0,
            "reason": "auth test",
        },
        headers=hdrs,
    )
    assert created.status_code == 200
    nid = created.json()["id"]

    reviewed = client.post(
        f"/demo/notices/{nid}/review",
        json={"decision": "confirm", "comment": "ok"},
        headers=hdrs,
    )
    assert reviewed.status_code == 200
    assert reviewed.json()["status"] == "APPROVED"

    # Проверка INSPECTOR_AUTH_PASSWORD когда хэш не задан.
    monkeypatch.delenv("INSPECTOR_AUTH_PASSWORD_HASH")
    monkeypatch.setenv("INSPECTOR_AUTH_PASSWORD", "fallback-pass")
    assert client.get("/demo/index", headers=_basic(TEST_USER, "fallback-pass")).status_code == 200
    assert client.get("/demo/index", headers=hdrs).status_code == 401


def test_cors_and_public_consumer_redirect_and_assistant(monkeypatch):
    from pathlib import Path

    built = (Path(__file__).resolve().parents[1] / "frontend/consumer-app/dist/index.html").exists()
    r_redir = client.get("/consumer/", follow_redirects=False)
    if built:
        assert r_redir.status_code == 307 and r_redir.headers["location"] == "/app/"
    else:
        assert r_redir.status_code == 200
    assert client.get("/consumer/", follow_redirects=True).status_code == 200

    # PR #46 assistant остается публичным и не блокируется инспекторской защитой
    r_ast = client.post("/consumer/assistant", json={"message": "sut"})
    assert r_ast.status_code not in (401, 403)

    ok_get = client.options(
        "/consumer/categories",
        headers={
            "Origin": "https://fairprice.netlify.app",
            "Access-Control-Request-Method": "GET",
        },
    )
    assert ok_get.status_code == 200

    ok_post_assistant = client.options(
        "/consumer/assistant",
        headers={
            "Origin": "https://fairprice.netlify.app",
            "Access-Control-Request-Method": "POST",
        },
    )
    assert ok_post_assistant.status_code == 200
    assert ok_post_assistant.headers.get("access-control-allow-credentials") != "true"

    blocked_delete = client.options(
        "/demo/notices",
        headers={
            "Origin": "https://evil.example",
            "Access-Control-Request-Method": "DELETE",
        },
    )
    assert blocked_delete.status_code == 400
    assert client.post("/demo/notices", json={"kind": "COMMISSION"}).status_code == 403
    monkeypatch.setenv("INSPECTOR_AUTH_USER", TEST_USER)
    monkeypatch.setenv("INSPECTOR_AUTH_PASSWORD_HASH", TEST_HASH)
    assert client.post("/demo/notices", json={"kind": "COMMISSION"}).status_code == 401


def test_public_summary_excludes_private_fields_and_keeps_closed_apis_locked(monkeypatch):
    resp = client.get("/demo/public-summary")
    assert resp.status_code == 200
    data = resp.json()

    assert data["source"] == "demo"
    assert "sintetik" in data["note"].lower()
    assert set(data["index"]) == {"score", "offers"}
    assert data["violations_total"] > 0
    assert set(data["offer_severities"].values()) <= {"FACT", "SIGNAL"}
    assert len(data["recent_signals"]) == 6
    assert "notices" not in data and "reviews" not in data

    for item in data["recent_signals"]:
        assert set(item) == {"severity", "kind", "summary_uz"}

    # Закрытые API остаются закрытыми (403 без настроек, 401 без входа).
    for closed_path in ("/demo/violations", "/demo/index", "/demo/notices", "/regulator/"):
        assert client.get(closed_path).status_code == 403

    monkeypatch.setenv("INSPECTOR_AUTH_USER", TEST_USER)
    monkeypatch.setenv("INSPECTOR_AUTH_PASSWORD_HASH", TEST_HASH)
    assert client.get("/demo/public-summary").status_code == 200
    for closed_path in ("/demo/violations", "/demo/index", "/demo/notices", "/regulator/"):
        assert client.get(closed_path).status_code == 401


def test_open_demo_mode_is_explicit_opt_in(monkeypatch):
    """INSPECTOR_AUTH_DISABLED=1 открывает демо без логина; без флага по-прежнему 403 (deny-by-default)."""
    from fastapi.testclient import TestClient

    from backend.app.main import app

    for name in ("INSPECTOR_AUTH_USER", "INSPECTOR_AUTH_PASSWORD_HASH", "INSPECTOR_AUTH_PASSWORD", "INSPECTOR_AUTH_DISABLED"):
        monkeypatch.delenv(name, raising=False)
    anon = TestClient(app)
    assert anon.get("/demo/violations").status_code == 403
    monkeypatch.setenv("INSPECTOR_AUTH_DISABLED", "true")          # не "1" — не считается
    assert anon.get("/demo/violations").status_code == 403
    monkeypatch.setenv("INSPECTOR_AUTH_DISABLED", "1")
    assert anon.get("/demo/violations").status_code == 200
    assert anon.get("/regulator/").status_code == 200
