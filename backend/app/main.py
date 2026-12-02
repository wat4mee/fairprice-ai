"""FairPrice AI — API (FastAPI). Контракт: docs/api-contract.md.

MOCK_MODE=1 — отдаёт примеры из backend/mocks, без БД и браузера (для фронтенда и бота).
"""
from __future__ import annotations

import json
import os
from datetime import datetime
from pathlib import Path
from typing import Any

from fastapi import FastAPI, HTTPException, Response
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from ml.analyze import analyze

MOCK_MODE = os.getenv("MOCK_MODE", "0") == "1"
MOCKS = Path(__file__).resolve().parent.parent / "mocks"

app = FastAPI(title="FairPrice AI", version="0.1.0")
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"])

from backend.app.labels import router as _labels_router  # noqa: E402 — ручная разметка и метрики

app.include_router(_labels_router)

# Панель инспектора (frontend/index.html, без сборки) — на том же адресе: /panel/
_FRONTEND = Path(__file__).resolve().parents[2] / "frontend"
if (_FRONTEND / "index.html").exists():
    from fastapi.responses import FileResponse, RedirectResponse
    from fastapi.staticfiles import StaticFiles

    app.mount("/panel", StaticFiles(directory=_FRONTEND, html=True), name="panel")

    @app.get("/", include_in_schema=False)
    def _root():
        # Публичная страница (frontend/landing.html); если её нет — сразу панель инспектора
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


def _extract_trusted_confirmation(snaps: list[dict]) -> tuple[Any, bool | None, bool | None]:
    """Адаптер: читает флаги подтверждения только из доверенных снимков БД (не из тела запроса).
    Неизвестные поля не подменяются; без подтверждённых сохранённых полей остаётся INSUFFICIENT_DATA."""
    if not snaps:
        return (None, None, None)
    last = snaps[-1]
    discount_start_confirmed = True if last.get("discount_start_confirmed") is True else None
    discount_started_at = last.get("discount_started_at") if discount_start_confirmed is True else None
    history_complete_confirmed = True if last.get("history_complete_confirmed") is True else None
    return (discount_started_at, discount_start_confirmed, history_complete_confirmed)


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
    return {"ok": True, "mock": MOCK_MODE, "time": datetime.utcnow().isoformat() + "Z"}


@app.post("/check")
async def check(body: CheckIn) -> dict:
    if MOCK_MODE:
        return _mock("check_example.json")
    if "uzum.uz" not in body.url:
        raise HTTPException(400, "Hozircha faqat uzum.uz havolalari qo'llab-quvvatlanadi")

    from collector.browser import collect_product
    from collector.parsers import parse_product_url
    from collector.store import connect, get_snapshots, insert_snapshot, upsert_product, upsert_seller

    product_id, sku_id = parse_product_url(body.url)
    if not product_id:
        raise HTTPException(400, "Havoladan tovar ID topilmadi")
    page = await collect_product(body.url)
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

    # АДАПТЕР (не полная интеграция): постоянное хранение seller_id, sku_id, terms и
    # подтверждённых флагов в БД/collector ещё не реализовано; живую БД не мигрирует.
    discount_started_at, discount_start_confirmed, history_complete_confirmed = _extract_trusted_confirmation(snaps)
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


@app.get("/sellers/{seller_id}")
def seller(seller_id: str) -> dict:
    # TODO(Muhammadshahzod + Umarxo'ja): статистика каталога продавца для слоя C.
    raise HTTPException(501, "Seller page: not implemented yet")
