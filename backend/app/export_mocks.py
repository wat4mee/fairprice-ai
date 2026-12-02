"""Iste'molchi API javoblarini mock JSON qilib yozadi (frontend/consumer-app: VITE_USE_MOCKS=1).

    python -m backend.app.export_mocks

Fayllar API javobining aynan o'zi, shuning uchun shakl hech qachon API'dan farq qilmaydi.
Demo tovar — demodata.generate.HERO_ID (p0035): unda fake va halol aksiya hamda yuqori narx bor.
"""
from __future__ import annotations

import json
from pathlib import Path

from demodata.generate import HERO_ID

from . import consumer

OUT = Path(__file__).resolve().parent.parent / "mocks" / "synthetic"


def main() -> None:
    files = {
        "consumer_insights.json": consumer.market_insights(),
        "consumer_drivers.json": {key: consumer.product_drivers(HERO_ID, key.split("|")[1])
                                  for key in consumer.D()["offers"] if key.startswith(HERO_ID + "|")},
        "consumer_categories.json": consumer.categories(),
        "consumer_search.json": consumer.search(q="", limit=40),
        "consumer_family.json": consumer.family(HERO_ID),
        "consumer_product_offers.json": consumer.product_offers(HERO_ID),
        "consumer_product_history.json": consumer.product_history(HERO_ID),
        "consumer_deals.json": consumer.deals(limit=10),
    }
    OUT.mkdir(parents=True, exist_ok=True)
    for name, obj in files.items():
        (OUT / name).write_text(json.dumps(obj, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
        print(f"{name:<34}{(OUT / name).stat().st_size:>8} bayt")
    print("demo tovar:", HERO_ID, "—", consumer.product_offers(HERO_ID)["family"]["name"]["uz"])


if __name__ == "__main__":
    main()
