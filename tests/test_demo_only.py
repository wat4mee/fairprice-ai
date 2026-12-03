"""Реальная часть (Uzum) удалена: её маршрутов нет, публичное демо и защита закрытого кабинета работают."""
import base64

import pytest
from fastapi.testclient import TestClient

from backend.app.inspector_auth import MIN_PBKDF2_ITERATIONS, hash_password
from backend.app.main import app

client = TestClient(app)


@pytest.mark.parametrize("path", ["/uzum", "/panel/", "/cases", "/stats", "/metrics", "/sellers/uzum:x"])
def test_real_routes_are_gone(path):
    assert client.get(path).status_code == 404


def test_check_is_gone():
    assert client.post("/check", json={"url": "https://uzum.uz/uz/product/x-1"}).status_code in (404, 405)


@pytest.mark.parametrize("path", ["/", "/health", "/demo/products", "/demo/public-summary"])
def test_public_demo_open(path):
    assert client.get(path).status_code == 200


def test_public_consumer_redirect_contract():
    from pathlib import Path

    built = (Path(__file__).resolve().parents[1] / "frontend/consumer-app/dist/index.html").exists()
    r = client.get("/consumer/", follow_redirects=False)
    if built:
        assert r.status_code == 307 and r.headers["location"] == "/app/"
    else:
        assert r.status_code == 200
    assert client.get("/consumer/", follow_redirects=True).status_code == 200


@pytest.mark.parametrize("path", ["/demo/violations", "/regulator/"])
def test_closed_inspector_routes_require_auth(path, monkeypatch):
    monkeypatch.delenv("INSPECTOR_AUTH_USER", raising=False)
    monkeypatch.delenv("INSPECTOR_AUTH_PASSWORD_HASH", raising=False)
    monkeypatch.delenv("INSPECTOR_AUTH_PASSWORD", raising=False)
    assert client.get(path).status_code == 403

    monkeypatch.setenv("INSPECTOR_AUTH_USER", "inspector")
    monkeypatch.setenv("INSPECTOR_AUTH_PASSWORD_HASH", hash_password("secret-pw", iterations=MIN_PBKDF2_ITERATIONS, salt="demoonlysalt"))
    assert client.get(path).status_code == 401
    token = base64.b64encode(b"inspector:secret-pw").decode("ascii")
    assert client.get(path, headers={"Authorization": f"Basic {token}"}).status_code == 200
