"""Пакетная проверка: по всем товарам со снимками считает analyze() и обновляет таблицу cases.

Один кейс на товар (id не меняется между прогонами), результат в формате ответа POST /check.
Запуск:  python -m ml.build_cases      (collector.run вызывает его после каждого раунда)
"""
from __future__ import annotations

import logging

from psycopg.types.json import Jsonb

from collector.store import connect, get_snapshots
from ml.analyze import analyze
from ml.sellers import seller_stats
from ml.trusted import trusted_confirmation

log = logging.getLogger("ml.build_cases")

STATUS_UZ = {
    "FACT": "Qoidabuzarlik raqamlar bilan tasdiqlandi",
    "SIGNAL": "Shubhali holat, inspektor tekshiruvi kerak",
    "INSUFFICIENT_DATA": "Xulosa uchun ma'lumot yetarli emas",
    "NORMAL": "Muammo topilmadi",
}


def _summary(result: dict) -> str:
    cov = result["coverage"]
    parts = [f"{STATUS_UZ[result['status']]}. Kuzatildi: {cov['days_observed']} kun / {cov['days_required']}."]
    return " ".join(parts + [r["text"] for r in result["reasons"][:3]])


def _shown_pct(snap: dict) -> float | None:
    # Процент со страницы товара есть только в снимках product_page; иначе слой A сверяет цены сам.
    raw = snap.get("raw_json") or {}
    v = raw.get("shown_discount_pct") if isinstance(raw, dict) else None
    return float(v) if v is not None else None


MIN_MARKET = 3  # меньше 3 сопоставленных предложений — рынок не считаем (precision)


def robust_market(prices: list[int]) -> list[int]:
    """Цены рынка без выбросов: только в пределах [0.5, 2] × медианы, и не меньше MIN_MARKET штук."""
    if len(prices) < MIN_MARKET:
        return []
    s = sorted(prices)
    med = s[len(s) // 2]
    kept = [p for p in s if 0.5 * med <= p <= 2 * med]
    return kept if len(kept) >= MIN_MARKET else []


def build(conn=None) -> dict[str, int]:
    own = conn is None
    conn = conn or connect()
    products = conn.execute(
        """SELECT p.id, p.title, p.store, p.url, p.category, p.seller_id
             FROM products p WHERE p.store = 'uzum'  -- Asaxiy и др. — только рыночная цена, их не проверяем
              AND EXISTS (SELECT 1 FROM snapshots s WHERE s.product_id = p.id)""").fetchall()
    conn.execute("DELETE FROM cases WHERE product_id IN (SELECT id FROM products WHERE store <> 'uzum')")
    counts: dict[str, int] = {}
    seller_cache: dict[str, dict] = {}
    for p in products:
        snaps = get_snapshots(conn, p["id"])
        mrows = conn.execute(
            """SELECT DISTINCT ON (m.other_product_id) s.price, o.store
                 FROM matches m JOIN snapshots s ON s.product_id = m.other_product_id
                 JOIN products o ON o.id = m.other_product_id
                WHERE m.product_id = %s ORDER BY m.other_product_id, s.ts DESC""", (p["id"],)).fetchall()
        market = [r["price"] for r in mrows]
        official = None
        if p["category"] == "smartphones":
            try:  # официальные магазины (taqqoz.uz, кеш 1 ч на модель)
                from collector.taqqoz import offers_for
                official = offers_for(p["title"])
            except Exception as e:  # noqa: BLE001
                log.warning("taqqoz failed for %s: %s", p["id"], e)
        if official and official["offers"] and official["memory_gb"]:  # без памяти — только справочно
            market = market + [o["price"] for o in official["offers"]]
        started, start_ok, hist_ok = trusted_confirmation(snaps)  # из сохранённых полей снимка
        sid = p.get("seller_id")
        if sid and sid not in seller_cache:
            seller_cache[sid] = seller_stats(conn, sid)
        s_stats = seller_cache.get(sid) if sid else None
        result = analyze(snaps, shown_discount_pct=_shown_pct(snaps[-1]), market_prices=robust_market(market),
                         seller_stats=s_stats,
                         discount_started_at=started, discount_start_confirmed=start_ok,
                         history_complete_confirmed=hist_ok)
        row = conn.execute("SELECT id FROM cases WHERE product_id = %s ORDER BY created_at DESC LIMIT 1",
                           (p["id"],)).fetchone()
        if row:
            case_id = row["id"]
        else:
            n = conn.execute(
                "SELECT COALESCE(MAX(NULLIF(regexp_replace(id, '\\D', '', 'g'), '')::int), 0) + 1 AS n FROM cases"
            ).fetchone()["n"]
            case_id = f"c_{n}"
        seller = None
        if p["seller_id"]:
            s = conn.execute("SELECT id, name, on_platform_since FROM sellers WHERE id = %s",
                             (p["seller_id"],)).fetchone()
            seller = dict(s) if s else None
            if seller and seller.get("on_platform_since"):
                seller["on_platform_since"] = str(seller["on_platform_since"])
        response = {
            "case_id": case_id,
            "product": {k: p[k] for k in ("title", "store", "url", "category")},
            "seller": seller,
            **result,
            "protocol_url": f"/cases/{case_id}/protocol.pdf",
            "official_offers": official,
        }
        if response.get("market") and response["market"].get("matches"):
            response["market"]["stores"] = sorted({r["store"] for r in mrows})  # откуда рыночная цена
        response["summary_uz"] = _summary(response)
        conn.execute(
            """INSERT INTO cases (id, product_id, status, reasons_json, coverage_days, result_json)
               VALUES (%s, %s, %s, %s, %s, %s)
               ON CONFLICT (id) DO UPDATE SET status = EXCLUDED.status, reasons_json = EXCLUDED.reasons_json,
                   coverage_days = EXCLUDED.coverage_days, result_json = EXCLUDED.result_json""",
            (case_id, p["id"], result["status"], Jsonb(result["reasons"]),
             result["coverage"]["days_observed"], Jsonb(response)))
        counts[result["status"]] = counts.get(result["status"], 0) + 1
    if own:
        conn.close()
    log.info("cases: %s", counts)
    return counts


if __name__ == "__main__":
    logging.basicConfig(level=logging.INFO)
    print(build())
