"""Оценка базовой линии по ground_truth: precision / recall по типам нарушений.

    python -m ml.eval_synth --seed 42

Для Umarxo'ja это стартовая точка: добавь детекторы в DETECTORS и сравни. ground_truth используется
ТОЛЬКО здесь, детекторам его не передаём.
"""
from __future__ import annotations

import argparse

from .synth_adapter import get_data

# какие коды причин считаем «срабатыванием» детектора для каждого типа нарушения
DETECTORS: dict[str, set[str]] = {
    "FAKE_DISCOUNT": {"OLD_ABOVE_PRE_DISCOUNT_MIN"},
    "PCT_MISMATCH": {"PCT_MISMATCH"},
    "PRICE_GOUGING": set(),                      # детектора пока нет (TODO Umarxo'ja)
    "INSTALLMENT_MARKUP": {"INSTALLMENT_MARKUP"},
    "FAKE_SCARCITY": {"STOCK_FROZEN", "CARTS_FROZEN"},
}


def evaluate(seed: int = 42) -> dict[str, dict]:
    d = get_data(seed)
    fired = {oid: {r["code"] for r in d.analyze_offer(oid)["reasons"]} for oid in d.offers}
    out: dict[str, dict] = {}
    for kind, codes in DETECTORS.items():
        tp = fp = fn = 0
        for oid in d.offers:
            pred = bool(fired[oid] & codes)
            truth = d.truth.get(oid) == kind
            tp += pred and truth
            fp += pred and not truth
            fn += (not pred) and truth
        out[kind] = {"tp": tp, "fp": fp, "fn": fn,
                     "precision": round(tp / (tp + fp), 3) if tp + fp else None,
                     "recall": round(tp / (tp + fn), 3) if tp + fn else None}
    return out


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--seed", type=int, default=42)
    args = ap.parse_args()
    print(f"{'tur':<20}{'tp':>5}{'fp':>5}{'fn':>5}{'precision':>11}{'recall':>9}")
    for kind, r in evaluate(args.seed).items():
        print(f"{kind:<20}{r['tp']:>5}{r['fp']:>5}{r['fn']:>5}{str(r['precision']):>11}{str(r['recall']):>9}")


if __name__ == "__main__":
    main()
