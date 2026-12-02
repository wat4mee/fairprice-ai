"""Второй магазин — Asaxiy (asaxiy.uz): рыночная цена тех же смартфонов для слоя B.

Цены есть прямо в HTML поиска (без JS), поэтому обычный HTTP-запрос, без браузера.
Щадяще: пауза между страницами, только публичные данные. Запуск: python -m collector.asaxiy
"""
from __future__ import annotations

import html
import logging
import re
import time
from urllib.parse import quote

import httpx

from .parsers import to_int

log = logging.getLogger("collector.asaxiy")
UA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 14_0) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36"
BASE = "https://asaxiy.uz"
PAUSE_S = 1.5

QUERIES = ["iphone 13", "iphone 14", "iphone 15", "iphone 16", "iphone 17", "samsung galaxy a", "samsung galaxy s",
           "xiaomi redmi", "redmi note", "poco", "honor"]

_NAME_RE = re.compile(r'product__item__info-title product-name-id-(\d+)">\s*([^<]+?)\s*</span>')
_PRICE_RE = re.compile(r'product-main-price-id-(\d+)">\s*([^<]+?)\s*<')
_OLD_RE = re.compile(r'product__item-old--price">\s*([^<]+?)\s*<')
_INST_RE = re.compile(r"([\d\s]+)\s*so['ʻ’]m\s*x\s*(\d+)\s*oy")
_HREF_RE = re.compile(r'href="(/uz/product/[^"#?]+|/product/[^"#?]+)"')


def parse_search_html(page: str) -> list[dict]:
    """HTML страницы поиска Asaxiy -> карточки в формате снимка collector.store."""
    out: list[dict] = []
    names = list(_NAME_RE.finditer(page))
    for i, m in enumerate(names):
        pid, title = m.group(1), html.unescape(m.group(2)).strip()
        start = names[i - 1].end() if i else 0
        end = names[i + 1].start() if i + 1 < len(names) else len(page)
        before, after = page[start:m.start()], page[m.end():end]
        price_m = next((p for p in _PRICE_RE.finditer(after) if p.group(1) == pid), None)
        price = to_int(price_m.group(2)) if price_m else None
        if not price:
            continue
        old_m = _OLD_RE.search(after[:price_m.start()]) if price_m else None
        old = to_int(old_m.group(1)) if old_m else None
        inst = _INST_RE.search(after)
        hrefs = _HREF_RE.findall(before)
        url = BASE + hrefs[-1] if hrefs else f"{BASE}/uz/product?key={quote(title)}"
        out.append({
            "id": f"asaxiy:{pid}", "store": "asaxiy", "product_id": pid, "url": url, "title": title,
            "price": price, "old_price": old if old and old > price else None,
            "installment_monthly": to_int(inst.group(1)) if inst else None,
            "installment_months": int(inst.group(2)) if inst else None,
            "stock_left": None, "in_carts": None,
            "raw": {"title": title, "price": price, "old_price": old, "url": url},
        })
    return out


def collect_search(query: str, pages: int = 2) -> list[dict]:
    cards: dict[str, dict] = {}
    with httpx.Client(headers={"User-Agent": UA, "Accept-Language": "uz"}, follow_redirects=True, timeout=30) as c:
        for page in range(1, pages + 1):
            r = c.get(f"{BASE}/uz/product", params={"key": query, "page": page})
            r.raise_for_status()
            found = parse_search_html(r.text)
            for x in found:
                cards[x["id"]] = x
            if not found:
                break
            time.sleep(PAUSE_S)
    log.info("asaxiy query=%r cards=%d", query, len(cards))
    return list(cards.values())


def one_round(conn) -> int:
    from ml.match import attrs

    from .store import insert_snapshot, upsert_product
    n = 0
    for q in QUERIES:
        try:
            cards = collect_search(q)
        except Exception as e:  # noqa: BLE001 — один запрос не должен ронять раунд
            log.error("asaxiy %r failed: %s", q, e)
            continue
        for x in cards:
            if not attrs(x["title"]):  # только телефоны с моделью и памятью: чехлы/кабели рынку не нужны
                continue
            upsert_product(conn, x, category="smartphones")
            insert_snapshot(conn, x["id"], x, source="asaxiy_search")
            n += 1
    return n


if __name__ == "__main__":
    logging.basicConfig(level=logging.INFO)
    from .store import connect
    conn = connect()
    print("snapshots:", one_round(conn))
    conn.close()
