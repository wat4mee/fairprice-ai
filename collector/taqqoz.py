"""Цены официальных магазинов с taqqoz.uz (агрегатор: Idea, Mediapark, Texnomart, Asaxiy, Olcha …).

Правила сайта соблюдаем: /search запрещён в robots.txt, поэтому страницу товара находим по sitemap.xml
(разрешено) и читаем только /uz/detail/<slug>. Кеш: sitemap — 12 ч, предложения — 1 ч.
offers_for(title) -> [{store, price, url, storage_gb, stock}] по возрастанию цены.
"""
from __future__ import annotations

import json
import logging
import re
import time

import httpx

log = logging.getLogger("collector.taqqoz")
UA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 14_0) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36"
BASE = "https://taqqoz.uz"
_SITEMAP_TTL, _OFFERS_TTL = 12 * 3600, 3600
_cache: dict[str, tuple[float, object]] = {}

_OFFER_RE = re.compile(
    r'"price":"(\d+)","website":\{"id":\d+,"name":"([^"]+)".*?"link_to_product":"([^"]+)".*?'
    r'"storage_gb":(\d+|null),"stock":"(\w+)"', re.S)


def _get(url: str) -> str:
    with httpx.Client(headers={"User-Agent": UA}, follow_redirects=True, timeout=30) as c:
        r = c.get(url)
        r.raise_for_status()
        return r.text


def _cached(key: str, ttl: int, fn):
    hit = _cache.get(key)
    if hit and time.time() - hit[0] < ttl:
        return hit[1]
    val = fn()
    _cache[key] = (time.time(), val)
    return val


def slugs() -> set[str]:
    def load() -> set[str]:
        xml = _get(f"{BASE}/sitemap.xml")
        return set(re.findall(r"<loc>https://taqqoz\.uz/uz/detail/([^<]+)</loc>", xml))
    return _cached("sitemap", _SITEMAP_TTL, load)


def slug_candidates(a: dict) -> list[str]:
    """Атрибуты ml.match.attrs -> возможные slug taqqoz (проверяются по sitemap)."""
    brand, model = a["brand"], a["model"]
    m = re.sub(r"pro\+$", "pro-plus", model)
    m = re.sub(r"(\d)([a-z])", r"\1-\2", m)              # 16promax -> 16-promax
    m = m.replace("promax", "pro-max").replace("pro-plus", "pro-plus")
    m = re.sub(r"([a-z])(\d)", r"\1-\2", m) if brand != "samsung" else m
    if brand == "apple":
        return [f"apple-iphone-{m}"]
    if brand == "samsung":
        base = re.sub(r"(ultra|plus|fe|edge)$", r"-\1", model).replace("+", "-plus")
        return [f"samsung-galaxy-{base}"]
    if brand == "xiaomi":
        m2 = m.replace("redminote", "redmi-note").replace("redmi-note", "redmi-note")
        return [m2, f"xiaomi-{m2}"]
    if brand == "honor":
        return [f"honor-{model}", f"honor-{m}"]
    return []


def parse_offers(page: str) -> list[dict]:
    chunks = re.findall(r'self\.__next_f\.push\(\[1,"(.*?)"\]\)', page, flags=re.S)
    txt = "".join(json.loads(f'"{c}"') for c in chunks)
    seen, out = set(), []
    for price, store, url, storage, stock in _OFFER_RE.findall(txt):
        if url in seen:
            continue
        seen.add(url)
        out.append({"store": store, "price": int(price), "url": url,
                    "storage_gb": int(storage) if storage != "null" else None, "stock": stock})
    return out


def offers_for(title: str, memory: int | None = None) -> dict | None:
    """Предложения официальных магазинов для товара по названию. None — модель не найдена на taqqoz."""
    from ml.match import model_attrs
    a = model_attrs(title)
    if not a:
        return None
    memory = memory or a["memory"]  # None — в названии нет памяти: показываем все объёмы с пометкой
    known = slugs()
    slug = next((s for s in slug_candidates(a) if s in known), None)
    if not slug:
        return None
    all_offers = _cached(f"offers:{slug}", _OFFERS_TTL, lambda: parse_offers(_get(f"{BASE}/uz/detail/{slug}")))
    offers = [o for o in all_offers if o["stock"] == "in_stock"
              and (memory is None or o["storage_gb"] in (None, memory))]
    best: dict[tuple, dict] = {}
    for o in offers:  # самое дешёвое предложение магазина (при неизвестной памяти — на каждый объём)
        k = (o["store"], None if memory else o["storage_gb"])
        if k not in best or o["price"] < best[k]["price"]:
            best[k] = o
    ranked = sorted(best.values(), key=lambda o: o["price"])
    return {"source": f"{BASE}/uz/detail/{slug}", "model": slug, "memory_gb": memory, "offers": ranked}


if __name__ == "__main__":
    import sys
    logging.basicConfig(level=logging.INFO)
    print(json.dumps(offers_for(" ".join(sys.argv[1:]) or "Apple iPhone 15 128GB"), ensure_ascii=False, indent=1))
