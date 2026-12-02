from backend.app.labels import compute_metrics


def test_metrics_basic():
    m = compute_metrics([("SIGNAL", "soxta"), ("SIGNAL", "halol"), ("NORMAL", "soxta"),
                         ("NORMAL", "halol"), ("FACT", "soxta"), ("INSUFFICIENT_DATA", "skip")])
    assert (m["tp"], m["fp"], m["fn"], m["tn"]) == (2, 1, 1, 1)
    assert m["precision"] == 0.667 and m["recall"] == 0.667 and m["labeled"] == 5


def test_metrics_empty():
    m = compute_metrics([])
    assert m["precision"] is None and m["recall"] is None and m["labeled"] == 0


def test_metrics_counts_skip_separately():
    m = compute_metrics([("SIGNAL", "skip"), ("NORMAL", "skip")])
    assert m["labeled"] == 0
