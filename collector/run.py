"""Цикл сбора: каждые N минут проходит по поисковым запросам и пишет снимки в БД.

Запуск:  python -m collector.run --every 90 --loads 3
Запросы по категориям задаются в QUERIES (3 категории MVP).
"""
from __future__ import annotations

import argparse
import asyncio
import logging
import time

from .browser import collect_search
from .store import connect, insert_snapshot, upsert_product

QUERIES: dict[str, list[str]] = {
    "smartphones": ["iphone 15", "iphone 16", "samsung galaxy", "xiaomi redmi", "honor smartfon"],
    "appliances": ["changyutgich", "fen", "blender", "qahva mashinasi", "elektr choynak"],
    "beauty": ["atir", "parfyum", "krem yuz uchun", "shampun", "pomada"],
}

log = logging.getLogger("collector.run")


async def one_round(loads: int) -> int:
    conn = connect()
    n = 0
    for category, queries in QUERIES.items():
        for q in queries:
            try:
                cards = await collect_search(q, loads=loads)
            except Exception as e:  # noqa: BLE001
                log.error("query %r failed: %s", q, e)
                continue
            for c in cards:
                upsert_product(conn, c, category=category)
                insert_snapshot(conn, c["id"], c, source="search_api")
                n += 1
            log.info("[%s] %r -> %d cards", category, q, len(cards))
    conn.close()
    return n


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--every", type=int, default=90, help="минут между раундами (0 = один раунд)")
    ap.add_argument("--loads", type=int, default=3, help="сколько раз нажимать «Yana ko'rsatish» (48 товаров за раз)")
    args = ap.parse_args()
    logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(message)s")
    while True:
        started = time.time()
        n = asyncio.run(one_round(args.loads))
        log.info("round done: %d snapshots in %.0fs", n, time.time() - started)
        try:  # второй магазин (рыночная цена для слоя B)
            from .asaxiy import one_round as asaxiy_round
            conn = connect()
            log.info("asaxiy: %d snapshots", asaxiy_round(conn))
            conn.close()
        except Exception as e:  # noqa: BLE001
            log.error("asaxiy round failed: %s", e)
        try:  # после каждого раунда пересчитываем кейсы для панели и бота
            from ml.build_cases import build
            from ml.match import build_matches
            conn = connect()
            log.info("matches: %s", build_matches(conn))
            conn.close()
            log.info("cases rebuilt: %s", build())
        except Exception as e:  # noqa: BLE001
            log.error("build_cases failed: %s", e)
        if args.every <= 0:
            break
        time.sleep(max(0, args.every * 60 - (time.time() - started)))


if __name__ == "__main__":
    main()
