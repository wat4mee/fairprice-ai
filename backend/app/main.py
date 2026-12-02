"""FairPrice AI — API (FastAPI). Контракт: docs/api-contract.md.

MOCK_MODE=1 — отдаёт примеры из backend/mocks, без БД и браузера (для фронтенда и бота).
"""
from __future__ import annotations

import asyncio
import json
import os
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

from fastapi import FastAPI, HTTPException, Response
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from ml.analyze import analyze

from .consumer import router as consumer_router

MOCK_MODE = os.getenv("MOCK_MODE", "0") == "1"
MOCKS = Path(__file__).resolve().parent.parent / "mocks"

CHECK_TIMEOUT_S = float(os.getenv("CHECK_TIMEOUT_S", "75"))  # сбор страницы обычно 30–60 с

app = FastAPI(title="FairPrice AI", version="0.1.0")
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"])
app.include_router(consumer_router)   # /consumer/* — sintetik baza, xotirada, DB shart emas

# Режим «только демо»: наружу отдаём лишь синтетические данные (/demo, /consumer, /regulator), реальная часть закрыта 404.
DEMO_ONLY = os.getenv("DEMO_ONLY", "0") == "1"
_DEMO_ALLOWED = ("/demo", "/consumer", "/regulator", "/health")


@app.middleware("http")
async def _demo_only_guard(request, call_next):
    path = request.url.path
    if DEMO_ONLY and path != "/" and not any(path == p or path.startswith(p + "/") for p in _DEMO_ALLOWED):
        from fastapi.responses import JSONResponse
        return JSONResponse({"detail": "Not Found"}, status_code=404)
    return await call_next(request)

from backend.app.labels import router as _labels_router  # noqa: E402 — ручная разметка и метрики

app.include_router(_labels_router)

from backend.app.demo import router as _demo_router  # noqa: E402 — демо-платформа, данные синтетические

app.include_router(_demo_router)

import importlib  # noqa: E402

for _mod in ("demo_protocol", "demo_import"):  # необязательные демо-роутеры (отдельные файлы Antigravity): есть файл — подключаем
    try:
        app.include_router(importlib.import_module(f"backend.app.{_mod}").router)
    except ModuleNotFoundError as _e:
        if _e.name != f"backend.app.{_mod}":
            raise

# Панель инспектора (frontend/index.html, без сборки) — на том же адресе: /panel/
_FRONTEND = Path(__file__).resolve().parents[2] / "frontend"
if (_FRONTEND / "index.html").exists():
    from fastapi.responses import FileResponse, RedirectResponse
    from fastapi.staticfiles import StaticFiles

    app.mount("/panel", StaticFiles(directory=_FRONTEND, html=True), name="panel")
    for _name in ("consumer", "regulator"):  # страницы демо-платформы: frontend/consumer, frontend/regulator
        if (_FRONTEND / _name).is_dir():
            app.mount(f"/{_name}", StaticFiles(directory=_FRONTEND / _name, html=True), name=_name)

    @app.get("/", include_in_schema=False)
    def _root():
        # Главная: выбор платформы демо (frontend/home.html); иначе старая страница Uzum, иначе панель
        for name in ("home.html", "landing.html"):
            if (_FRONTEND / name).exists():
                return FileResponse(_FRONTEND / name)
        return RedirectResponse("/panel/")

    @app.get("/uzum", include_in_schema=False)
    def _uzum_backup():
        # Запасная реальная часть (проверка ссылки Uzum), с главной не ссылаемся
        landing = _FRONTEND / "landing.html"
        return FileResponse(landing) if landing.exists() else RedirectResponse("/panel/")


class CheckIn(BaseModel):
    url: str


class ReviewIn(BaseModel):
    decision: str  # confirm | reject
    comment: str | None = None


STATUS_UZ = {
    "FACT": "Qoidabuzarlik raqamlar bilan tasdiqlandi",
    "SIGNAL": "Shubhali holat, inspektor tekshiruvi kerak",
    "INSUFFICIENT_DATA": "Xulosa uchun ma'lumot yetarli emas",
    "NORMAL": "Muammo topilmadi",
}


