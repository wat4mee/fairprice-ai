"""Генератор синтетической базы FairPrice AI (v3).

    python -m data_gen.generate --seed 42

Всё выдумано. Выход: CSV в data/synthetic/ (в git не попадает) и небольшие JSON-образцы
в backend/mocks/synthetic/ (в git попадают). Один и тот же seed даёт одну и ту же базу.
Таблица ground_truth — «лист ответов» ТОЛЬКО для оценки качества AI, детекторам её не давать.
"""
from __future__ import annotations

import argparse
import csv
import json
import math
import random
from collections import Counter
from datetime import date, datetime, timedelta
from pathlib import Path
from typing import Any

from .catalog import CATEGORIES, CATEGORY_NORMS, build_products, r100
from .stores import PUBLIC_FIELDS, STORES

HISTORY_DAYS = 60
COUNTER_HOURS = 72
COUNTER_STEP_H = 4
ANOMALY_SHARE = 0.12          # доля предложений с заложенным нарушением
HARD_NEGATIVE_SHARE = 0.015   # честные предложения с «замёрзшими» счётчиками (трудные примеры)
ANOMALY_TYPES = ("FAKE_DISCOUNT", "PCT_MISMATCH", "PRICE_GOUGING", "INSTALLMENT_MARKUP", "FAKE_SCARCITY")
ANOMALY_WEIGHTS = {"FAKE_DISCOUNT": 0.35, "PCT_MISMATCH": 0.12, "PRICE_GOUGING": 0.20,
                   "INSTALLMENT_MARKUP": 0.17, "FAKE_SCARCITY": 0.16}

COLUMNS = {
    "stores": ["id", "name", "type", "city", "opened_at", "rating", "is_synthetic"],
    "category_norms": ["category", "subcategory", "median_margin_pct", "commission_norm_pct", "is_synthetic"],
    "commission_rates": ["store_id", "category", "commission_pct", "is_synthetic"],
    "products": ["id", "category", "subcategory", "brand", "title", "unit", "quality_score", "ref_price",
                 "is_synthetic"],
    "offers": ["id", "product_id", "store_id", "price", "old_price", "shown_discount_pct", "rating",
               "stock_left", "in_carts", "installment_monthly", "installment_months", "promo_label",
               "updated_at", "is_synthetic"],
    "price_history": ["offer_id", "date", "price", "old_price"],
    "counter_history": ["offer_id", "ts", "stock_left", "in_carts"],
    "ground_truth": ["entity_type", "entity_id", "anomaly_type"],
}


# ----------------------------------------------------------------------------- ряды цен
def _clean_prices(rng: random.Random, base: float, days: int) -> list[int]:
    """Честная цена: небольшой шум ±3% и (в 15% случаев) одно ступенчатое изменение прайса."""
    step_day = rng.randrange(10, days - 5) if rng.random() < 0.15 else None
    step = rng.choice([-1, 1]) * rng.uniform(0.04, 0.08)
    level, e, out = 1.0, 0.0, []
    for t in range(days):
        if t == step_day:
            level *= 1 + step
        e = max(-0.03, min(0.03, 0.6 * e + rng.gauss(0, 0.01)))
        out.append(r100(base * level * (1 + e)))
    return out


def _honest_promo(rng: random.Random, series: list[int], days: int) -> tuple[list[int], list[int | None]]:
    """Честная акция: старая цена = минимум за предыдущие 30 дней (как требует правило)."""
    s = rng.randint(days - 21, days - 3)
    old = min(series[max(0, s - 30):s])
    d = rng.uniform(0.06, 0.25)
    prices, olds = series[:], [None] * days
    for t in range(s, days):
        prices[t] = min(r100(series[t] * (1 - d)), r100(old * 0.97))
        olds[t] = old
    return prices, olds


def _fake_discount(rng: random.Random, series: list[int], days: int) -> tuple[list[int], list[int | None]]:
    """Фейковая скидка: за 3–10 дней до акции цену подняли на 25–60%, «старая цена» = завышенная."""
    s = rng.randint(days - 14, days - 4)
    k = rng.randint(3, 10)
    u = rng.uniform(0.25, 0.60)
    prices, olds = series[:], [None] * days
    for t in range(s - k, s):
        prices[t] = r100(series[t] * (1 + u))
    old = prices[s - 1]
    for t in range(s, days):
        prices[t] = r100(series[t] * rng.uniform(0.97, 1.0))
        olds[t] = old
    return prices, olds


