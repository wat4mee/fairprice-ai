from ml.build_cases import _shown_pct, _summary


def test_shown_pct_from_raw():
    assert _shown_pct({"raw_json": {"shown_discount_pct": 33}}) == 33.0
    assert _shown_pct({"raw_json": {}}) is None
    assert _shown_pct({}) is None


def test_summary_uz():
    s = _summary({"status": "FACT", "coverage": {"days_observed": 0.5, "days_required": 30},
                  "reasons": [{"text": "A"}, {"text": "B"}]})
    assert s.startswith("Qoidabuzarlik") and "0.5 kun / 30" in s and s.endswith("A B")