def summary_uz(result: dict) -> str:
    """Шаблонное резюме. TODO(Umarxo'ja): LLM (Gemini) по тем же фактам, с этим шаблоном как запасным."""
    head = STATUS_UZ[result["status"]]
    cov = result["coverage"]
    parts = [f"{head}. Kuzatildi: {cov['days_observed']} kun / {cov['days_required']}."]
    parts += [r["text"] for r in result["reasons"][:3]]
    return " ".join(parts)


def _mock(name: str) -> Any:
    return json.loads((MOCKS / name).read_text(encoding="utf-8"))


@app.get("/health")
def health() -> dict:
    return {"ok": True, "mock": MOCK_MODE, "time": datetime.now(timezone.utc).isoformat().replace("+00:00", "Z")}


def _cached_case(product_id: str | None, sku_id: str | None) -> dict | None:
    """Последний сохранённый анализ этого товара (когда Uzum недоступен с сервера).
    Сначала точный SKU, затем любой SKU того же товара. Помечаем, что это данные из базы, а не живой снимок."""
    if not product_id:
        return None
    try:
        from collector.store import connect
        conn = connect()
        row = conn.execute(
            """SELECT c.result_json, (SELECT max(s.ts) FROM snapshots s WHERE s.product_id = p.id) AS last_ts
                 FROM cases c JOIN products p ON p.id = c.product_id
                WHERE p.store = 'uzum' AND (p.id = %s OR p.product_id = %s)
                ORDER BY (p.id = %s) DESC, c.created_at DESC LIMIT 1""",
            (f"uzum:{sku_id}", product_id, f"uzum:{sku_id}")).fetchone()
        conn.close()
    except Exception:  # noqa: BLE001 — fallback не должен ломать основной ответ
        return None
    if not row:
        return None
    res = dict(row["result_json"])
    ts = row.get("last_ts")
    res["source"] = "cache"
    res["cache_note"] = ("Uzum hozir serverdan ochilmayapti — bazadagi oxirgi tahlil koʻrsatilmoqda"
                         + (f" ({str(ts)[:16]} UTC)" if ts else ""))
    return res