# ----------------------------------------------------------------------------- счётчики
def _counters(rng: random.Random, store_type: str, mode: str) -> list[tuple[int, int | None]]:
    """mode: normal | frozen_anomaly | frozen_clean. Точек: 72 ч с шагом 4 ч."""
    n = COUNTER_HOURS // COUNTER_STEP_H + 1
    has_carts = store_type in ("marketplace", "electronics")
    if store_type in ("marketplace", "electronics"):
        stock = rng.randint(5, 60)
    elif store_type == "supermarket":
        stock = rng.randint(30, 400)
    else:
        stock = rng.randint(20, 300)
    carts = rng.randint(5, 90) if has_carts else None
    if mode == "frozen_anomaly":
        stock, carts = rng.randint(2, 9), rng.randint(20, 120)
    if mode in ("frozen_anomaly", "frozen_clean"):
        return [(stock, carts)] * n
    out = []
    for _ in range(n):
        out.append((stock, carts))
        stock = max(1, stock - rng.randint(0, 3))
        if stock <= 3 and rng.random() < 0.5:
            stock += rng.randint(20, 60)
        if carts is not None:
            carts = max(0, carts + rng.randint(-6, 6))
    return out


# ----------------------------------------------------------------------------- основной сбор
def _pick_anomaly(rng: random.Random, product: dict, store: dict) -> str:
    allowed = ["FAKE_DISCOUNT", "PCT_MISMATCH", "PRICE_GOUGING"]
    if store["type"] in ("marketplace", "electronics"):
        allowed.append("FAKE_SCARCITY")
        if product["category"] == "electronics" and product["ref_price"] >= 300_000:
            allowed.append("INSTALLMENT_MARKUP")
    return rng.choices(allowed, weights=[ANOMALY_WEIGHTS[a] for a in allowed])[0]


