"""Тесты PDF-протокола для нарушений демо-платформы (/demo/violations/{vid}/protocol.pdf)."""
from __future__ import annotations

import html as html_lib

import pytest
from fastapi.testclient import TestClient

from backend.app import demo_protocol as dp
from backend.app.demo import D
from backend.app.main import app

DISCLAIMER = (
    "Namoyish ma'lumoti: sintetik, to'qima do'konlar. "
    "Bu hujjat yuridik kuchga ega emas. 48 soat qoidasi — taklif, amaldagi norma emas."
)


def _require_weasyprint() -> None:
    """Пропускает PDF-тесты в окружении без WeasyPrint или системной библиотеки pango."""
    pytest.importorskip("weasyprint")
    try:
        import weasyprint  # noqa: F401
    except OSError as exc:
        pytest.skip(f"WeasyPrint/pango mavjud emas: {exc}")


def test_html_renders_for_all_10_violations():
    violations = D()["violations"]
    assert len(violations) == 10

    for v in violations:
        raw_html = dp.render_demo_html(v["id"])
        text = html_lib.unescape(raw_html)
        assert v["id"] in text
        assert dp.KIND_UZ[v["kind"]] in text
        assert v["severity"] in text
        assert v["summary_uz"] in text
        assert v["recommendation"]["text"] in text
        assert "2026-12-02 12:00 UTC" in text
        assert "Imzo" in text
        assert DISCLAIMER in text


def test_v2_fake_discount_has_chart_and_clean_uzbek_evidence():
    raw_html = dp.render_demo_html("v_2")
    text = html_lib.unescape(raw_html)
    for needle in [
        "v_2",
        "Soxta chegirma",
        "FACT",
        "Demo Bozor",
        "Kungaboqar yog'i",
        "85 300 soʻm",
        "67 800 soʻm",
        "30 kunlik eng past narx",
        "<svg",
        "<polyline",
        DISCLAIMER,
    ]:
        assert needle in text, needle

    # Технические поля evidence не должны попадать в таблицу протокола.
    for technical_key in ["pre_discount_min_snapshot_ref", "pre_discount_min_snapshot_id", "price_kind", "sku_id"]:
        assert technical_key not in text


def test_commission_and_cartel_violations_without_single_offer_chart():
    # Нарушение по комиссии: product_id=None — не падает и не рисует график цены товара.
    v10 = next(v for v in D()["violations"] if v["product_id"] is None)
    html_comm = dp.render_demo_html(v10["id"])
    assert "Komissiya xabarnomasiz" in html_comm
    assert "Demo Mall" in html_comm
    assert "8.0%" in html_comm and "11.0%" in html_comm
    assert "<svg" not in html_comm
    assert DISCLAIMER in html_comm

    # Картельный сигнал: store_id=None — список магазинов из evidence, без графика одного магазина.
    v8 = next(v for v in D()["violations"] if v["kind"] == "SYNC_INCREASE")
    html_sync = dp.render_demo_html(v8["id"])
    assert "Kartel signali" in html_sync
    assert "Demo Hyper" in html_sync and "Demo Market" in html_sync and "Demo Online" in html_sync
    assert "<svg" not in html_sync


def test_demo_chart_edge_cases():
    assert dp.build_demo_chart([]) is None
    one = dp.build_demo_chart([{"ts": "2026-12-02T12:00:00Z", "price": 10000}])
    assert one is not None and one["n"] == 1 and len(one["points"].split()) == 2
    flat = dp.build_demo_chart([
        {"ts": "2026-11-02T12:00:00Z", "price": 10000},
        {"ts": "2026-12-02T12:00:00Z", "price": 10000},
    ], old_price=12000, pre_discount_min=10000, event_ts="2026-12-02T12:00:00Z")
    assert flat is not None and flat["y_old"] is not None and flat["event_dot"] is not None


def test_endpoint_404_and_pdf_headers(monkeypatch):
    client = TestClient(app)

    r_missing = client.get("/demo/violations/v_999/protocol.pdf")
    assert r_missing.status_code == 404

    # Проверяем роутинг и заголовки ответа даже без установленного WeasyPrint.
    monkeypatch.setattr(dp, "render_demo_protocol", lambda vid: b"%PDF-1.4\n%%EOF\n")
    r_ok = client.get("/demo/violations/v_2/protocol.pdf")
    assert r_ok.status_code == 200
    assert r_ok.headers["content-type"] == "application/pdf"
    assert 'filename="demo_protocol_v_2.pdf"' in r_ok.headers["content-disposition"]
    assert r_ok.content.startswith(b"%PDF")


def test_real_pdf_for_all_10_violations_including_commission():
    _require_weasyprint()
    client = TestClient(app)
    violations = D()["violations"]
    assert len(violations) == 10
    assert any(v["product_id"] is None for v in violations)

    for v in violations:
        pdf = dp.render_demo_protocol(v["id"])
        assert pdf.startswith(b"%PDF"), f"PDF не сгенерирован для {v['id']}"

    # Сквозная проверка эндпоинта для v_2 (с графиком) и комиссионного нарушения (product_id=None).
    v_comm = next(v for v in violations if v["product_id"] is None)
    for vid in ("v_2", v_comm["id"]):
        resp = client.get(f"/demo/violations/{vid}/protocol.pdf")
        assert resp.status_code == 200
        assert resp.headers["content-type"] == "application/pdf"
        assert resp.content.startswith(b"%PDF")