@app.post("/check")
async def check(body: CheckIn) -> dict:
    if MOCK_MODE:
        return _mock("check_example.json")
    if "uzum.uz" not in body.url:
        raise HTTPException(400, "Hozircha faqat uzum.uz havolalari qo'llab-quvvatlanadi")

    from collector.browser import collect_product
    from collector.parsers import UzumBlocked, parse_product_url
    from collector.store import connect, get_snapshots, insert_snapshot, upsert_product, upsert_seller

    product_id, sku_id = parse_product_url(body.url)
    if not product_id:
        raise HTTPException(400, "Havoladan tovar ID topilmadi")
    try:  # сервер в датацентре: Uzum может блокировать IP — отвечаем быстро и понятно, а не висим
        page = await asyncio.wait_for(collect_product(body.url), CHECK_TIMEOUT_S)
    except UzumBlocked:
        cached = _cached_case(product_id, sku_id)  # товар уже есть в базе — отдаём последний анализ
        if cached:
            return cached
        raise HTTPException(503, "Uzum hozir bu serverdan ochilmayapti. Bazadagi tovarlardan birini tanlang.")
    except asyncio.TimeoutError:
        cached = _cached_case(product_id, sku_id)
        if cached:
            return cached
        raise HTTPException(504, "Uzum sahifasi o'z vaqtida ochilmadi. Birozdan keyin urinib ko'ring.")
    if not page.get("price"):
        raise HTTPException(502, "Sahifadan narx o'qilmadi")

    _, final_sku = parse_product_url(page["url"])
    pid = f"uzum:{final_sku or sku_id or product_id}"
    conn = connect()
    seller = page.get("seller")
    seller_id = upsert_seller(conn, seller) if seller else None
    upsert_product(conn, {"id": pid, "store": "uzum", "product_id": product_id,
                          "url": page["url"], "title": page["title"]}, seller_id=seller_id)
    insert_snapshot(conn, pid, page, source="product_page")
    snaps = get_snapshots(conn, pid)

    # Рынок: цены сопоставленных товаров (таблица matches заполняется ML-модулем Umarxo'ja).
    market_rows = conn.execute(
        """SELECT DISTINCT ON (m.other_product_id) s.price
             FROM matches m JOIN snapshots s ON s.product_id = m.other_product_id
            WHERE m.product_id = %s ORDER BY m.other_product_id, s.ts DESC""", (pid,)).fetchall()
    from ml.build_cases import robust_market  # те же правила, что в пакетной проверке: ≥3 предложения, без выбросов
    market_prices = robust_market([r["price"] for r in market_rows])
    # Цены официальных магазинов (taqqoz.uz): список «от дешёвого к дорогому» + рынок для слоя B
    official = None
    try:
        from collector.taqqoz import offers_for
        official = offers_for(page["title"])
    except Exception:  # noqa: BLE001 — taqqoz недоступен: проверка идёт без него
        official = None
    if official and official["offers"] and official["memory_gb"]:  # без памяти — только справочно
        market_prices = robust_market([r["price"] for r in market_rows] + [o["price"] for o in official["offers"]])

    # Флаги подтверждения — только из сохранённых сборщиком полей снимка, не из тела запроса.
    from ml.trusted import trusted_confirmation
    discount_started_at, discount_start_confirmed, history_complete_confirmed = trusted_confirmation(snaps)
    result = analyze(
        snaps,
        shown_discount_pct=page.get("shown_discount_pct"),
        market_prices=market_prices,
        discount_started_at=discount_started_at,
        discount_start_confirmed=discount_start_confirmed,
        history_complete_confirmed=history_complete_confirmed,
    )
    case_no = conn.execute(  # max, а не count: id пакетных кейсов (ml.build_cases) не должны совпасть
        "SELECT COALESCE(MAX(NULLIF(regexp_replace(id, '\\D', '', 'g'), '')::int), 0) + 1 AS n FROM cases").fetchone()["n"]
    case_id = f"c_{case_no}"
    product = conn.execute("SELECT title, store, url, category FROM products WHERE id = %s", (pid,)).fetchone()
    response = {
        "case_id": case_id,
        "product": dict(product),
        "seller": ({"id": seller["id"], "name": seller.get("name"),
                    "on_platform_since": seller.get("on_platform_since"),
                    "rating": seller.get("rating"), "orders": seller.get("orders")} if seller else None),
        **result,
        "summary_uz": "",
        "protocol_url": f"/cases/{case_id}/protocol.pdf",
        "official_offers": official,
    }
    response["summary_uz"] = summary_uz(response)
    from psycopg.types.json import Jsonb
    conn.execute(
        """INSERT INTO cases (id, product_id, status, reasons_json, coverage_days, result_json)
           VALUES (%s, %s, %s, %s, %s, %s)""",
        (case_id, pid, result["status"], Jsonb(result["reasons"]),
         result["coverage"]["days_observed"], Jsonb(response)))
    conn.close()
    return response


@app.get("/cases")
def list_cases(status: str | None = None, category: str | None = None, limit: int = 100) -> list[dict]:
    if MOCK_MODE:
        return _mock("cases_example.json")
    from collector.store import connect
    conn = connect()
    q = """SELECT c.id AS case_id, c.status, c.coverage_days, c.created_at,
                  p.title, p.store, p.category, c.result_json->'prices' AS prices
             FROM cases c JOIN products p ON p.id = c.product_id WHERE TRUE"""
    params: list[Any] = []
    if status:
        q += " AND c.status = %s"; params.append(status)
    if category:
        q += " AND p.category = %s"; params.append(category)
    q += " ORDER BY CASE c.status WHEN 'FACT' THEN 0 WHEN 'SIGNAL' THEN 1 ELSE 2 END, c.created_at DESC LIMIT %s"
    params.append(limit)
    rows = conn.execute(q, params).fetchall()
    conn.close()
    return rows


