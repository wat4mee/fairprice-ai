"""Разбор данных Uzum. Чистые функции — тестируются без сети.

Откуда данные (проверено 2 декабря 2026, см. docs/uzum-data-notes.md):
  * Поиск и каталог: GraphQL graphql.uzum.uz, операция MakeSearch_ItemsAndFilters.
    catalogCard.discovery.priceBlock.sellPrice.amount — текущая цена,
    catalogCard.discovery.priceBlock.fullPrice.amount — зачёркнутая «старая» цена.
  * Страница товара: цены рендерятся JavaScript'ом, берём document.body.innerText.
"""
from __future__ import annotations

import hashlib
import json
import re
from typing import Any

NUM = r"\d[\d   ]*\d|\d"


def to_int(s: str | None) -> int | None:
    if s is None:
        return None
    digits = re.sub(r"\D", "", s)
    return int(digits) if digits else None


def sha256_of(obj: Any) -> str:
    data = json.dumps(obj, ensure_ascii=False, sort_keys=True, separators=(",", ":"))
    return hashlib.sha256(data.encode("utf-8")).hexdigest()


def slugify(title: str) -> str:
    s = re.sub(r"[^a-z0-9]+", "-", title.lower()).strip("-")
    return s[:60] or "product"


# ------------------------------------------------------------ поиск (GraphQL)
def parse_search_response(payload: dict) -> list[dict]:
    """Ответ MakeSearch_ItemsAndFilters -> список карточек."""
    items = (((payload or {}).get("data") or {}).get("makeSearch") or {}).get("items") or []
    out: list[dict] = []
    for item in items:
        card = (item or {}).get("catalogCard") or {}
        d = card.get("discovery") or {}
        pb = d.get("priceBlock") or {}
        sell = (pb.get("sellPrice") or {}).get("amount")
        if sell is None:
            continue
        full = (pb.get("fullPrice") or {}).get("amount")
        inst_text = (((card.get("installmentPrice") or {}).get("priceBlock")) or {}).get("text")
        product_id = d.get("productId") or d.get("id")
        sku_id = d.get("defaultSkuId") or d.get("id")
        title = d.get("title") or ""
        feedback = d.get("feedback") or {}
        out.append({
            "store": "uzum",
            "product_id": str(product_id),
            "sku_id": str(sku_id),
            "id": f"uzum:{sku_id}",
            "title": title,
            # TODO(Muhammadshahzod): проверить, что такой URL открывает товар; иначе брать ссылку из DOM карточки.
            "url": f"https://uzum.uz/uz/product/{slugify(title)}-{product_id}?skuId={sku_id}",
            "price": int(sell),
            "old_price": int(full) if full and int(full) > 0 else None,
            "installment_monthly_from": to_int(inst_text),  # «467 499 so'mdan» — число месяцев тут неизвестно
            "rating": feedback.get("rating"),
            "reviews": feedback.get("quantity"),
            "raw": card,
        })
    return out


# ------------------------------------------------------------ страница товара (innerText)
_TITLE_RE = re.compile(r"(\d+)\s*so'mga\s*(\d+)%\s*chegirma", re.I)
_PRICE_BLOCK_RE = re.compile(rf"({NUM})\s*\n\s*so'm\s*\n\s*({NUM})?\s*\n", re.I)
_INSTALLMENT_RE = re.compile(rf"({NUM})\s*so'm\s*\n?\s*[×x]\s*(\d+)\s*oy", re.I)
_STOCK_RE = re.compile(rf"({NUM})\s*dona\s+xarid\s+qilish\s+mumkin", re.I)
_CARTS_RE = re.compile(rf"({NUM})\s*kishining\s+savatida", re.I)


def parse_product_text(text: str, title: str = "") -> dict:
    """document.body.innerText страницы товара Uzum -> поля снимка."""
    out: dict[str, Any] = {"price": None, "old_price": None, "shown_discount_pct": None,
                           "installment_monthly": None, "installment_months": None,
                           "stock_left": None, "in_carts": None}
    m = _TITLE_RE.search(title or "")
    if m:
        out["price"] = int(m.group(1))
        out["shown_discount_pct"] = float(m.group(2))
    m = _PRICE_BLOCK_RE.search(text)
    if m:
        out["price"] = out["price"] or to_int(m.group(1))
        old = to_int(m.group(2)) if m.group(2) else None
        if old and old > (out["price"] or 0):
            out["old_price"] = old
    m = _INSTALLMENT_RE.search(text)
    if m:
        out["installment_monthly"] = to_int(m.group(1))
        out["installment_months"] = int(m.group(2))
    m = _STOCK_RE.search(text)
    if m:
        out["stock_left"] = to_int(m.group(1))
    m = _CARTS_RE.search(text)
    if m:
        out["in_carts"] = to_int(m.group(1))
    return out


def clean_title(page_title: str) -> str:
    """'Apple iPhone 15 Pro ... 12399000 so'mga 33% chegirma bilan. Uzum Market' -> 'Apple iPhone 15 Pro ...'."""
    t = re.sub(r"\s*\d+\s*so'mga.*$", "", page_title or "", flags=re.I)
    t = re.sub(r"\s*[|.–-]?\s*Uzum Market\s*$", "", t, flags=re.I)
    return t.strip()


def parse_product_url(url: str) -> tuple[str | None, str | None]:
    """https://uzum.uz/uz/product/<slug>-<productId>?skuId=<sku> -> (productId, skuId)."""
    m = re.search(r"/product/[^/?#]*?-(\d+)(?:[/?#]|$)", url)
    product_id = m.group(1) if m else None
    s = re.search(r"[?&]skuId=(\d+)", url)
    return product_id, (s.group(1) if s else None)
