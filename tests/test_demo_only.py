"""Режим DEMO_ONLY: реальные маршруты закрыты, демо и главная работают."""
import importlib

import pytest
from fastapi.testclient import TestClient


@pytest.fixture
def client(monkeypatch):
    monkeypatch.setenv("DEMO_ONLY", "1")
    import backend.app.main as m
    importlib.reload(m)
    yield TestClient(m.app)
    monkeypatch.delenv("DEMO_ONLY")
    importlib.reload(m)


@pytest.mark.parametrize("path", ["/uzum", "/panel/", "/cases", "/stats", "/metrics", "/index", "/sellers/uzum:x", "/docs", "/openapi.json"])
def test_real_routes_closed(client, path):
    assert client.get(path).status_code == 404


def test_check_closed(client):
    assert client.post("/check", json={"url": "https://uzum.uz/uz/product/x-1"}).status_code == 404


@pytest.mark.parametrize("path", ["/", "/health", "/demo/products", "/demo/violations", "/consumer/", "/regulator/"])
def test_demo_open(client, path):
    assert client.get(path).status_code == 200
