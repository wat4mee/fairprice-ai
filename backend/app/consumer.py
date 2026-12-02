"""Iste'molchi API (/consumer/*). Kontrakt: docs/api-contract.md (bo'lim «Iste'molchi API»).

Ma'lumot — sintetik baza, xotirada (data_gen.build, seed=SYNTH_SEED). Postgres shart emas, MOCK_MODE ham.
«Soxta aksiya» belgisi — ml/synth_adapter.py (A/B/E/F qoidalari); keyinroq Umarxo'ja detektorlari bilan almashadi.
"""
from __future__ import annotations

import os
from statistics import median
from typing import Any

from fastapi import APIRouter, HTTPException

from ml.synth_adapter import SynthData, get_data

router = APIRouter(prefix="/consumer", tags=["consumer"])

CATEGORY_UZ = {"food": "Oziq-ovqat", "electronics": "Texnika", "medicine": "Dori-darmon"}
SYNTHETIC_NOTE = "DEMO MA'LUMOT — sintetik"
MAX_LIMIT = 100


def _data() -> SynthData:
    return get_data(int(os.getenv("SYNTH_SEED", "42")))


def _limit(n: int, default_max: int = MAX_LIMIT) -> int:
    return max(1, min(n, default_max))


def _store(d: SynthData, store_id: str) -> dict[str, Any]:
    s = d.stores[store_id]
    return {k: s[k] for k in ("id", "name", "type", "city", "rating")}


def _product(p: dict) -> dict[str, Any]:
    return {k: p[k] for k in ("id", "title", "category", "subcategory", "brand", "unit", "quality_score")} | {
        "category_uz": CATEGORY_UZ[p["category"]]}


def _flags(d: SynthData, oid: str) -> list[dict[str, Any]]:
    """Iste'molchiga tushunarli ogohlantirishlar (A/B/E/F qoidalari natijasi)."""
    return [{"code": r["code"], "layer": r["layer"], "severity": r["severity"], "text": r["text"]}
            for r in d.analyze_offer(oid)["reasons"]]


def _offer_view(d: SynthData, o: dict, median_price: float) -> dict[str, Any]:
    installment = None
    if o["installment_months"]:
        total = o["installment_monthly"] * o["installment_months"]
        installment = {"monthly": o["installment_monthly"], "months": o["installment_months"], "total": total,
                       "overpay_pct": round((total - o["price"]) / o["price"] * 100, 1)}
    return {
        "offer_id": o["id"], "store": _store(d, o["store_id"]),
        "price": o["price"], "old_price": o["old_price"], "shown_discount_pct": o["shown_discount_pct"],
        "promo_label": o["promo_label"], "promo_verdict": d.promo_verdict(o["id"]),
        "rating": o["rating"], "stock_left": o["stock_left"], "installment": installment,
        "price_vs_median": round(o["price"] / median_price, 2),
        "flags": _flags(d, o["id"]), "badges": [],
    }


def _product_offers(d: SynthData, product_id: str) -> list[dict[str, Any]]:
    offers = d.by_product[product_id]
    med = median(o["price"] for o in offers)
    views = [_offer_view(d, o, med) for o in offers]
    views.sort(key=lambda v: (v["price"], v["store"]["name"]))
    cheapest = views[0]
    best_quality = max(views, key=lambda v: (v["rating"], -v["price"]))
    min_price = cheapest["price"]
    best_value = max(views, key=lambda v: v["rating"] / (v["price"] / min_price))   # reyting / nisbiy narx
    cheapest["badges"].append("cheapest")
    best_quality["badges"].append("best_quality")
    best_value["badges"].append("best_value")
    return views


@router.get("/categories")
def categories() -> list[dict[str, Any]]:
    d = _data()
    out = []
    for code, name in CATEGORY_UZ.items():
        prods = [p for p in d.products.values() if p["category"] == code]
        out.append({"code": code, "name_uz": name, "products": len(prods),
                    "offers": sum(len(d.by_product[p["id"]]) for p in prods)})
    return out


@router.get("/search")
def search(q: str = "", category: str | None = None, limit: int = 20) -> dict[str, Any]:
    d = _data()
    qn = q.strip().lower()
    items = []
    for p in d.products.values():
        if category and p["category"] != category:
            continue
        hay = f"{p['title']} {p['brand']} {p['subcategory']}".lower()
        if qn and qn not in hay:
            continue
        offers = d.by_product[p["id"]]
        prices = [o["price"] for o in offers]
        cheapest = min(offers, key=lambda o: o["price"])
        items.append({
            **_product(p), "offers_count": len(offers),
            "min_price": min(prices), "max_price": max(prices),
            "savings_pct": round((max(prices) - min(prices)) / max(prices) * 100),
            "cheapest_store": d.stores[cheapest["store_id"]]["name"],
            "_rank": (0 if p["title"].lower().startswith(qn) else 1, p["title"]),
        })
    items.sort(key=lambda x: x["_rank"])
    total = len(items)
    items = items[:_limit(limit)]
    for it in items:
        it.pop("_rank")
        it["has_real_deal"] = any(d.promo_verdict(o["id"]) == "real" for o in d.by_product[it["id"]])
    return {"note": SYNTHETIC_NOTE, "query": q, "total": total, "items": items}


@router.get("/products/{product_id}/offers")
def product_offers(product_id: str) -> dict[str, Any]:
    d = _data()
    if product_id not in d.products:
        raise HTTPException(404, "Tovar topilmadi")
    views = _product_offers(d, product_id)
    return {"note": SYNTHETIC_NOTE, "product": _product(d.products[product_id]), "offers": views}


@router.get("/products/{product_id}/history")
def product_history(product_id: str) -> dict[str, Any]:
    d = _data()
    if product_id not in d.products:
        raise HTTPException(404, "Tovar topilmadi")
    series = []
    for o in sorted(d.by_product[product_id], key=lambda x: x["price"]):
        pts = [{"date": r["date"], "price": r["price"], "old_price": r["old_price"]} for r in d.history[o["id"]]]
        series.append({"offer_id": o["id"], "store": _store(d, o["store_id"]),
                       "min_30d": min(p["price"] for p in pts[-30:]), "points": pts})
    return {"note": SYNTHETIC_NOTE, "product": _product(d.products[product_id]), "series": series}


@router.get("/deals")
def deals(category: str | None = None, limit: int = 20) -> dict[str, Any]:
    """Faqat tekshiruvdan o'tgan HAQIQIY aksiyalar (soxta va shubhalilar chiqarilmaydi)."""
    d = _data()
    items = []
    for o in d.offers.values():
        p = d.products[o["product_id"]]
        if not o["old_price"] or (category and p["category"] != category):
            continue
        if d.promo_verdict(o["id"]) != "real":
            continue
        items.append({"product": _product(p), "offer_id": o["id"], "store": _store(d, o["store_id"]),
                      "price": o["price"], "old_price": o["old_price"],
                      "discount_pct": round((o["old_price"] - o["price"]) / o["old_price"] * 100)})
    items.sort(key=lambda x: -x["discount_pct"])
    return {"note": SYNTHETIC_NOTE, "total": len(items), "items": items[:_limit(limit)]}
