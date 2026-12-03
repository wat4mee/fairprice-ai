"""Правовой реестр, добавочный API и безопасная печать в PDF-шаблоне."""
from __future__ import annotations

from copy import deepcopy
from html import unescape
import json
from urllib.parse import urlparse

from fastapi.testclient import TestClient
import pytest

from backend.app import demo_protocol as dp
from backend.app.demo import D
from backend.app.legal import REGISTRY_PATH, legal_for
from backend.app.main import app

KINDS = (
    "FAKE_DISCOUNT", "NO_NOTICE_INCREASE", "NOTICE_TOO_LATE", "NO_NOTICE_COMMISSION",
    "PRICE_GOUGING", "PRICE_ANOMALY", "SYNC_INCREASE", "INSTALLMENT_MARKUP", "FAKE_SCARCITY",
)
PROPOSALS = ("NO_NOTICE_INCREASE", "NOTICE_TOO_LATE", "NO_NOTICE_COMMISSION")


@pytest.mark.parametrize("kind", KINDS)
def test_each_kind_has_registered_basis_and_official_links(kind):
    stored = json.loads(REGISTRY_PATH.read_text(encoding="utf-8"))
    entries = legal_for(kind)
    assert entries and entries == stored[kind]
    for entry in entries:
        url = urlparse(entry["lex_url"])
        assert url.scheme == "https" and url.hostname == "lex.uz"
        assert entry["definition_uz"] and entry["act"]
        assert entry["status"] in {"fact_basis", "signal_basis", "proposal"}
        if entry["quote_uz"]:
            assert entry["quote_uz"] in [item["quote_uz"] for item in stored[kind]]


@pytest.mark.parametrize("kind", PROPOSALS)
def test_notice_proposals_do_not_claim_an_article_or_quote(kind):
    for entry in legal_for(kind):
        assert entry["status"] == "proposal"
        assert entry["article"] is None
        assert entry["quote_uz"] is None
        assert entry["act_no"] is None and entry["date"] is None


def test_legal_results_cannot_mutate_registry_and_unknown_kind_is_explicit():
    expected = legal_for("FAKE_DISCOUNT")
    changed = legal_for("FAKE_DISCOUNT")
    changed[0]["definition_uz"] = "changed"
    if "definition_i18n" in changed[0]:
        changed[0]["definition_i18n"]["uz"] = "changed"
    assert legal_for("FAKE_DISCOUNT") == expected
    fallback = legal_for("FUTURE_UNKNOWN_KIND")[0]
    assert fallback["status"] == "proposal"
    assert fallback["article"] is None and fallback["quote_uz"] is None
    assert "topilmadi" in fallback["definition_uz"]


def test_legal_scope_exceptions_cannot_be_lost():
    """Регрессия границ нормы: детектор не заменяет юридическую квалификацию."""
    discount = legal_for("FAKE_DISCOUNT")[0]
    for text in (discount["quote_uz"], discount["definition_uz"]):
        assert "qishloq xoʻjaligi" in text.lower() and "mustasno" in text
    for kind in ("PRICE_GOUGING", "PRICE_ANOMALY"):
        basis = legal_for(kind)[0]
        assert basis["status"] == "signal_basis"
        assert "ustun mavqe" in basis["definition_uz"]
        assert "isbotlamaydi" in basis["definition_uz"]
    anomaly = legal_for("PRICE_ANOMALY")[0]["definition_uz"]
    assert "past narx" in anomaly and "bevosita huquqiy asos emas" in anomaly
    installment = legal_for("INSTALLMENT_MARKUP")[0]
    assert installment["status"] == "signal_basis"
    assert "ustamasining oʻzi qonun buzilishi emas" in installment["definition_uz"]


def test_api_adds_registry_entries_without_changing_existing_fields(monkeypatch):
    monkeypatch.setenv("INSPECTOR_AUTH_DISABLED", "1")
    original = deepcopy(D()["violations"])
    client = TestClient(app)
    response = client.get("/demo/violations")
    assert response.status_code == 200
    by_id = {row["id"]: row for row in response.json()}
    assert len(by_id) == len(original)
    for before in original:
        after = by_id[before["id"]]
        assert all(after[key] == value for key, value in before.items())
        assert after["legal"] == legal_for(before["kind"])
    assert D()["violations"] == original
    cartels = client.get("/demo/cartels")
    assert cartels.status_code == 200
    assert all(row["legal"] == legal_for("SYNC_INCREASE") for row in cartels.json())


@pytest.mark.parametrize("kind", KINDS)
def test_pdf_contains_verbatim_basis_and_correct_cautions(kind):
    violation = next(v for v in D()["violations"] if v["kind"] == kind)
    html = unescape(dp.render_demo_html(violation["id"]))
    assert "Huquqiy asos" in html
    assert "Yuridik maslahat emas, namoyish" in html
    assert html.index('id="legal-title"') < html.index("Inspektor imzosi va qarori")
    for entry in legal_for(kind):
        assert entry["act"] in html
        assert entry["definition_uz"] in html
        assert entry["lex_url"] in html
        if entry["quote_uz"]:
            assert entry["quote_uz"] in html
        if entry["status"] == "proposal":
            assert "Taklif etilgan qoida, amaldagi norma emas" in html
    if violation["severity"] == "SIGNAL":
        assert "Bu signal, qonun buzilishi isbotlanmagan; qaror inspektorniki" in html


def test_pdf_escapes_quote_and_definition_html(monkeypatch):
    entry = deepcopy(legal_for("FAKE_DISCOUNT")[0])
    text = '<script>alert("not executable")</script> & <b>quoted</b>'
    entry.update(quote_uz=text, definition_uz=text)
    monkeypatch.setattr(dp, "legal_for", lambda kind: [entry])
    violation = next(v for v in D()["violations"] if v["kind"] == "FAKE_DISCOUNT")
    html = dp.render_demo_html(violation["id"])
    assert text not in html
    assert "&lt;script&gt;" in html and "&lt;b&gt;quoted&lt;/b&gt;" in html
    assert unescape(html).count(text) == 2
