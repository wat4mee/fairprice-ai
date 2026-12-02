import pytest

from ml.ablation import evaluate


def test_ablation_uses_fixed_cohort_and_e_is_info_only():
    def case(i, decision, *layers):
        return {"case_id": str(i), "decision": decision,
                "reasons": [{"layer": layer, "severity": "INFO" if layer == "E" else "SIGNAL"} for layer in layers]}

    report = evaluate([case(1, "soxta", "A"), case(2, "soxta", "B", "F"),
                       case(3, "halol", "F"), case(4, "halol", "E"), case(5, "skip", "A")])
    assert {row["n"] for row in report.values()} == {4}
    assert (report["baseline"]["tp"], report["baseline"]["fp"]) == (2, 1)
    assert report["without_A"]["recall"] == 0.5
    assert report["without_B"]["recall"] == 1
    assert report["without_E"]["delta_precision"] == report["without_E"]["delta_recall"] == 0
    assert report["without_F"]["precision"] == 1


def test_ablation_does_not_report_zeros_for_unobservable_metrics():
    report = evaluate([])
    assert report["baseline"]["precision"] is report["baseline"]["recall"] is None


def test_ablation_rejects_duplicate_cards():
    row = {"case_id": "same", "decision": "halol", "reasons": []}
    with pytest.raises(ValueError, match="case_id"):
        evaluate([row, row])
