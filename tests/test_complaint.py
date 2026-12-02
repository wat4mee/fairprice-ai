"""Тесты генерации текста обращения и кнопки «Shikoyat yuborish» в боте."""
from __future__ import annotations

import asyncio
import copy
import json
from pathlib import Path

import httpx

from bot import bot as bot_mod
from bot.complaint import build_complaint_text

MOCK_PATH = Path(__file__).resolve().parent.parent / "backend" / "mocks" / "check_example.json"


def _load_mock_case() -> dict:
    return json.loads(MOCK_PATH.read_text(encoding="utf-8"))


def test_mock_case_complaint_contains_key_numbers_and_rules():
    case = _load_mock_case()
    text = build_complaint_text(case)
    assert text is not None

    # Обязательные числа из реального мока (цена и переплата рассрочки).
    assert "12 399 000" in text
    assert "1 487 880" in text
    assert "18 500 000" in text
    assert "33%" in text
    assert "4 628 960" in text
    assert "13 886 880" in text
    assert case["product"]["title"] in text
    assert case["product"]["url"] in text
    assert "0.0 kun / 30 kun" in text
    assert "VMQ № 75" in text
    assert "PQ-294" in text

    if case.get("seller") and case["seller"].get("name"):
        assert case["seller"]["name"] in text

    words = len(text.split())
    assert 150 <= words <= 250, f"Ожидалось 150–250 слов, получено {words}"


def test_normal_and_insufficient_data_return_none():
    base = _load_mock_case()

    normal = copy.deepcopy(base)
    normal["status"] = "NORMAL"
    normal["reasons"] = []
    assert build_complaint_text(normal) is None

    insufficient = copy.deepcopy(base)
    insufficient["status"] = "INSUFFICIENT_DATA"
    insufficient["reasons"] = []
    assert build_complaint_text(insufficient) is None


def test_signal_without_installment_and_without_seller():
    case = {
        "case_id": "c_2",
        "product": {
            "title": "Smartfon misol",
            "store": "uzum",
            "url": "https://uzum.uz/uz/product/example-123",
            "category": "smartphones",
        },
        "seller": None,
        "status": "SIGNAL",
        "coverage": {"days_observed": 2.0, "days_required": 30, "snapshots": 4},
        "reasons": [
            {
                "layer": "B",
                "code": "OLD_ABOVE_MARKET_MAX",
                "severity": "SIGNAL",
                "text": "Chizilgan narx 6 500 000 so'm, bozordagi eng yuqori narx esa 4 200 000 so'm (+55%).",
                "evidence": {"old_price": 6_500_000, "market_max": 4_200_000, "market_median": 4_100_000, "matches": 3},
            }
        ],
        "prices": {"current": 3_990_000, "old": 6_500_000, "card": None, "shown_discount_pct": 39},
        "protocol_url": "/cases/c_2/protocol.pdf",
    }

    text = build_complaint_text(case)
    assert text is not None
    assert "3 990 000" in text
    assert "6 500 000" in text
    assert "4 200 000" in text
    assert "VMQ № 75" in text
    assert "PQ-294" not in text
    assert "Sotuvchi:" not in text

    words = len(text.split())
    assert 150 <= words <= 250, f"Ожидалось 150–250 слов, получено {words}"


def test_fact_reasons_listed_before_signal_reasons():
    case = _load_mock_case()
    case["reasons"] = [
        {
            "layer": "B",
            "code": "OLD_ABOVE_MARKET_MAX",
            "severity": "SIGNAL",
            "text": "Bozor maksimumidan yuqori",
            "evidence": {"old_price": 18_500_000, "market_max": 14_000_000, "matches": 4},
        },
        case["reasons"][0],  # FACT (INSTALLMENT_MARKUP)
    ]

    text = build_complaint_text(case)
    assert text is not None
    assert text.index("[FAKT]") < text.index("[SIGNAL]")
    assert 150 <= len(text.split()) <= 250


def test_result_keyboard_only_for_fact_and_signal():
    case = _load_mock_case()

    kb_fact = bot_mod.build_result_keyboard(case)
    assert kb_fact is not None
    btn = kb_fact.inline_keyboard[0][0]
    assert btn.text == "Shikoyat yuborish"
    assert btn.callback_data == "complaint:c_1"
    assert len(btn.callback_data.encode("utf-8")) <= 64

    case_signal = {**case, "status": "SIGNAL"}
    assert bot_mod.build_result_keyboard(case_signal) is not None

    assert bot_mod.build_result_keyboard({**case, "status": "NORMAL"}) is None
    assert bot_mod.build_result_keyboard({**case, "status": "INSUFFICIENT_DATA"}) is None


def test_handle_complaint_callback_fetches_case_and_sends_pdf_link(monkeypatch):
    case = _load_mock_case()
    requested_paths: list[str] = []

    def handler(request: httpx.Request) -> httpx.Response:
        requested_paths.append(request.url.path)
        return httpx.Response(200, json=case)

    transport = httpx.MockTransport(handler)
    real_async_client = httpx.AsyncClient

    def fake_async_client(*args, **kwargs):
        kwargs["transport"] = transport
        return real_async_client(*args, **kwargs)

    monkeypatch.setattr(bot_mod.httpx, "AsyncClient", fake_async_client)
    monkeypatch.setattr(bot_mod, "API_URL", "http://api.test")
    monkeypatch.setattr(bot_mod, "PUBLIC_URL", "https://fairprice.test")

    sent_messages: list[str] = []
    callback_answers: list[str] = []

    class FakeMessage:
        async def answer(self, text: str, **kwargs) -> None:
            sent_messages.append(text)

    class FakeCallback:
        data = "complaint:c_1"
        message = FakeMessage()

        async def answer(self, text: str = "", **kwargs) -> None:
            callback_answers.append(text)

    asyncio.run(bot_mod.handle_complaint(FakeCallback()))

    assert requested_paths == ["/cases/c_1"]
    assert callback_answers
    assert len(sent_messages) == 1
    assert "12 399 000" in sent_messages[0]
    assert "1 487 880" in sent_messages[0]
    assert "https://fairprice.test/cases/c_1/protocol.pdf" in sent_messages[0]
