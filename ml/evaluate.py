"""Детекторы: проверка устойчивости (разные случайные базы) и чувствительности порогов. Запуск: python -m ml.evaluate

Это НЕ точность на реальном рынке: нарушения заложены генератором. Здесь показано другое:
1) правила находят заложенные нарушения и на других случайных базах (не только SEED = 42);
2) как меняются precision/recall при сдвиге порогов, то есть пороги стоят на устойчивом плато, а не подогнаны под одну точку;
3) доля текстов Gemini, прошедших проверку чисел.
"""
from __future__ import annotations

import json
from collections import Counter
from datetime import datetime, timezone
from pathlib import Path

import demodata.generate as G
from ml import notices as N
from ml.llm import DATA, read_json

PATH = Path(__file__).resolve().parents[1] / "backend" / "data" / "eval" / "evaluation.json"
SEEDS = (1, 2, 3, 4, 5, 6, 7, 8, 9, 10)
# (имя порога, значения для проверки; текущее значение входит в список)
SWEEPS = (("INCREASE_MIN_PCT", (2, 5, 8, 12)), ("OVERPRICED_MIN_DEV_PCT", (15, 20, 25, 30, 40)),
          ("OUTLIER_MIN_DEV_PCT", (30, 40, 50, 60, 80)), ("SYNC_MIN_STORES", (2, 3, 4, 5)))


def _sets(d: dict) -> tuple[set, set]:
    expected = {(k, g["product_id"], None if k == "SYNC_INCREASE" else g["store_id"]) for g in d["ground_truth"] for k in g["kinds"]}
    found = {(v["kind"], v["product_id"], v["store_id"]) for v in d["violations"]}
    return expected, found


def score(expected: set, found: set) -> dict:
    tp = len(expected & found)
    p = tp / len(found) if found else 0.0
    r = tp / len(expected) if expected else 0.0
    return {"expected": len(expected), "found": len(found), "tp": tp, "fp": len(found) - tp, "fn": len(expected) - tp,
            "precision": round(p, 4), "recall": round(r, 4), "f1": round(2 * p * r / (p + r), 4) if p + r else 0.0}


def robustness(seeds=SEEDS) -> dict:
    """Те же правила на других случайных базах (другие цены, магазины, места нарушений)."""
    original, rows, by_kind = G.SEED, [], Counter()
    try:
        for seed in seeds:
            G.SEED = seed
            e, f = _sets(G.build())
            rows.append({"seed": seed, **score(e, f)})
            for kind in {x[0] for x in e | f}:
                ek, fk = {x for x in e if x[0] == kind}, {x for x in f if x[0] == kind}
                by_kind[kind, "tp"] += len(ek & fk)
                by_kind[kind, "fp"] += len(fk - ek)
                by_kind[kind, "fn"] += len(ek - fk)
    finally:
        G.SEED = original
    tp, fp, fn = sum(r["tp"] for r in rows), sum(r["fp"] for r in rows), sum(r["fn"] for r in rows)
    p, r = tp / (tp + fp) if tp + fp else 0.0, tp / (tp + fn) if tp + fn else 0.0
    kinds = sorted({k for k, _ in by_kind})
    return {"seeds": list(seeds), "micro": {"tp": tp, "fp": fp, "fn": fn, "precision": round(p, 4), "recall": round(r, 4),
                                            "f1": round(2 * p * r / (p + r), 4) if p + r else 0.0},
            "per_seed": rows, "by_kind": [{"kind": k, "tp": by_kind[k, "tp"], "fp": by_kind[k, "fp"], "fn": by_kind[k, "fn"]} for k in kinds]}


def sensitivity(sweeps=SWEEPS) -> list[dict]:
    """Сдвигаем один порог за раз на базе SEED = 42 и смотрим на precision/recall относительно заложенной разметки."""
    out = []
    for name, values in sweeps:
        current = getattr(N, name)
        try:
            points = []
            for v in values:
                setattr(N, name, v)
                points.append({"value": v, "current": v == current, **score(*_sets(G.build()))})
        finally:
            setattr(N, name, current)
        out.append({"threshold": name, "current": current, "points": points})
    return out


def grounding() -> dict:
    """Сколько объяснений Gemini прошли проверку чисел (остальные заменены шаблоном)."""
    raw = read_json(DATA / "explanations.json")
    items = raw.get("items") or raw
    counts = Counter(e.get("source") for e in items.values() if isinstance(e, dict)) if isinstance(items, dict) else Counter()
    total = sum(counts.values())
    return {"total": total, "gemini": counts.get("gemini", 0), "template": counts.get("template", 0),
            "gemini_share": round(counts.get("gemini", 0) / total, 4) if total else None}


def run() -> dict:
    result = {"generated_at": datetime.now(timezone.utc).isoformat().replace("+00:00", "Z"), "synthetic": True,
              "robustness": robustness(), "sensitivity": sensitivity(), "grounding": grounding()}
    PATH.parent.mkdir(parents=True, exist_ok=True)
    PATH.write_text(json.dumps(result, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    return result


def load() -> dict | None:
    try:
        data = json.loads(PATH.read_text(encoding="utf-8"))
        return data if isinstance(data, dict) else None
    except (OSError, ValueError):
        return None


if __name__ == "__main__":
    out = run()
    m = out["robustness"]["micro"]
    print("seeds", len(out["robustness"]["seeds"]), "micro", m)
    for s in out["sensitivity"]:
        print(s["threshold"], [(p["value"], p["precision"], p["recall"]) for p in s["points"]])
    print("grounding", out["grounding"])
