"""Интеграционные тесты маршрута /regulator для A3-кабинета инспектора на базе origin/main."""
import base64
from pathlib import Path
from datetime import datetime, timedelta
import re

import pytest
from fastapi.testclient import TestClient

from backend.app.inspector_auth import MIN_PBKDF2_ITERATIONS, hash_password
from backend.app.main import app

_AUTH_HEADER = {"Authorization": "Basic " + base64.b64encode(b"inspector:test-pass").decode("ascii")}
client = TestClient(app, headers=_AUTH_HEADER)


@pytest.fixture(autouse=True)
def _inspector_auth(monkeypatch):
    monkeypatch.setenv("INSPECTOR_AUTH_USER", "inspector")
    monkeypatch.setenv(
        "INSPECTOR_AUTH_PASSWORD_HASH",
        hash_password("test-pass", iterations=MIN_PBKDF2_ITERATIONS, salt="testregsalty01"),
    )
    monkeypatch.delenv("INSPECTOR_AUTH_PASSWORD", raising=False)


def test_domain_root_opens_the_storefront():
    """Домен ведёт на витрину (/app/), а не на кабинет инспектора и не на страницу выбора."""
    built = (Path(__file__).resolve().parents[1] / "frontend/consumer-app/dist/index.html").exists()
    resp = client.get("/", follow_redirects=False)
    if built:
        assert resp.status_code == 307 and resp.headers["location"] == "/app/"
    else:
        assert resp.status_code == 200 and 'href="/app/"' in resp.text
    assert client.get("/", follow_redirects=True).status_code == 200


def test_regulator_serves_a3_built_assets_and_subroutes():
    for root_path in ("/regulator", "/regulator/"):
        resp = client.get(root_path)
        assert resp.status_code == 200
        assert "/regulator/assets/" in resp.text

    html = client.get("/regulator/").text
    assets = re.findall(r'(/regulator/assets/[^"\']+)', html)
    assert len(assets) >= 2
    for asset_url in assets:
        asset_resp = client.get(asset_url)
        assert asset_resp.status_code == 200
        assert len(asset_resp.content) > 0

    for subroute in (
        "/regulator/cases",
        "/regulator/messages",
        "/regulator/messages/s01",
        "/regulator/overview",
        "/regulator/commissions",
        "/regulator/stores",
        "/regulator/ai-quality",
    ):
        sub_resp = client.get(subroute)
        assert sub_resp.status_code == 200
        assert "/regulator/assets/" in sub_resp.text


def test_regulator_legacy_and_404_guards():
    assert client.get("/regulator/analytics.html").status_code == 404   # eski sahifa o'chirilgan: Qo'mita = faqat inspektor kabineti
    assert client.get("/regulator/assets/does-not-exist.js").status_code == 404
    assert client.get("/regulator/../../.env").status_code == 404
    built_app = (Path(__file__).resolve().parents[1] / "frontend/consumer-app/dist/index.html").exists()
    r_consumer = client.get("/consumer/", follow_redirects=False)
    if built_app:
        assert r_consumer.status_code == 307 and r_consumer.headers["location"] == "/app/"
    else:
        assert r_consumer.status_code == 200
    assert client.get("/consumer/", follow_redirects=True).status_code == 200
    assert client.get("/panel/").status_code == 404
    assert client.get("/metrics").status_code == 404
    assert client.get("/cases").status_code == 404


def test_notices_compatible_fields_and_48h_boundary():
    notices = client.get("/demo/notices").json()
    assert len(notices) > 0
    assert all("category" in n and "sender_type" in n and "lead_hours" in n and "unread" in n for n in notices)

    now = datetime.fromisoformat(client.get("/demo/meta").json()["now"].replace("Z", "+00:00"))
    exact_48 = client.post(
        "/demo/notices",
        json={
            "kind": "COMMISSION",
            "store_id": "s02",
            "old": 11.0,
            "new": 12.5,
            "reason": "48:00 check",
            "category": "Oziq-ovqat",
            "effective_at": (now + timedelta(hours=48)).isoformat(),
        },
    )
    assert exact_48.status_code == 200
    d_exact = exact_48.json()
    assert d_exact["status"] == "PENDING"
    assert d_exact["lead_hours"] == 48.0

    late_4759 = client.post(
        "/demo/notices",
        json={
            "kind": "COMMISSION",
            "store_id": "s02",
            "old": 11.0,
            "new": 12.5,
            "reason": "47:59 check",
            "category": "Oziq-ovqat",
            "effective_at": (now + timedelta(hours=47, minutes=59)).isoformat(),
        },
    )
    assert late_4759.status_code == 200
    d_late = late_4759.json()
    assert d_late["status"] == "SUSPICIOUS"
    assert d_late["lead_hours"] < 48.0
