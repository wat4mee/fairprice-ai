"""Iste'molchi API (/consumer/*). Kontrakt: docs/api-contract.md (bo'lim «Iste'molchi API»).

Ma'lumot — yagona sintetik baza demodata/generate.py (demodata.build, backend.app.demo.D()), shuning uchun
Xaridor ilovasi, Qo'mita paneli va PDF bir xil narx va buzilishlarni ko'rsatadi. Postgres shart emas.
Aksiya verdikti va ogohlantirishlar — shu bazadagi buzilishlar (D()["violations"]) va ml.analyze natijasi.
"""
from __future__ import annotations

from collections import defaultdict
from functools import lru_cache
from statistics import median
from typing import Any

from fastapi import APIRouter, HTTPException

from backend.app.demo import D, _image

router = APIRouter(prefix="/consumer", tags=["consumer"])

CATEGORY_UZ = {"food": "Oziq-ovqat", "electronics": "Texnika", "medicine": "Dori-darmon"}
SYNTHETIC_NOTE = "DEMO MA'LUMOT — sintetik"
MAX_LIMIT = 100
_LAYER = {"FAKE_DISCOUNT": "A", "PRICE_GOUGING": "B", "PRICE_ANOMALY": "B"}   # остальное — правило уведомлений («N»)


def _limit(n: int) -> int:
    return max(1, min(n, MAX_LIMIT))


@lru_cache(maxsize=1)
def _index_for(data_id: int) -> dict[str, Any]:
    """Индексы поверх D(): товары, магазины, предложения по товару, нарушения по (товар, магазин)."""
    d = D()
    products = {p[0]: p for p in d["products"]}
    by_product: dict[str, list[str]] = defaultdict(list)
    for key in d["offers"]:
        pid, sid = key.split("|")
        by_product[pid].append(sid)
    viol: dict[tuple[str, str], list[dict]] = defaultdict(list)
    for v in d["violations"]:
        if not v["product_id"]:
            continue
        stores = v["evidence"].get("stores") if v["kind"] == "SYNC_INCREASE" else [v["store_id"]]
        for sid in stores or []:
            viol[(v["product_id"], sid)].append(v)
    return {"products": products, "stores": {s["id"]: s for s in d["stores"]}, "by_product": dict(by_product),
            "viol": dict(viol)}


def _ix() -> dict[str, Any]:
    d = D()
    return _index_for(id(d))


def _product(pid: str) -> dict[str, Any]:
    p = _ix()["products"][pid]
    meta = D()["product_meta"][pid]
    return {"id": pid, "title": f"{p[1]}, {p[2]}", "category": meta["category"],
            "category_uz": CATEGORY_UZ[meta["category"]], "subcategory": p[6], "brand": meta["brand"],
            "unit": p[3], "quality_score": meta["quality_score"], "image": _image(pid)}


def _store(sid: str) -> dict[str, Any]:
    s = _ix()["stores"][sid]
    return {k: s[k] for k in ("id", "name", "type", "city", "rating")}


def _verdict(pid: str, sid: str) -> str:
    """none — акции нет; real — акция по правилу; suspicious — сигнал; fake — факт нарушения."""
    o = D()["offers"][f"{pid}|{sid}"]
    if not o["old_price"]:
        return "none"
    kinds = {v["kind"] for v in _ix()["viol"].get((pid, sid), [])}
    if "FAKE_DISCOUNT" in kinds or o["verdict"]["status"] == "FACT":
        return "fake"
    return "real" if o["verdict"]["status"] == "NORMAL" else "suspicious"


def _flags(pid: str, sid: str) -> list[dict[str, Any]]:
    return [{"code": v["kind"], "layer": _LAYER.get(v["kind"], "N"), "severity": v["severity"], "text": v["summary_uz"]}
            for v in _ix()["viol"].get((pid, sid), [])]


def _offer_view(pid: str, sid: str, median_price: float) -> dict[str, Any]:
    o = D()["offers"][f"{pid}|{sid}"]
    price = o["prices"][-1]
    shown = o["verdict"].get("shown_discount_pct") if o["old_price"] else None
    return {
        "offer_id": f"{pid}|{sid}", "store": _store(sid), "price": price, "old_price": o["old_price"],
        "shown_discount_pct": shown, "promo_label": f"Chegirma −{shown:.0f}%" if shown else None,
        "promo_verdict": _verdict(pid, sid), "rating": o["rating"], "stock_left": None, "installment": None,
        "price_vs_median": round(price / median_price, 2), "flags": _flags(pid, sid), "badges": [],
    }


