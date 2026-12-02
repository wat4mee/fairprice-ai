"""Честная проверка: оба метода видят один каталог и одни зашумлённые строки."""
from __future__ import annotations

import random
from collections import Counter

from demodata import i18n
from demodata.generate import build, image_slug
from ml import matching
from ml.insights import PATH, generate
from ml.llm import Gemini, read_json, save_json


def dataset(data):
    catalog, rows, truth = set(), [], []
    products = {p[0]: p for p in data["products"]}
    for key, o in sorted(data["offers"].items()):
        pid = o["product_id"]
        m = data["product_meta"][pid]
        family = image_slug(m["base"]) + "-" + image_slug(m["brand"])
        aliases = list(i18n.base_i18n(m["base"]).values())
        catalog.update((family, f"{name} {m['brand']}") for name in aliases)
        rng = random.Random("fairprice-raw-v1/" + key)
        name, brand = rng.choice(aliases), m["brand"]
        if rng.random() < .30 and len(name) > 4:
            name = name[:max(3, len(name) * 2 // 3)] + "."
        if rng.random() < .30 and len(brand) > 3:
            pos = rng.randrange(1, len(brand)-1)
            brand = brand[:pos] + brand[pos+1:]
        if rng.random() < .25:
            name = name.translate(str.maketrans("aeopcx", "аеорсх"))
        pack = products[pid][2]
        if rng.random() < .6:
            pack = pack.replace(" l", rng.choice(["l", " л"])).replace(" kg", " кг").replace(" ml", "мл")
        tokens = [name, brand, pack]
        rng.shuffle(tokens)
        rows.append(" ".join(tokens))
        truth.append(family)
    return rows, sorted(catalog), truth


def metrics(truth, predicted):
    if len(truth) != len(predicted):
        raise ValueError("row count mismatch")
    groups = [r["family_id"] if r["family_id"] is not None else ("unassigned", i) for i, r in enumerate(predicted)]
    def pairs(values):
        return sum(n * (n - 1) // 2 for n in Counter(values).values())
    tp, actual, proposed = pairs(zip(truth, groups)), pairs(truth), pairs(groups)
    p, r = tp / proposed if proposed else 0, tp / actual if actual else 0
    return {"status": "measured", "precision": round(p, 6), "recall": round(r, 6),
            "f1": round(2*p*r/(p+r), 6) if p+r else 0,
            "coverage": round(sum(v["family_id"] is not None for v in predicted) / len(truth), 6) if truth else 0}


def evaluate(d, api):
    raw, catalog, truth = dataset(d)
    outcomes = [("TF-IDF", matching.tfidf(raw, catalog)), ("Gemini embedding", matching.embedding(raw, catalog, api))]
    rows = []
    for method, predicted in outcomes:
        stats = metrics(truth, predicted) if predicted is not None else dict(status="unavailable", precision=None, recall=None, f1=None, coverage=None)
        rows.append({"method": method, **stats})
    return {"examples": len(raw), "groups": len(set(truth)), "metrics": rows}


if __name__ == "__main__":
    data, api = build(), Gemini(max_wait=65)
    try:
        score = evaluate(data, api)
        insights = read_json(PATH) or generate(data)
        if insights.get("matching") != score:
            save_json(PATH, {**insights, "matching": score})
        print("examples", score["examples"], "groups", score["groups"])
        print("method             precision   recall      F1        coverage")
        for row in score["metrics"]:
            print(row["method"].ljust(18), *(f"{row[k]:.6f}" if row[k] is not None else "N/A" for k in ("precision", "recall", "f1", "coverage")))
    finally:
        api.close()