def build(seed: int = 42, end_date: date = date(2026, 12, 2)) -> dict[str, list[dict[str, Any]]]:
    rng_cat = random.Random(f"{seed}:catalog")
    rng_com = random.Random(f"{seed}:commission")
    rng_off = random.Random(f"{seed}:offers")

    products = build_products(rng_cat)
    marketplaces = [s for s in STORES if s["type"] == "marketplace"]

    # Комиссии: у 3 пар «рискованный маркетплейс × категория» стоит завышенная ставка (ground truth).
    risky = [(s["id"], c) for s in marketplaces if s["risk"] >= 1.6 for c in CATEGORIES]
    high = set(rng_com.sample(risky, 3))
    commission: dict[tuple[str, str], float] = {}
    for s in marketplaces:
        for c in CATEGORIES:
            norm = CATEGORY_NORMS[c]["commission_norm_pct"]
            f = rng_com.uniform(1.6, 2.2) if (s["id"], c) in high else rng_com.uniform(0.9, 1.15)
            commission[(s["id"], c)] = round(norm * f, 1)

    # Какие магазины продают какой товар (3–10 штук на товар).
    skeletons: list[tuple[dict, dict]] = []
    for p in products:
        eligible = [s for s in STORES if p["category"] in s["sells"]]
        k = rng_off.randint(3, min(10, len(eligible)))
        for s in sorted(rng_off.sample(eligible, k), key=lambda x: x["id"]):
            skeletons.append((p, s))
    mean_risk = sum(s["risk"] for _, s in skeletons) / len(skeletons)

    days = HISTORY_DAYS
    dates = [end_date - timedelta(days=days - 1 - t) for t in range(days)]
    end_dt = datetime(end_date.year, end_date.month, end_date.day, 12, 0)
    n_points = COUNTER_HOURS // COUNTER_STEP_H + 1
    counter_ts = [end_dt - timedelta(hours=COUNTER_HOURS - i * COUNTER_STEP_H) for i in range(n_points)]

    offers: list[dict] = []
    history: list[dict] = []
    counters: list[dict] = []
    truth: list[dict] = []

    for i, (p, s) in enumerate(skeletons, 1):
        oid = f"o{i:05d}"
        comm = commission.get((s["id"], p["category"]))
        norm = CATEGORY_NORMS[p["category"]]["commission_norm_pct"]
        comm_effect = 1 + 0.5 * (comm - norm) / 100 if comm is not None else 1.0
        base = p["ref_price"] * s["price_level"] * comm_effect * rng_off.gauss(1, 0.02)

        anomaly = None
        if rng_off.random() < min(0.5, ANOMALY_SHARE * s["risk"] / mean_risk):
            anomaly = _pick_anomaly(rng_off, p, s)

        series = _clean_prices(rng_off, base, days)
        prices, olds = series, [None] * days
        shown_override = None
        if anomaly == "FAKE_DISCOUNT":
            prices, olds = _fake_discount(rng_off, series, days)
        elif anomaly == "PCT_MISMATCH":
            prices, olds = _honest_promo(rng_off, series, days)
            true_pct = round((olds[-1] - prices[-1]) / olds[-1] * 100)
            shown_override = min(95, true_pct + rng_off.randint(6, 15))
        elif anomaly == "PRICE_GOUGING":
            f = rng_off.uniform(1.4, 2.2)
            prices = [r100(x * f) for x in series]
        elif anomaly is None and rng_off.random() < 0.12:
            prices, olds = _honest_promo(rng_off, series, days)   # честная акция

        price, old = prices[-1], olds[-1]
        shown = None
        if old:
            shown = shown_override if shown_override is not None else round((old - price) / old * 100)

        # Рассрочка
        monthly = months = None
        if anomaly == "INSTALLMENT_MARKUP":
            months = rng_off.choice([3, 6, 12])
            monthly = int(round(price * rng_off.uniform(1.08, 1.25) / months))
        elif (anomaly is None and p["category"] == "electronics" and price >= 300_000
              and s["type"] in ("marketplace", "electronics") and rng_off.random() < 0.45):
            months = rng_off.choice([3, 6, 12])
            monthly = math.ceil(price / months)

        # Счётчики остатка и «в корзинах»
        if anomaly == "FAKE_SCARCITY":
            mode = "frozen_anomaly"
        elif (anomaly is None and s["type"] in ("marketplace", "electronics")
              and rng_off.random() < HARD_NEGATIVE_SHARE):
            mode = "frozen_clean"
        else:
            mode = "normal"
        pts = _counters(rng_off, s["type"], mode)

        rating = round(min(5.0, max(1.0, 2.8 + p["quality_score"] / 100 * 2 + rng_off.gauss(0, 0.15)
                                    + (s["rating"] - 4.2) * 0.3)), 1)

        offers.append({
            "id": oid, "product_id": p["id"], "store_id": s["id"], "price": price, "old_price": old,
            "shown_discount_pct": shown, "rating": rating, "stock_left": pts[-1][0], "in_carts": pts[-1][1],
            "installment_monthly": monthly, "installment_months": months,
            "promo_label": f"Chegirma −{shown}%" if shown else None,
            "updated_at": end_dt.isoformat(), "is_synthetic": True,
        })
        for t in range(days):
            history.append({"offer_id": oid, "date": dates[t].isoformat(), "price": prices[t], "old_price": olds[t]})
        for ts, (st, ct) in zip(counter_ts, pts):
            counters.append({"offer_id": oid, "ts": ts.isoformat(), "stock_left": st, "in_carts": ct})
        if anomaly:
            truth.append({"entity_type": "offer", "entity_id": oid, "anomaly_type": anomaly})

    for (sid, cat) in sorted(high):
        truth.append({"entity_type": "store_category", "entity_id": f"{sid}:{cat}", "anomaly_type": "HIGH_COMMISSION"})

    subcats = sorted({(p["category"], p["subcategory"]) for p in products})
    return {
        "stores": [{**{k: s[k] for k in PUBLIC_FIELDS}, "is_synthetic": True} for s in STORES],
        "category_norms": [{"category": c, "subcategory": sub, **CATEGORY_NORMS[c], "is_synthetic": True}
                           for c, sub in subcats],
        "commission_rates": [{"store_id": sid, "category": c, "commission_pct": v, "is_synthetic": True}
                             for (sid, c), v in sorted(commission.items())],
        "products": products, "offers": offers, "price_history": history,
        "counter_history": counters, "ground_truth": truth,
    }