def _product_offers(pid: str) -> list[dict[str, Any]]:
    sids = _ix()["by_product"][pid]
    med = median(D()["offers"][f"{pid}|{s}"]["prices"][-1] for s in sids)
    views = [_offer_view(pid, s, med) for s in sids]
    views.sort(key=lambda v: (v["price"], v["store"]["name"]))
    min_price = views[0]["price"]
    views[0]["badges"].append("cheapest")
    max(views, key=lambda v: (v["rating"], -v["price"]))["badges"].append("best_quality")
    max(views, key=lambda v: v["rating"] / (v["price"] / min_price))["badges"].append("best_value")
    return views


@router.get("/categories")
def categories() -> list[dict[str, Any]]:
    meta, by_product = D()["product_meta"], _ix()["by_product"]
    out = []
    for code, name in CATEGORY_UZ.items():
        pids = [p for p, m in meta.items() if m["category"] == code]
        out.append({"code": code, "name_uz": name, "products": len(pids),
                    "offers": sum(len(by_product[p]) for p in pids)})
    return out


@router.get("/search")
def search(q: str = "", category: str | None = None, limit: int = 20) -> dict[str, Any]:
    ix, d = _ix(), D()
    qn = q.strip().lower()
    items = []
    for pid, p in ix["products"].items():
        pr = _product(pid)
        if category and pr["category"] != category:
            continue
        if qn and qn not in f"{pr['title']} {pr['brand']} {pr['subcategory']}".lower():
            continue
        sids = ix["by_product"][pid]
        prices = {s: d["offers"][f"{pid}|{s}"]["prices"][-1] for s in sids}
        cheapest = min(prices, key=prices.get)
        items.append({**pr, "offers_count": len(sids), "min_price": min(prices.values()),
                      "max_price": max(prices.values()),
                      "savings_pct": round((max(prices.values()) - min(prices.values())) / max(prices.values()) * 100),
                      "cheapest_store": ix["stores"][cheapest]["name"],
                      "_rank": (0 if pr["title"].lower().startswith(qn) else 1, pr["title"])})
    items.sort(key=lambda x: x["_rank"])
    total = len(items)
    items = items[:_limit(limit)]
    for it in items:
        it.pop("_rank")
        it["has_real_deal"] = any(_verdict(it["id"], s) == "real" for s in ix["by_product"][it["id"]])
    return {"note": SYNTHETIC_NOTE, "query": q, "total": total, "items": items}


@router.get("/products/{product_id}/offers")
def product_offers(product_id: str) -> dict[str, Any]:
    if product_id not in _ix()["products"]:
        raise HTTPException(404, "Tovar topilmadi")
    return {"note": SYNTHETIC_NOTE, "product": _product(product_id), "offers": _product_offers(product_id)}


@router.get("/products/{product_id}/history")
def product_history(product_id: str) -> dict[str, Any]:
    """Дневные точки (последний снимок каждых суток) за 30 дней; «старая цена» известна только в текущем снимке."""
    if product_id not in _ix()["products"]:
        raise HTTPException(404, "Tovar topilmadi")
    from demodata.generate import _iso, _ts

    d = D()
    series = []
    for s in sorted(_ix()["by_product"][product_id], key=lambda x: d["offers"][f"{product_id}|{x}"]["prices"][-1]):
        o = d["offers"][f"{product_id}|{s}"]
        idx = list(range(0, len(o["prices"]), 2))            # шаг 12 ч -> по одной точке в сутки (12:00)
        pts = [{"date": _iso(_ts(i))[:10], "price": o["prices"][i], "old_price": None} for i in idx]
        pts[-1]["old_price"] = o["old_price"]
        series.append({"offer_id": f"{product_id}|{s}", "store": _store(s), "min_30d": min(o["prices"]),
                       "points": pts})
    return {"note": SYNTHETIC_NOTE, "product": _product(product_id), "series": series}


@router.get("/deals")
def deals(category: str | None = None, limit: int = 20) -> dict[str, Any]:
    """Faqat tekshiruvdan o'tgan HAQIQIY aksiyalar (soxta va shubhalilar chiqarilmaydi)."""
    d, ix = D(), _ix()
    items = []
    for key, o in d["offers"].items():
        pid, sid = key.split("|")
        if not o["old_price"] or _verdict(pid, sid) != "real":
            continue
        pr = _product(pid)
        if category and pr["category"] != category:
            continue
        price = o["prices"][-1]
        items.append({"product": pr, "offer_id": key, "store": _store(sid), "price": price,
                      "old_price": o["old_price"], "discount_pct": round((o["old_price"] - price) / o["old_price"] * 100)})
    items.sort(key=lambda x: (-x["discount_pct"], x["offer_id"]))
    return {"note": SYNTHETIC_NOTE, "total": len(items), "items": items[:_limit(limit)]}
