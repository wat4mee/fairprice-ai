"""Do'kon portali (3-platforma): do'kon Excel/CSV yuklaydi, tizim tahlil qiladi va demo bazaga qo'shadi.

Shartnoma: docs/seller-api.md. Qo'shilgan do'kon va takliflar Xaridor (/consumer/*) va Qo'mita (/demo/*) API'larida o'zi ko'rinadi.
Saqlash: SELLER_DATA_DIR/state.json (Docker volume). Server qayta ishga tushsa restore() uni o'qib, do'kon va takliflarni
xotiradagi demo bazaga qayta qo'shadi; sintetik baza o'zi o'zgarmaydi.
"""
from __future__ import annotations

import csv
import io
import json
import logging
import os
import re
import statistics
import tempfile
import uuid
from datetime import datetime, timedelta, timezone
from math import isfinite
from pathlib import Path
from threading import RLock
from typing import Any, Literal

from fastapi import APIRouter, File, Form, HTTPException, UploadFile
from fastapi.responses import Response
from pydantic import BaseModel, Field
from rapidfuzz import fuzz

from backend.app import consumer
from backend.app.demo import D, _now
from demodata import i18n
from ml import notices as N

log = logging.getLogger("fairprice.seller")
router = APIRouter(prefix="/seller", tags=["seller"])

DATA_DIR = Path(os.environ.get("SELLER_DATA_DIR") or Path(__file__).resolve().parents[2] / "backend" / "data" / "seller")
LOCK = RLock()
UPLOADS: dict[str, dict] = {}
SELLERS: dict[str, dict] = {}
CHATS: dict[str, list[dict]] = {}
COMMITS: list[dict] = []
MAX_BYTES, MAX_ROWS, MAX_COMMISSION = 2 * 1024 * 1024, 500, 40.0
MATCH_MIN = 85
SYNTH = "DEMO MA'LUMOT — sintetik"
SUBCATEGORY_NEW = "Boshqa tovarlar"

_HEADERS = {
    "name": {"nom", "name", "nomi", "tovar", "tovarnomi", "наименование", "название", "товар"},
    "type": {"tur", "type", "kategoriya", "category", "turi", "категория", "тип"},
    "qty": {"soni", "qty", "miqdor", "stock", "qoldiq", "количество", "колво"},
    "price": {"narx", "price", "narxi", "цена"},
    "commission": {"foiz", "commission", "komissiya", "stavka", "комиссия", "ставка", "foizstavkasi"},
}
_CATEGORIES = {
    "food": {"oziqovqat", "oziq", "food", "еда", "продукты", "ovqat"},
    "electronics": {"elektronika", "texnika", "electronics", "техника", "электроника"},
    "medicine": {"dori", "dorivositalari", "dorilar", "medicine", "лекарства", "аптека", "doridarmon"},
}
_STORE_TYPE = {"food": "supermarket", "electronics": "electronics", "medicine": "pharmacy"}
_WORDS = {  # tur ko'rsatilmaganda nomdan taxminiy tur (aniq qoida: kafolatli, tasodifiy emas)
    "electronics": ("telefon", "noutbuk", "televizor", "planshet", "quloqchin", "kolonka", "monitor", "printer", "router",
                    "muzlatkich", "choynak", "dazmol", "konditsioner", "changyutgich", "kompyuter"),
    "medicine": ("tabl", "kaps", "sirop", "vitamin", "paratsetamol", "ibuprofen", "dori", "aspirin", "bint", "shprits", "tomchi"),
}


# ---------- saqlash ----------
def save() -> None:
    """Holatni diskka yozadi (atomik). Xato bo'lsa ishni to'xtatmaydi, faqat jurnalga yozadi."""
    try:
        with LOCK:
            notices = [n for n in D()["notices"] if n.get("seller_request")]
            payload = {"sellers": SELLERS, "chats": CHATS, "commits": COMMITS, "notices": notices}
            DATA_DIR.mkdir(parents=True, exist_ok=True)
            with tempfile.NamedTemporaryFile("w", encoding="utf-8", dir=DATA_DIR, delete=False, suffix=".tmp") as tmp:
                json.dump(payload, tmp, ensure_ascii=False)
                tmp.flush()
                os.fsync(tmp.fileno())
            os.replace(tmp.name, DATA_DIR / "state.json")
    except Exception:                                    # noqa: BLE001
        log.exception("seller state save failed")


