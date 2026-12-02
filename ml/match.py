"""Сопоставление товаров (слой B): один и тот же смартфон у разных продавцов.

Строгий подход (precision важнее recall):
1. regex выделяет бренд, линейку/модель и объём памяти — они должны совпасть полностью;
2. аксессуары (чехлы, стёкла, кабели) отбрасываются;
3. rapidfuzz по нормализованным названиям — дополнительный фильтр от явно разных товаров.
Пары пишутся в matches(product_id, other_product_id, score). Запуск: python -m ml.match
"""
from __future__ import annotations

import logging
import re
from collections import defaultdict

from rapidfuzz import fuzz

log = logging.getLogger("ml.match")

MIN_TITLE_SCORE = 55          # token_set_ratio нормализованных названий
STORAGE_OK = {64, 128, 256, 512, 1024}

_ACCESSORY = re.compile(
    r"g[‘'’`ʻ]?ilof|chexol|chehol|чехол|uchun|himoya|oyna|steklo|стекло|plyonka|plenka|kabel|zaryad|adapter|"
    r"naushnik|quloqchin|qopqoq|korpus|ushlagich|derjatel|case|cover|strap|remeshok|soat|watch|planshet|tab\b|pad\b|"
    # б/у и восстановленные — другой товар, их цену с новыми не сравниваем
    r"\bb\s*/\s*[au]\b|б\s*/\s*у|ishlatilgan|refurb|восстановлен|qayta\s*tiklangan|\bused\b",
    re.I)

_MODELS: list[tuple[str, re.Pattern]] = [
    ("apple", re.compile(r"iphone\s*(\d{2})\s*(pro\s*max|pro|plus|mini|e)?\b", re.I)),
    ("samsung", re.compile(r"galaxy\s*(z\s*(?:fold|flip)\s*\d|[asm]\s?\d{1,2}|s\s?\d{2})\s*(ultra|plus|\+|fe|edge)?\b", re.I)),
    ("xiaomi", re.compile(r"\b(redmi\s*note|redmi|poco)\s*([a-z]?\d{1,2}[a-z]?)\s*(pro\s*\+|pro\s*plus|pro|ultra|s)?\b", re.I)),
    ("honor", re.compile(r"\bhonor\s*(x\d{1,2}[a-z]?|magic\s*\d+|\d{2,3})\s*(lite|pro|plus)?\b", re.I)),
]


def _norm(s: str) -> str:
    return re.sub(r"\s+", " ", re.sub(r"[^\w+ ]", " ", s.lower())).strip()


def storage_gb(title: str) -> int | None:
    """Минимальный объём памяти из названия (листинг с несколькими объёмами показывает цену младшего)."""
    t = title.lower()
    vals = [int(m) for m in re.findall(r"\d{1,2}\s*/\s*(\d{2,4})\b", t)]
    vals += [int(m) for m in re.findall(r"(\d{2,4})\s*(?:gb|гб|gigabayt)", t)]
    vals += [int(m) * 1024 for m in re.findall(r"\b([12])\s*(?:tb|тб)\b", t)]
    vals = [v for v in vals if v in STORAGE_OK]
    return min(vals) if vals else None


def model_attrs(title: str) -> dict | None:
    """Бренд и модель без требования памяти (для справочных цен taqqoz; память может быть None)."""
    if _ACCESSORY.search(title):
        return None
    for brand, rx in _MODELS:
        m = rx.search(title)
        if m:
            model = _norm(" ".join(g for g in m.groups() if g)).replace(" ", "").replace("proplus", "pro+")
            return {"brand": brand, "model": model, "memory": storage_gb(title)}
    return None


def attrs(title: str) -> dict | None:
    """(бренд, модель, память) или None, если это не телефон / не хватает атрибутов."""
    if _ACCESSORY.search(title):
        return None
    mem = storage_gb(title)
    if not mem:
        return None
    for brand, rx in _MODELS:
        m = rx.search(title)
        if m:
            model = _norm(" ".join(g for g in m.groups() if g)).replace(" ", "")
            model = model.replace("proplus", "pro+").replace("promax", "promax")
            return {"brand": brand, "model": model, "memory": mem}
    return None


def build_matches(conn) -> dict[str, int]:
    rows = conn.execute("SELECT id, title FROM products WHERE category = 'smartphones'").fetchall()
    groups: dict[tuple, list[dict]] = defaultdict(list)
    for r in rows:
        a = attrs(r["title"])
        if not a:
            continue
        conn.execute("UPDATE products SET brand = %s, model = %s WHERE id = %s", (a["brand"], a["model"], r["id"]))
        groups[(a["brand"], a["model"], a["memory"])].append({"id": r["id"], "t": _norm(r["title"])})
    conn.execute("DELETE FROM matches")
    pairs = 0
    for items in groups.values():
        for x in items:
            for y in items:
                if x["id"] == y["id"]:
                    continue
                score = fuzz.token_set_ratio(x["t"], y["t"])
                if score >= MIN_TITLE_SCORE:
                    conn.execute("INSERT INTO matches (product_id, other_product_id, score) VALUES (%s, %s, %s) "
                                 "ON CONFLICT DO NOTHING", (x["id"], y["id"], score / 100))
                    pairs += 1
    stats = {"phones": sum(len(v) for v in groups.values()), "groups": len(groups),
             "groups_2plus": sum(1 for v in groups.values() if len(v) > 1), "pairs": pairs}
    log.info("matches: %s", stats)
    return stats


if __name__ == "__main__":
    logging.basicConfig(level=logging.INFO)
    from collector.store import connect
    c = connect()
    print(build_matches(c))
    c.close()
