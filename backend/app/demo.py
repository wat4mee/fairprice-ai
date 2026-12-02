"""API демо-платформы: /demo/* — синтетические данные (demodata/generate.py), изолированы от реальной БД.

Контракт — docs/api-contract.md, раздел «Демо-платформа». Всё помечено "source": "demo".
Состояние (новые уведомления, решения инспектора) хранится в памяти процесса.
"""
from __future__ import annotations

from datetime import datetime, timedelta, timezone
from math import floor, isfinite
from pathlib import Path
from typing import Any, Literal

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

from ml import notices as N

router = APIRouter(prefix="/demo", tags=["demo"])
_D: dict | None = None
_REVIEWS: list[dict] = []


def D() -> dict:
    global _D
    if _D is None:
        from demodata.generate import build
        _D = build()
    return _D


def _now() -> datetime:
    return datetime.fromisoformat(D()["now"].replace("Z", "+00:00"))


_IMG_DIR = Path(__file__).resolve().parents[2] / "frontend" / "consumer" / "img"


def _image(pid: str) -> str:
    """Фото лежит в frontend/consumer/img/<slug>.jpg (или под коротким старым именем). Нет файла — заглушка:
    новые фото подхватываются без правки кода."""
    from demodata.generate import IMAGE_ALIASES

    slug = D().get("images", {}).get(pid)
    for name in (slug, IMAGE_ALIASES.get(slug)):
        if name and (_IMG_DIR / f"{name}.jpg").exists():
            return f"/consumer/img/{name}.jpg"
    return "/consumer/img/placeholder.svg"


def _product(pid: str) -> dict:
    for p in D()["products"]:
        if p[0] == pid:
            return {"id": p[0], "name": p[1], "pack": p[2], "unit": p[3], "qty": p[4], "base_price": p[5],
                    "category": p[6], "image": _image(p[0])}
    raise HTTPException(404, "Tovar topilmadi")


def _store_name(sid: str) -> str:
    for s in D()["stores"]:
        if s["id"] == sid:
            return s["name"]
    return sid


def _flags(pid: str, sid: str) -> list[str]:
    out = []
    for v in D()["violations"]:
        if v["product_id"] != pid:
            continue
        if v["store_id"] == sid or sid in (v["evidence"].get("stores") or []):
            out.append(v["kind"])
    return out


def _offer_view(pid: str, sid: str, history: bool = False) -> dict:
    o = D()["offers"][f"{pid}|{sid}"]
    p = _product(pid)
    price = o["prices"][-1]
    flags = _flags(pid, sid)
    if "FAKE_DISCOUNT" in flags:
        badge = "FAKE_DISCOUNT"
    elif o["old_price"] and o["verdict"]["status"] == "NORMAL":
        badge = "HONEST_DISCOUNT"
    elif flags:
        badge = flags[0]
    else:
        badge = "OK"
    out = {"store_id": sid, "store_name": _store_name(sid), "price": price, "old_price": o["old_price"],
           "unit_price": round(price / p["qty"]), "unit": p["unit"], "badge": badge, "flags": flags,
           "verdict": o["verdict"]}
    if history:
        from demodata.generate import _iso, _ts
        out["history"] = [{"ts": _iso(_ts(i)), "price": v} for i, v in enumerate(o["prices"])]
    return out


def _notice_view(n: dict) -> dict:
    v = dict(n)
    left = (datetime.fromisoformat(n["effective_at"].replace("Z", "+00:00")) - _now()).total_seconds() / 3600
    v["hours_left"] = max(0.0, round(left, 1)) if n["status"] == "PENDING" else None
    return v


@router.get("/meta")
def meta() -> dict:
    d = D()
    return {"source": "demo", "now": d["now"], "history_days": d["history_days"], "stores": d["stores"],
            "marketplaces": d["marketplaces"], "note": "Namoyish uchun yaratilgan sintetik ma'lumot."}


@router.get("/products")
def products(q: str | None = None) -> list[dict]:
    out = []
    for p in D()["products"]:
        if q and q.lower() not in p[1].lower() and q.lower() not in p[6].lower():
            continue
        offers = [_offer_view(p[0], k.split("|")[1]) for k in D()["offers"] if k.startswith(p[0] + "|")]
        offers.sort(key=lambda o: o["unit_price"])
        out.append({**_product(p[0]), "source": "demo", "cheapest": offers[0], "offers": offers})
    return out


@router.get("/products/{pid}")
def product(pid: str) -> dict:
    p = _product(pid)
    offers = [_offer_view(pid, k.split("|")[1], history=True) for k in D()["offers"] if k.startswith(pid + "|")]
    offers.sort(key=lambda o: o["unit_price"])
    return {**p, "source": "demo", "cheapest": offers[0], "offers": offers}


