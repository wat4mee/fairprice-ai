"""AI-классификация единиц (кг / л / штука / упаковка): Gemini предлагает, Python проверяет по фасовке."""
import json

import pytest

from demodata import generate as G
from demodata.generate import build
from ml import units as U


class Fake:
    """Подставной клиент Gemini: возвращает заданный JSON."""
    def __init__(self, answers):
        self.answers = answers

    def model(self):
        return "fake-model"

    def generate(self, contents, instruction, response_mime_type=None):
        return {"parts": [{"text": json.dumps(self.answers)}]}


def test_compatible_checks_pack_against_unit():
    assert U.compatible("kg", ["400 g", "1 kg"], "food")
    assert not U.compatible("kg", ["10 dona"], "food")          # штучная фасовка нельзя «в кг»
    assert not U.compatible("kg", ["400 g"], "medicine")        # кг только для еды
    assert U.compatible("L", ["0,5 l", "1 l"], "food") and not U.compatible("L", ["400 g"], "food")
    assert U.compatible("dona", ["400 g"], "food") and U.compatible("pack", ["20 tabl."], "medicine")
    assert not U.compatible("liter", ["1 l"], "food")


def test_generate_keeps_only_valid_answers_and_never_overwrites_with_empty(tmp_path):
    d = build()
    rows = U.inputs(d)
    answers = {r["base"]: "dona" for r in rows}
    answers["Sut"] = "kg"                    # молоко в литрах: «кг» несовместимо с фасовкой в л → отбрасывается
    answers.pop("Tuxum")                     # нет ответа → missing
    path = tmp_path / "units.json"
    out = U.generate(d, Fake(answers), path=path, force=True)
    s = out["summary"]
    assert "Sut" not in out["units"] and any(r["base"] == "Sut" for r in s["rejected"])
    assert s["missing"] == ["Tuxum"] and s["accepted"] == len(rows) - 2
    assert json.loads(path.read_text())["hash"] == out["hash"]
    again = U.generate(d, None, path=path)                          # тот же вход: кеш не пересоздаётся и не затирается
    assert again["units"] == out["units"]
    U.generate(d, Fake({}), path=path, force=True)                  # пустой ответ не затирает рабочий кеш
    assert json.loads(path.read_text())["units"] == out["units"]


@pytest.mark.parametrize("choice,unit,qty,expected", [("dona", "kg", 0.4, ("dona", 1)), ("dona", "dona", 10, ("dona", 10)),
                                                      ("pack", "dona", 1, ("pack", 1)), ("kg", "kg", 0.4, ("kg", 0.4))])
def test_apply_unit(choice, unit, qty, expected):
    assert G._apply_unit(choice, unit, qty, True) == expected


def test_generator_uses_ai_units_when_present(monkeypatch):
    monkeypatch.setattr(G, "_ai_units", lambda: {"Shokolad": "dona", "Paratsetamol": "pack"})
    d = G.build()
    by = {d["product_meta"][p[0]]["base"]: p for p in d["products"]}
    assert by["Shokolad"][3] == "dona" and by["Paratsetamol"][3] == "pack" and by["Paratsetamol"][4] == 1


def test_stats_counts_every_base_once():
    s = U.stats(build())
    assert s["bases"] == sum(s["units"].values()) == 182
    assert set(s["units"]) == {"kg", "L", "dona", "pack"}
    assert sum(sum(c.values()) for c in s["by_category"].values()) == 182


def test_unit_stats_endpoint():
    from fastapi.testclient import TestClient

    from backend.app.main import app
    r = TestClient(app).get("/consumer/unit-stats").json()
    assert r["source"] == "demo" and r["bases"] == sum(r["units"].values()) == 182
    assert set(r["examples"]) == {"kg", "L", "dona", "pack"} and all(set(x) == {"uz", "ru", "en"} for x in r["examples"]["kg"])
    assert r["ai"]["classified"] > 100                     # AI-кеш units.json подключён


def test_liquid_medicine_rejected_as_litres_becomes_pack(tmp_path):
    d = build()
    answers = {r["base"]: "dona" for r in U.inputs(d)}
    answers["Yo'tal siropi"] = "L"          # лекарство, ответ AI «литр» несовместим → упаковка
    out = U.generate(d, Fake(answers), path=tmp_path / "u.json", force=True)
    assert out["units"]["Yo'tal siropi"] == {"unit": "pack", "source": "rule"}
    assert any(r["base"] == "Yo'tal siropi" for r in out["summary"]["rejected"])