@app.get("/cases/{case_id}")
def get_case(case_id: str) -> dict:
    if MOCK_MODE:
        return {**_mock("check_example.json"), "history": _mock("history_example.json")}
    from collector.store import connect
    conn = connect()
    row = conn.execute("SELECT product_id, result_json FROM cases WHERE id = %s", (case_id,)).fetchone()
    if not row:
        conn.close()
        raise HTTPException(404, "Case not found")
    hist = conn.execute("SELECT ts, price, old_price FROM snapshots WHERE product_id = %s ORDER BY ts",
                        (row["product_id"],)).fetchall()
    conn.close()
    return {**row["result_json"], "history": hist}


@app.post("/cases/{case_id}/review")
def review(case_id: str, body: ReviewIn) -> dict:
    if body.decision not in ("confirm", "reject"):
        raise HTTPException(400, "decision: confirm | reject")
    if MOCK_MODE:
        return {"ok": True}
    from collector.store import connect
    conn = connect()
    conn.execute("INSERT INTO reviews (case_id, decision, comment) VALUES (%s, %s, %s)",
                 (case_id, body.decision, body.comment))
    conn.close()
    return {"ok": True}


@app.get("/stats")
def stats() -> dict:
    """KPI для панели."""
    if MOCK_MODE:
        return {"products": 1, "snapshots": 1, "cases": 1, "FACT": 1, "SIGNAL": 0, "_note": "MOCK"}
    from collector.store import connect
    conn = connect()
    r = conn.execute("""SELECT (SELECT count(*) FROM products) AS products,
                               (SELECT count(*) FROM snapshots) AS snapshots,
                               (SELECT count(*) FROM cases) AS cases,
                               (SELECT count(*) FROM cases WHERE status='FACT') AS "FACT",
                               (SELECT count(*) FROM cases WHERE status='SIGNAL') AS "SIGNAL" """).fetchone()
    conn.close()
    return r


@app.get("/cases/{case_id}/protocol.pdf")
def protocol(case_id: str) -> Response:
    """PDF-протокол кейса (шаблон Temurbek, WeasyPrint). SHA-256 — хеш последнего снимка товара."""
    from collector.parsers import sha256_of
    from .protocol import render_protocol

    if MOCK_MODE:
        case, history = _mock("check_example.json"), _mock("history_example.json")
        digest = sha256_of(case)  # в моках настоящего снимка нет; в PDF стоит водяной знак NAMUNA
    else:
        from collector.store import connect
        conn = connect()
        row = conn.execute("SELECT product_id, result_json FROM cases WHERE id = %s", (case_id,)).fetchone()
        if not row:
            conn.close()
            raise HTTPException(404, "Case not found")
        history = conn.execute("SELECT ts, price, old_price FROM snapshots WHERE product_id = %s ORDER BY ts",
                               (row["product_id"],)).fetchall()
        last = conn.execute("SELECT sha256 FROM snapshots WHERE product_id = %s ORDER BY ts DESC LIMIT 1",
                            (row["product_id"],)).fetchone()
        conn.close()
        case, digest = row["result_json"], (last or {}).get("sha256") or ""
    try:
        pdf = render_protocol(case, history, digest)
    except OSError as e:  # нет pango в системе — см. Dockerfile
        raise HTTPException(500, f"PDF render failed: {e}") from e
    return Response(pdf, media_type="application/pdf",
                    headers={"Content-Disposition": f'inline; filename="protocol_{case_id}.pdf"'})


INDEX_FORMULA = (
    "100 × (halol kartochkalar) / (bozor bilan solishtirilgan kartochkalar). Faqat chizilgan narxi bor Uzum kartochkalari, "
    "bozorda ≥3 taklif yoki rasmiy doʻkon narxi (xotira aniq) boʻlsa. Halol = “eski” narx bozordagi eng yuqori narxdan "
    "5% dan oshmaydi. Solishtirib boʻlmaydiganlar hisobga olinmaydi."
)
INDEX_MARGIN = 1.05  # как MARKET_MAX_MARGIN в слое B


def _reference_max(market: dict | None, official: dict | None) -> float | None:
    """Верхняя граница рынка: max(рынок Uzum при ≥3 предложениях, официальные магазины при известной памяти)."""
    refs: list[float] = []
    if market and (market.get("matches") or 0) >= 3 and market.get("max"):
        refs.append(float(market["max"]))
    if official and official.get("memory_gb") and official.get("offers"):
        refs.extend(float(o["price"]) for o in official["offers"] if o.get("price"))
    return max(refs) if refs else None


