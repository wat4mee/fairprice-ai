"""Реальная часть (Uzum) удалена: её маршрутов нет, демо и главная работают."""
import pytest
from fastapi.testclient import TestClient

from backend.app.main import app

client = TestClient(app)


@pytest.mark.parametrize("path", ["/uzum", "/panel/", "/cases", "/stats", "/metrics", "/sellers/uzum:x"])
def test_real_routes_are_gone(path):
    assert client.get(path).status_code == 404


def test_check_is_gone():
    assert client.post("/check", json={"url": "https://uzum.uz/uz/product/x-1"}).status_code in (404, 405)


@pytest.mark.parametrize("path", ["/", "/health", "/demo/products", "/demo/violations", "/consumer/", "/regulator/"])
def test_demo_open(path):
    assert client.get(path).status_code == 200