def restore() -> int:
    """Diskdagi holatni o'qib, do'konlarni demo bazaga qayta qo'shadi. Qaytaradi: tiklangan do'konlar soni."""
    path = DATA_DIR / "state.json"
    try:
        saved = json.loads(path.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return 0
    with LOCK:
        d = D()
        have = {s["id"] for s in d["stores"]}
        restored = 0
        for c in saved.get("commits", []):
            if c["store_id"] in have:
                continue
            _apply(c["store_id"], c["store_name"], c["entries"], c.get("store_type", "supermarket"))
            COMMITS.append(c)
            restored += 1
        SELLERS.update(saved.get("sellers", {}))
        for sid, msgs in saved.get("chats", {}).items():
            CHATS.setdefault(sid, msgs)
        ids = {n["id"] for n in d["notices"]}
        d["notices"].extend(n for n in saved.get("notices", []) if n["id"] not in ids)
        consumer._index_for.cache_clear()
        return restored


# ---------- yuklash ----------
def _key(text: Any) -> str:
    return re.sub(r"[^\w]+", "", str(text or "").casefold().replace("ʻ", "'").replace("‘", "'").replace("’", "'"))


def _read_file(filename: str, raw: bytes) -> list[list[Any]]:
    name = (filename or "").lower()
    try:
        if name.endswith(".xlsx"):
            from openpyxl import load_workbook
            sheet = load_workbook(io.BytesIO(raw), read_only=True, data_only=True).worksheets[0]
            return [list(r) for r in sheet.iter_rows(values_only=True)]
        if name.endswith(".csv"):
            text = raw.decode("utf-8-sig")
            head = text.splitlines()[0] if text.strip() else ""
            delim = max(",;\t", key=head.count)
            return [list(r) for r in csv.reader(io.StringIO(text), delimiter=delim)]
    except Exception:                                    # noqa: BLE001
        raise HTTPException(400, "bad_file") from None
    raise HTTPException(400, "bad_file")


def _number(value: Any) -> float | None:
    if value is None or value == "":
        return None
    if isinstance(value, (int, float)):
        return float(value) if isfinite(float(value)) else None
    text = re.sub(r"[^\d,.\-]", "", str(value).replace("\xa0", " ")).replace(",", ".")
    if text.count(".") > 1:
        text = text.replace(".", "")
    try:
        number = float(text)
    except ValueError:
        return None
    return number if isfinite(number) else None


def _category(label: Any, name: str) -> str | None:
    k = _key(label)
    for code, words in _CATEGORIES.items():
        if k in words:
            return code
    low = name.casefold()
    for code, words in _WORDS.items():
        if any(w in low for w in words):
            return code
    return None


def _catalog() -> list[dict]:
    """Katalog turlari: nomlar (uz/ru/en) va ularning tovarlari."""
    d = D()
    by_base: dict[str, list[str]] = {}
    for p in d["products"]:
        by_base.setdefault(d["product_meta"][p[0]]["base"], []).append(p[0])
    out = []
    for base, pids in by_base.items():
        labels = i18n.BASE.get(base, (base, base, base))
        out.append({"base": base, "labels": [str(x).casefold() for x in {*labels, base}], "pids": pids,
                    "category": d["product_meta"][pids[0]]["category"]})
    return out


def _market(pid: str) -> dict | None:
    prices = [o["prices"][-1] for key, o in D()["offers"].items() if key.startswith(pid + "|")]
    if not prices:
        return None
    return {"median": round(statistics.median(prices)), "min": min(prices), "max": max(prices), "stores": len(prices)}


def _match(name: str, price: float, catalog: list[dict]) -> tuple[dict, float] | None:
    q = name.casefold().replace("ʻ", "'").replace("‘", "'").replace("’", "'")
    best, score = None, 0.0
    for item in catalog:
        s = max(fuzz.token_set_ratio(q, label) if len(label) > 3 else (100.0 if q == label else 0.0) for label in item["labels"])
        if s > score or (s == score and best and len(item["base"]) < len(best["base"])):
            best, score = item, s
    if not best or score < MATCH_MIN:
        return None
    pid = min(best["pids"], key=lambda p: abs(price - ((_market(p) or {"median": price})["median"])))
    return {"product_id": pid, "base": best["base"], "category": best["category"]}, round(score / 100, 2)


def _texts(lang: str) -> dict[str, str]:
    return {
        "uz": {"summary": "{ok} ta qatordan {matched} tasi katalogdagi tovarga mos tushdi, {new} tasi yangi tovar, {bad} tasida xato.",
               "high": "{name}: narx bozor medianasidan {pct}% yuqori", "low": "{name}: narx bozor medianasidan {pct}% past"},
        "ru": {"summary": "Из {ok} строк {matched} совпали с каталогом, {new} новых товаров, ошибок: {bad}.",
               "high": "{name}: цена выше медианы рынка на {pct}%", "low": "{name}: цена ниже медианы рынка на {pct}%"},
        "en": {"summary": "Of {ok} rows, {matched} matched the catalogue, {new} are new products, {bad} have errors.",
               "high": "{name}: price is {pct}% above the market median", "low": "{name}: price is {pct}% below the market median"},
    }[lang if lang in ("uz", "ru", "en") else "uz"]


def _analysis(lang: str, rows: list[dict]) -> dict:
    t = _texts(lang)
    ok = [r for r in rows if r["status"] != "invalid"]
    facts = {"ok": len(ok), "matched": sum(r["status"] == "matched" for r in ok),
             "new": sum(r["status"] == "new" for r in ok), "bad": len(rows) - len(ok)}
    warnings = []
    for r in ok:
        flag, m = r["price_flag"], r["market"]
        if flag in ("high", "low") and m:
            warnings.append(t[flag].format(name=r["name"], pct=abs(round((r["price"] / m["median"] - 1) * 100))))
    text, mode = t["summary"].format(**facts), "simple"
    try:                                       # Gemini faqat so'zlab beradi; raqamlar tekshiriladi, o'tmasa shablon
        from backend.app.assistant import client
        from ml.llm import narrative
        value, source, _ = narrative(client(), {**facts, "warnings": warnings[:5]}, lang if lang in ("uz", "ru", "en") else "uz", text,
                                     "Write 2 short sentences summarising this store's price-list check for an inspector. "
                                     "Use only the given numbers. Do not accuse anyone.")
        if source == "gemini":
            text, mode = value, "gemini"
    except Exception:                          # noqa: BLE001
        pass
    return {"mode": mode, "text": text, "warnings": warnings[:20]}


class CommitIn(BaseModel):
    upload_id: str = Field(max_length=40)


class RequestIn(BaseModel):
    store_id: str = Field(max_length=16)
    new_pct: float
    reason: str = Field(min_length=5, max_length=300)


class ChatIn(BaseModel):
    from_: Literal["seller", "inspector"] = Field(alias="from")
    text: str = Field(min_length=1, max_length=500)


@router.get("/template.csv")
def template() -> Response:
    body = "nom,tur,soni,narx,foiz\nSut,oziq-ovqat,40,6100,11\nTelefon,elektronika,5,3300000,11\nParatsetamol,dori,120,6200,11\n"
    return Response(body, media_type="text/csv; charset=utf-8", headers={"Content-Disposition": 'attachment; filename="fairprice_namuna.csv"'})


@router.post("/upload")
async def upload(file: UploadFile = File(...), store_name: str = Form(...), lang: str = Form("uz")) -> dict:
    name = store_name.strip()
    if not 2 <= len(name) <= 40:
        raise HTTPException(422, "store_name")
    raw = await file.read(MAX_BYTES + 1)
    if len(raw) > MAX_BYTES:
        raise HTTPException(400, "too_large")
    grid = [r for r in _read_file(file.filename or "", raw) if any(str(c or "").strip() for c in r)]
    if len(grid) < 2:
        raise HTTPException(400, "bad_file")
    if len(grid) - 1 > MAX_ROWS:
        raise HTTPException(400, "too_many_rows")
    cols: dict[str, int] = {}
    for i, h in enumerate(grid[0]):
        for field, names in _HEADERS.items():
            if _key(h) in names and field not in cols:
                cols[field] = i
    missing = [c for c in ("name", "price") if c not in cols]
    if missing:
        raise HTTPException(400, detail={"error": "missing_columns", "columns": missing})
    catalog, rows, seen, rates = _catalog(), [], set(), []
    for line, r in enumerate(grid[1:], start=2):
        def cell(f: str) -> Any:
            return r[cols[f]] if f in cols and cols[f] < len(r) else None

        item = {"line": line, "name": str(cell("name") or "").strip()[:120], "category": None, "qty": None, "price": None,
                "status": "invalid", "match": None, "market": None, "price_flag": None, "error": None}
        price, qty, rate = _number(cell("price")), _number(cell("qty")), _number(cell("commission"))
        if not item["name"]:
            item["error"] = "Nom bo'sh"
        elif price is None or price <= 0:
            item["error"] = "Narx noto'g'ri"
        elif qty is not None and (qty < 0 or qty != int(qty)):
            item["error"] = "Soni butun son (≥ 0) bo'lishi kerak"
        elif rate is not None and not 0 <= rate <= MAX_COMMISSION:
            item["error"] = f"Foiz 0–{int(MAX_COMMISSION)} oralig'ida bo'lishi kerak"
        if item["error"] is None:
            item["price"], item["qty"] = int(round(price)), int(qty or 0)
            matched = _match(item["name"], price, catalog)
            if matched:
                info, conf = matched
                if info["product_id"] in seen:
                    item["error"] = "Takroriy tovar"
                else:
                    seen.add(info["product_id"])
                    p = next(p for p in D()["products"] if p[0] == info["product_id"])
                    item.update(status="matched", category=info["category"], market=_market(info["product_id"]),
                                match={"product_id": info["product_id"], "name": info["base"], "pack": p[2], "confidence": conf})
            else:
                item.update(status="new", category=_category(cell("type"), item["name"]) or "food")
            if item["error"] is None and item["market"]:
                ratio = item["price"] / item["market"]["median"]
                item["price_flag"] = "high" if ratio >= 1.25 else "low" if ratio <= 0.7 else "ok"
            if item["error"] is None and rate is not None:
                rates.append(rate)
        if item["error"]:
            item.update(status="invalid", match=None, market=None, price_flag=None)
        rows.append(item)
    ok = [r for r in rows if r["status"] != "invalid"]
    uid = "u_" + uuid.uuid4().hex[:8]
    result = {"upload_id": uid, "store_name": name, "rows_total": len(rows), "rows_ok": len(ok), "rows_failed": len(rows) - len(ok),
              "commission_pct": round(statistics.median(rates), 1) if rates else None, "rows": rows,
              "ai": _analysis(lang, rows), "synthetic": True, "source": "demo", "note": SYNTH}
    with LOCK:
        UPLOADS[uid] = {"result": result, "committed": False}
    return result


# ---------- bazaga qo'shish ----------
def _ensure_names(base: str) -> None:
    i18n.BASE.setdefault(base, (base, base, base))
    i18n.SUBCATEGORY.setdefault(SUBCATEGORY_NEW, (SUBCATEGORY_NEW, "Прочие товары", "Other goods"))


def _apply(sid: str, name: str, entries: list[dict], store_type: str) -> None:
    """Do'kon, (yangi) tovarlar va takliflarni xotiradagi demo bazaga qo'shadi. Qayta chaqirilganda ham bir xil natija."""
    d = D()
    d["stores"].append({"id": sid, "name": name, "factor": 1.0, "type": store_type, "city": "Toshkent", "rating": 4.0})
    known = {p[0] for p in d["products"]}
    for e in entries:
        pid = e["pid"]
        if e.get("new") and pid not in known:
            _ensure_names(e["base"])
            d["products"].append((pid, e["base"], "1 dona", "dona", 1, e["price"], SUBCATEGORY_NEW))
            d["product_meta"][pid] = {"category": e["category"], "brand": "", "base": e["base"], "quality_score": 60}
            known.add(pid)
        qty = e["qty"]
        d["offers"][f"{pid}|{sid}"] = {
            "prices": [e["price"]] * 61, "old_price": None, "product_id": pid, "store_id": sid, "rating": 4.0,
            "installment": None, "stock_left": qty, "in_carts": 0,
            "counters": {"stock": [qty] * 19, "carts": [0] * 19, "step_hours": 4},
            "verdict": {"status": "NO_DISCOUNT", "reasons": [], "coverage": None}}
    consumer._index_for.cache_clear()


@router.post("/commit")
def commit(body: CommitIn) -> dict:
    with LOCK:
        up = UPLOADS.get(body.upload_id)
        if not up:
            raise HTTPException(404, "upload_not_found")
        if up["committed"]:
            raise HTTPException(409, "already_committed")
        res, d = up["result"], D()
        ok = [r for r in res["rows"] if r["status"] != "invalid"]
        if not ok:
            raise HTTPException(400, "nothing_to_add")
        n = max(int(s["id"][1:]) for s in d["stores"] if s["id"][1:].isdigit()) + 1
        sid = f"s{n:02d}"
        new_no = len([p for p in d["products"] if p[0].startswith("u")])
        entries = []
        for r in ok:
            if r["status"] == "matched":
                entries.append({"pid": r["match"]["product_id"], "price": r["price"], "qty": r["qty"], "new": False})
            else:
                new_no += 1
                entries.append({"pid": f"u{new_no:04d}", "base": r["name"][:1].upper() + r["name"][1:], "category": r["category"],
                                "price": r["price"], "qty": r["qty"], "new": True})
        kinds = [r["category"] for r in ok]
        store_type = _STORE_TYPE[max(set(kinds), key=kinds.count)]
        _apply(sid, res["store_name"], entries, store_type)
        up["committed"] = True
        COMMITS.append({"store_id": sid, "store_name": res["store_name"], "store_type": store_type, "entries": entries})
        SELLERS[sid] = {"store_id": sid, "store_name": res["store_name"], "commission_pct": res["commission_pct"] or 10.0,
                        "offers": len(ok), "created_at": d["now"]}
        CHATS[sid] = []
        save()
        return {"store_id": sid, "store_name": res["store_name"], "offers_added": len(ok),
                "products_added": sum(1 for e in entries if e["new"]), "commission_pct": SELLERS[sid]["commission_pct"],
                "visible_in": ["/app/", "/regulator/"], "source": "demo"}


@router.get("/stores")
def stores() -> list[dict]:
    with LOCK:
        return list(SELLERS.values())


@router.post("/commission-request")
def commission_request(body: RequestIn) -> dict:
    with LOCK:
        seller = SELLERS.get(body.store_id)
        if not seller:
            raise HTTPException(404, "store_not_found")
        if not isfinite(body.new_pct) or not seller["commission_pct"] < body.new_pct <= MAX_COMMISSION:
            raise HTTPException(400, "invalid_pct")
        d = D()
        eff = (_now() + timedelta(hours=N.NOTICE_MIN_HOURS)).astimezone(timezone.utc)
        rec = N.recommend("COMMISSION_JUMP") if N.commission_jump(seller["commission_pct"], body.new_pct) else N.recommend("PENDING")
        n = {"id": f"n_{len(d['notices']) + 1}", "kind": "COMMISSION", "store_id": body.store_id, "store_name": seller["store_name"],
             "sender_type": "seller", "synthetic_scenario": False, "category": "Do'kon komissiyasi", "product_id": None,
             "product_name": None, "old": seller["commission_pct"], "new": body.new_pct, "unit": "%", "reason": body.reason.strip(),
             "submitted_at": d["now"], "effective_at": eff.isoformat().replace("+00:00", "Z"), "status": "PENDING",
             "recommendation": rec, "source": "demo", "seller_request": True}
        d["notices"].append(n)
        CHATS.setdefault(body.store_id, []).append(
            _message("seller", f"Komissiya so'rovi: {seller['commission_pct']}% → {body.new_pct}%. Sabab: {n['reason']}"))
        save()
        return {"request_id": "r_" + uuid.uuid4().hex[:8], "status": "PENDING", "effective_at": n["effective_at"],
                "notice_id": n["id"], "source": "demo"}


def _message(sender: str, text: str) -> dict:
    return {"id": "m_" + uuid.uuid4().hex[:8], "from": sender, "text": text.strip(),
            "at": datetime.now(timezone.utc).isoformat().replace("+00:00", "Z")}


@router.get("/chat/{store_id}")
def chat_get(store_id: str) -> dict:
    with LOCK:
        if store_id not in SELLERS:
            raise HTTPException(404, "store_not_found")
        return {"store_id": store_id, "messages": list(CHATS.get(store_id, [])), "source": "demo"}


@router.post("/chat/{store_id}")
def chat_post(store_id: str, body: ChatIn) -> dict:
    with LOCK:
        if store_id not in SELLERS:
            raise HTTPException(404, "store_not_found")
        if not body.text.strip():
            raise HTTPException(422, "empty")
        msg = _message(body.from_, body.text)
        CHATS.setdefault(store_id, []).append(msg)
        if len(CHATS[store_id]) > 200:
            del CHATS[store_id][:-200]
        save()
        return msg
