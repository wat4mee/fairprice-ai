import copy
import json
from pathlib import Path

import pytest

from backend.app.protocol import build_chart, render_html, render_protocol

MOCKS = Path(__file__).resolve().parents[1] / "backend" / "mocks"
CASE = json.loads((MOCKS / "check_example.json").read_text())
HISTORY = json.loads((MOCKS / "history_example.json").read_text())
SHA = "a" * 64


def _weasyprint_ok() -> bool:
    # На машине без pango WeasyPrint падает с OSError при импорте — тогда PDF-тесты пропускаем.
    try:
        import weasyprint  # noqa: F401
    except (ImportError, OSError):
        return False
    return True


def test_html_has_all_fields():
    html = render_html(CASE, HISTORY, SHA)
    for needle in ["c_1", "12 399 000", "18 500 000", "MAXPOWER", "13 886 880", "1 487 880",
                   "VMQ № 75", "PQ-294", SHA, "Imzo", "Kuzatildi", "NAMUNA", CASE["product"]["url"]]:
        assert needle in html, needle


def test_empty_market_and_no_seller():
    case = copy.deepcopy(CASE)
    case["seller"] = None
    case["market"] = None
    case["reasons"] = []
    case.pop("_note")
    html = render_html(case, [], "")
    assert "aniqlanmadi" in html and "Maʼlumot yoʻq" in html and "NAMUNA" not in html


def test_chart_one_point_and_many():
    one = build_chart(HISTORY, 18_500_000)
    assert one["n"] == 1 and len(one["points"].split()) == 2
    many = build_chart([{"ts": f"2026-12-02T{h:02d}:00:00", "price": 100 + h} for h in range(5)], None)
    assert many["n"] == 5 and many["y_old"] is None
    assert build_chart([], 1) is None


@pytest.mark.skipif(not _weasyprint_ok(), reason="WeasyPrint/pango не установлен")
def test_pdf_bytes():
    pdf = render_protocol(CASE, HISTORY, SHA)
    assert pdf.startswith(b"%PDF")
    case = copy.deepcopy(CASE)
    case["seller"], case["market"] = None, None
    assert render_protocol(case, [], SHA).startswith(b"%PDF")


@pytest.mark.skipif(not _weasyprint_ok(), reason="нет pango/weasyprint в системе")
def test_protocol_endpoint_mock_mode(monkeypatch):
    monkeypatch.setenv("MOCK_MODE", "1")
    import importlib

    import backend.app.main as main
    importlib.reload(main)
    from fastapi.testclient import TestClient

    r = TestClient(main.app).get("/cases/c_1/protocol.pdf")
    assert r.status_code == 200
    assert r.headers["content-type"] == "application/pdf"
    assert r.content.startswith(b"%PDF")
