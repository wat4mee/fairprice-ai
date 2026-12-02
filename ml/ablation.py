"""Абляция по фиксированной когорте карточек с независимыми ручными метками."""
from __future__ import annotations

import argparse
import json
from pathlib import Path

LAYERS = frozenset("ABEF")
POSITIVE = {"FACT", "SIGNAL"}


def evaluate(rows: list[dict]) -> dict:
    cases = {}
    for row in rows:
        case_id = row["case_id"]
        if not case_id or case_id in cases:
            raise ValueError("case_id должен быть непустым и уникальным")
        decision = row["decision"]
        if decision not in {"soxta", "halol", "skip"}:
            raise ValueError("неизвестная ручная метка")
        reasons = row["reasons"]
        cases[case_id] = (decision, reasons)

    def score(enabled):
        tp = fp = fn = tn = 0
        for decision, reasons in cases.values():
            if decision == "skip":
                continue
            pred = any(r["layer"] in enabled and r["layer"] != "E" and
                       r["severity"] in POSITIVE for r in reasons)
            truth = decision == "soxta"
            tp += pred and truth
            fp += pred and not truth
            fn += not pred and truth
            tn += not pred and not truth
        return {"n": tp + fp + fn + tn, "tp": tp, "fp": fp, "fn": fn, "tn": tn,
                "precision": tp / (tp + fp) if tp + fp else None,
                "recall": tp / (tp + fn) if tp + fn else None}

    baseline = score(LAYERS)
    result = {"baseline": baseline}
    for layer in sorted(LAYERS):
        value = score(LAYERS - {layer})
        for metric in ("precision", "recall"):
            value[f"delta_{metric}"] = (value[metric] - baseline[metric]
                                         if None not in (value[metric], baseline[metric]) else None)
        result[f"without_{layer}"] = value
    return result


def main():
    parser = argparse.ArgumentParser(description="Ablyatsiya: faqat odam tekshirgan kartochkalar eksporti")
    parser.add_argument("manual_json", type=Path)
    args = parser.parse_args()
    print(json.dumps(evaluate(json.loads(args.manual_json.read_text(encoding="utf-8"))), indent=2))


if __name__ == "__main__":
    main()