def compute_fair_index(rows: list[dict[str, Any]]) -> dict[str, Any]:
    """«Индекс честных скидок» (0..100). Раньше считался по статусу NORMAL — но карточки со скидкой без
    30-дневной истории получают INSUFFICIENT_DATA, и индекс выходил 0. Теперь — по рыночному сравнению."""
    total_ok = total = 0
    cats: dict[str, list[int]] = {}  # category -> [ok, total]
    for r in rows:
        prices = r.get("prices") or {}
        old, cur = prices.get("old"), prices.get("current")
        if not old or not cur or old <= cur:
            continue
        ref = _reference_max(r.get("market"), r.get("official_offers"))
        if ref is None:
            continue
        bucket = cats.setdefault(r.get("category") or "boshqa", [0, 0])
        bucket[1] += 1
        total += 1
        if old <= ref * INDEX_MARGIN:
            bucket[0] += 1
            total_ok += 1
    score = round(100 * total_ok / total, 1) if total else None
    by_category = [
        {"category": cat, "score": round(100 * n / c, 1), "cases": c}
        for cat, (n, c) in sorted(cats.items(), key=lambda kv: (-kv[1][1], kv[0]))
    ]
    return {"score": score, "cases": total, "by_category": by_category, "formula": INDEX_FORMULA}


@app.get("/index")
def fair_index() -> dict[str, Any]:
    """Halol chegirmalar indeksi (0..100) va kategoriyalar kesimi."""
    if MOCK_MODE:
        return {
            "score": None, "cases": 0,
            "by_category": [],
            "formula": INDEX_FORMULA,
            "_note": "MOCK",
        }
    from collector.store import connect

    conn = connect()
    try:
        rows = conn.execute(
            """SELECT p.category, c.status, c.result_json->'prices' AS prices,
                      c.result_json->'market' AS market, c.result_json->'official_offers' AS official_offers
                 FROM cases c
                 JOIN products p ON p.id = c.product_id
                WHERE p.store = 'uzum'"""
        ).fetchall()
        return compute_fair_index(rows)
    finally:
        conn.close()


@app.get("/sellers/{seller_id}")
def seller(seller_id: str) -> dict[str, Any]:
    """Страница и статистика каталога продавца для слоя C."""
    if MOCK_MODE:
        ex = _mock("check_example.json")
        return {
            "seller": ex.get("seller") or {"id": seller_id, "store": "uzum", "name": seller_id, "on_platform_since": None},
            "stats": {
                "products": 1,
                "discounted_share": 1.0,
                "same_ratio_share": 0.0,
                "median_discount_pct": 33.0,
                "on_platform_since": "2024-05-05",
            },
            "cases": [{"case_id": ex["case_id"], "status": ex["status"], "title": ex["product"]["title"], "prices": ex["prices"]}],
            "_note": "MOCK",
        }
    from collector.store import connect
    from ml.sellers import seller_stats

    conn = connect()
    try:
        s = conn.execute(
            "SELECT id, store, name, on_platform_since FROM sellers WHERE id = %s",
            (seller_id,),
        ).fetchone()
        if not s:
            raise HTTPException(404, "Seller not found")
        seller_obj = dict(s)
        if seller_obj.get("on_platform_since") is not None:
            seller_obj["on_platform_since"] = str(seller_obj["on_platform_since"])
        stats_obj = seller_stats(conn, seller_id)
        cases_rows = conn.execute(
            """SELECT c.id AS case_id, c.status, p.title, c.result_json->'prices' AS prices
                 FROM cases c
                 JOIN products p ON p.id = c.product_id
                WHERE p.seller_id = %s
                ORDER BY CASE c.status WHEN 'FACT' THEN 0 WHEN 'SIGNAL' THEN 1 ELSE 2 END, c.created_at DESC""",
            (seller_id,),
        ).fetchall()
        return {"seller": seller_obj, "stats": stats_obj, "cases": [dict(r) for r in cases_rows]}
    finally:
        conn.close()