# ----------------------------------------------------------------------------- вывод
def write_csv(tables: dict[str, list[dict]], out: Path) -> None:
    out.mkdir(parents=True, exist_ok=True)
    for name, rows in tables.items():
        with (out / f"{name}.csv").open("w", newline="", encoding="utf-8") as f:
            w = csv.writer(f)
            w.writerow(COLUMNS[name])
            for r in rows:
                w.writerow(["" if r[c] is None else ("true" if r[c] is True else r[c]) for c in COLUMNS[name]])


def _dump(path: Path, obj: Any) -> None:
    path.write_text(json.dumps(obj, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")


def write_samples(tables: dict[str, list[dict]], out: Path, seed: int, end_date: date) -> list[str]:
    """Небольшие образцы для фронтенда и ML (в git). Образцы включают все типы нарушений."""
    out.mkdir(parents=True, exist_ok=True)
    offers = {o["id"]: o for o in tables["offers"]}
    truth_by_offer = {t["entity_id"]: t["anomaly_type"] for t in tables["ground_truth"] if t["entity_type"] == "offer"}
    picked: list[str] = []
    for a in ANOMALY_TYPES:
        picked += [oid for oid, t in sorted(truth_by_offer.items()) if t == a][:2]
    clean = [o for o in tables["offers"] if o["id"] not in truth_by_offer]
    picked += [o["id"] for o in clean if o["old_price"]][:4]                      # честные акции
    picked += [o["id"] for o in clean if not o["old_price"] and not o["installment_months"]][:4]
    picked += [o["id"] for o in clean if o["installment_months"]][:1]             # честная рассрочка
    picked = list(dict.fromkeys(picked))
    pset = set(picked)
    prod_ids = {offers[i]["product_id"] for i in picked}
    sample = {
        "stores": tables["stores"], "category_norms": tables["category_norms"],
        "commission_rates": tables["commission_rates"],
        "products_sample": [p for p in tables["products"] if p["id"] in prod_ids],
        "offers_sample": [offers[i] for i in picked],
        "price_history_sample": [r for r in tables["price_history"] if r["offer_id"] in pset],
        "counter_history_sample": [r for r in tables["counter_history"] if r["offer_id"] in pset],
        "ground_truth_sample": [t for t in tables["ground_truth"]
                                if (t["entity_type"] == "offer" and t["entity_id"] in pset)
                                or t["entity_type"] == "store_category"],
    }
    for name, rows in sample.items():
        _dump(out / f"{name}.json", rows)
    _dump(out / "_meta.json", {
        "synthetic": True, "seed": seed, "end_date": end_date.isoformat(),
        "note": "DEMO MA'LUMOT — sintetik. Haqiqiy do'kon yoki narx emas. ground_truth_sample faqat baholash uchun.",
        "category_codes": {"food": "oziq-ovqat", "electronics": "texnika", "medicine": "dori-darmon"},
    })
    return picked


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--seed", type=int, default=42)
    ap.add_argument("--end-date", default="2026-12-02", help="последний день истории (YYYY-MM-DD)")
    ap.add_argument("--out", default="data/synthetic")
    ap.add_argument("--samples", default="backend/mocks/synthetic")
    args = ap.parse_args()
    end = date.fromisoformat(args.end_date)
    tables = build(args.seed, end)
    write_csv(tables, Path(args.out))
    picked = write_samples(tables, Path(args.samples), args.seed, end)
    kinds = Counter(t["anomaly_type"] for t in tables["ground_truth"])
    print(f"seed={args.seed} end={end}")
    for name, rows in tables.items():
        print(f"  {name:<17}{len(rows):>8}")
    print("  ground_truth:", dict(kinds))
    print(f"  образцов предложений: {len(picked)} -> {args.samples}")


if __name__ == "__main__":
    main()