@router.get("/basket")
def basket(items: str) -> dict:
    ids = [i for i in items.split(",") if i]
    if not ids:
        raise HTTPException(400, "items bo'sh")
    for i in ids:
        _product(i)
    totals = []
    for s in D()["stores"]:
        keys = [f"{i}|{s['id']}" for i in ids]
        if all(k in D()["offers"] for k in keys):
            lines = [{"product_id": i, "price": D()["offers"][f"{i}|{s['id']}"]["prices"][-1],
                      "flags": _flags(i, s["id"])} for i in ids]
            totals.append({"store_id": s["id"], "store_name": s["name"], "total": sum(x["price"] for x in lines),
                           "flagged_items": sum(1 for x in lines if x["flags"]), "lines": lines})
    totals.sort(key=lambda t: t["total"])
    best = totals[0] if totals else None
    saving = (totals[1]["total"] - best["total"]) if len(totals) > 1 else 0
    return {"source": "demo", "items": ids, "stores": totals, "cheapest": best, "saving_vs_next": saving}


@router.get("/notices")
def notices(status: str | None = None, kind: str | None = None) -> list[dict]:
    items = [n for n in D()["notices"] if (not status or n["status"] == status) and (not kind or n["kind"] == kind)]
    return [_notice_view(n) for n in sorted(items, key=lambda n: n["submitted_at"], reverse=True)]


@router.get("/notices/{nid}")
def notice(nid: str) -> dict:
    for n in D()["notices"]:
        if n["id"] == nid:
            return _notice_view(n)
    raise HTTPException(404, "Xabarnoma topilmadi")


class NoticeIn(BaseModel):
    kind: Literal["PRICE", "COMMISSION"]
    store_id: str
    product_id: str | None = None
    old: float
    new: float
    reason: str
    effective_at: str | None = None


@router.post("/notices")
def submit_notice(body: NoticeIn) -> dict:
    d = D()
    if body.kind == "PRICE":
        if not body.product_id or f"{body.product_id}|{body.store_id}" not in d["offers"]:
            raise HTTPException(400, "Bu do'konda bunday tovar yo'q")
        pname = _product(body.product_id)["name"]
    else:
        if body.store_id not in {m["id"] for m in d["marketplaces"]}:
            raise HTTPException(400, "Noma'lum marketplace")
        pname = None
    sname = next((s["name"] for s in [*d["stores"], *d["marketplaces"]] if s["id"] == body.store_id), body.store_id)
    minimum = 0 if body.kind == "COMMISSION" else 1
    if (not isfinite(body.old) or not isfinite(body.new) or not minimum <= body.old < body.new
            or (body.kind == "COMMISSION" and body.new > 100)):
        raise HTTPException(400, "Yangi qiymat oldingisidan katta va to‘g‘ri bo‘lishi kerak")
    sub = _now()
    try:
        eff = (datetime.fromisoformat(body.effective_at.replace("Z", "+00:00")) if body.effective_at is not None
               else sub + timedelta(hours=N.NOTICE_MIN_HOURS))
        if eff.tzinfo is None:
            raise ValueError("no time zone")
        eff = eff.astimezone(timezone.utc)
    except (ValueError, OverflowError):
        raise HTTPException(400, "Boshlanish vaqti noto‘g‘ri yoki vaqt mintaqasi ko‘rsatilmagan") from None
    if eff < sub:
        raise HTTPException(400, "Boshlanish vaqti o‘tib ketgan")
    lead = (eff - sub).total_seconds() / 3600
    if lead < N.NOTICE_MIN_HOURS:
        status, rec = "SUSPICIOUS", N.recommend("TOO_LATE", {"lead_hours": floor(lead * 10) / 10})
    elif body.kind == "COMMISSION" and N.commission_jump(body.old, body.new):
        status, rec = "PENDING", N.recommend("COMMISSION_JUMP")
    else:
        status, rec = "PENDING", N.recommend("PENDING")
    n = {"id": f"n_{len(d['notices']) + 1}", "kind": body.kind, "store_id": body.store_id, "store_name": sname,
         "product_id": body.product_id, "product_name": pname, "old": body.old, "new": body.new,
         "unit": "so'm" if body.kind == "PRICE" else "%", "reason": body.reason,
         "submitted_at": d["now"], "effective_at": eff.isoformat().replace("+00:00", "Z"),
         "status": status, "recommendation": rec, "source": "demo"}
    d["notices"].append(n)
    return _notice_view(n)


class ReviewIn(BaseModel):
    decision: Literal["confirm", "reject"]
    comment: str | None = None


@router.post("/notices/{nid}/review")
def review_notice(nid: str, body: ReviewIn) -> dict:
    for n in D()["notices"]:
        if n["id"] == nid:
            n["status"] = "APPROVED" if body.decision == "confirm" else "REJECTED"
            _REVIEWS.append({"notice_id": nid, "decision": body.decision, "comment": body.comment})
            return _notice_view(n)
    raise HTTPException(404, "Xabarnoma topilmadi")


@router.get("/violations")
def violations(kind: str | None = None, severity: str | None = None) -> list[dict]:
    return [v for v in D()["violations"] if (not kind or v["kind"] == kind) and (not severity or v["severity"] == severity)]


@router.get("/cartels")
def cartels() -> list[dict]:
    return [v for v in D()["violations"] if v["kind"] == "SYNC_INCREASE"]


@router.get("/commissions")
def commissions() -> dict[str, Any]:
    d = D()
    return {"source": "demo", "marketplaces": d["marketplaces"], "history": d["commission_history"],
            "notices": [_notice_view(n) for n in d["notices"] if n["kind"] == "COMMISSION"]}


@router.get("/index")
def index() -> dict:
    return {**D()["index"], "source": "demo"}
