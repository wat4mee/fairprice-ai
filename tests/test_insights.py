from copy import deepcopy

from backend.app.demo import D
from ml import drivers, insights
from ml.llm import save_json


def test_cache_resumes_per_language_and_invalidates_changed_evidence(tmp_path, monkeypatch):
    data = D()
    oid, row = next(iter(drivers.calculate(data).items()))
    rows = {oid: deepcopy(row)}
    monkeypatch.setattr(drivers, "calculate", lambda _: rows)
    path = tmp_path / "insights.json"

    class Mock:
        def __init__(self):
            self.requests = []
            self.discoveries = 0

        def model(self):
            self.discoveries += 1
            return "mock-flash"

        def describe_many(self, requests):
            self.requests.extend(requests)
            return {str(i): "Check the observations. Causation is unproven." for i in range(len(requests))}

    api = Mock()
    result = insights.generate(data, api, path)
    assert len(api.requests) == 3 * (len(insights.SECTIONS) + len(rows))
    stamp, calls = path.stat().st_mtime_ns, api.discoveries
    assert insights.generate(data, api, path) == result
    assert path.stat().st_mtime_ns == stamp and api.discoveries == calls

    result["narratives"]["trend"]["sources"]["uz"] = "template"
    result["narratives"]["trend"]["text"]["uz"] = insights.section_text(result, "trend", "uz")
    save_json(path, result)
    api.requests.clear()
    insights.generate(data, api, path, retry_templates=True)
    assert len(api.requests) == 1 and api.requests[0]["lang"] == "uz"

    rows[oid]["old_price"] += 1
    api.requests.clear()
    refreshed = insights.generate(data, api, path)
    assert len(api.requests) == 3
    assert refreshed["drivers"][oid]["hash"] != result["drivers"][oid]["hash"]
