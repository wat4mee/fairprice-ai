"""Iste'molchi API javoblarini mock JSON qilib yozadi (Temurbek frontend'i uchun).

    python -m backend.app.export_mocks

Fayllar API javobining aynan o'zi, shuning uchun shakl hech qachon API'dan farq qilmaydi.
"""
from __future__ import annotations

import json
from pathlib import Path

from ml.synth_adapter import get_data

from . import consumer

OUT = Path(__file__).resolve().parent.parent / "mocks" / "synthetic"


def _pick_demo_product() -> str:
    """Soxta aksiyasi bor va do'konlari ko'p tovar: demo hikoyasi uchun."""
    d = get_data(42)
    best, score = None, -1
    for pid, offers in sorted(d.by_product.items()):
        fakes = sum(d.promo_verdict(o["id"]) == "fake" for o in offers)
        reals = sum(d.promo_verdict(o["id"]) == "real" for o in offers)
        sc = (fakes > 0) * 100 + (reals > 0) * 50 + len(offers)
        if sc > score:
            best, score = pid, sc
    return best


def main() -> None:
    pid = _pick_demo_product()
    files = {
        "consumer_categories.json": consumer.categories(),
        "consumer_search.json": consumer.search(q="sut", limit=10),
        "consumer_product_offers.json": consumer.product_offers(pid),
        "consumer_product_history.json": consumer.product_history(pid),
        "consumer_deals.json": consumer.deals(limit=10),
    }
    OUT.mkdir(parents=True, exist_ok=True)
    for name, obj in files.items():
        (OUT / name).write_text(json.dumps(obj, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
        print(f"{name:<34}{(OUT / name).stat().st_size:>8} bayt")
    print("demo tovar:", pid, "—", get_data(42).products[pid]["title"])


if __name__ == "__main__":
    main()
