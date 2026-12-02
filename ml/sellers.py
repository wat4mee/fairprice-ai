"""FairPrice AI — статистика каталога продавца для слоя C.

Считает агрегаты по последнему снимку каждого товара продавца.
"""
from __future__ import annotations

from statistics import median
from typing import Any

RATIO_TOLERANCE = 0.01  # ±1% допуск совпадения коэффициента old_price / price


def seller_stats(conn: Any, seller_id: str | None) -> dict[str, Any]:
    """Возвращает статистику каталога продавца по последнему снимку каждого товара."""
    if not seller_id:
        return {
            "products": 0,
            "discounted_share": 0.0,
            "same_ratio_share": 0.0,
            "median_discount_pct": None,
            "on_platform_since": None,
        }

    srow = conn.execute(
        "SELECT on_platform_since FROM sellers WHERE id = %s",
        (seller_id,),
    ).fetchone()
    since = str(srow["on_platform_since"]) if srow and srow.get("on_platform_since") is not None else None

    rows = conn.execute(
        """SELECT DISTINCT ON (p.id) p.id, s.price, s.old_price
             FROM products p
             JOIN snapshots s ON s.product_id = p.id
            WHERE p.seller_id = %s
            ORDER BY p.id, s.ts DESC""",
        (seller_id,),
    ).fetchall()

    products = len(rows)
    if products == 0:
        return {
            "products": 0,
            "discounted_share": 0.0,
            "same_ratio_share": 0.0,
            "median_discount_pct": None,
            "on_platform_since": since,
        }

    ratios: list[float] = []
    discounts: list[float] = []
    for r in rows:
        price = r.get("price")
        old_price = r.get("old_price")
        if old_price is not None and price is not None and price > 0 and old_price > price:
            ratios.append(old_price / price)
            discounts.append((old_price - price) / old_price * 100)

    discounted_share = round(len(ratios) / products, 4)
    median_discount_pct = round(median(discounts), 1) if discounts else None

    same_ratio_share = 0.0
    if len(ratios) >= 2:
        best = max(sum(1 for x in ratios if abs(x - ref) / ref <= RATIO_TOLERANCE) for ref in ratios)
        if best >= 2:
            same_ratio_share = round(best / products, 4)

    return {
        "products": products,
        "discounted_share": discounted_share,
        "same_ratio_share": same_ratio_share,
        "median_discount_pct": median_discount_pct,
        "on_platform_since": since,
    }
