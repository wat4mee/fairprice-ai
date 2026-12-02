"""Адаптер: синтетическая база -> снимки для ml.analyze.

Это БАЗОВАЯ ЛИНИЯ на готовых правилах A/B/E/F (без обучения): Umarxo'ja заменяет/улучшает её своими
детекторами, а клиентские API пока берут «находки» отсюда. Данные — в памяти, Postgres не нужен.
"""
from __future__ import annotations

from collections import defaultdict
from datetime import date, datetime, time
from functools import lru_cache
from typing import Any

from data_gen.generate import build

from .analyze_synth import analyze  # eski (setup/foundation) qoidalar: sintetik demo shunga moslangan

# Коды причин, относящиеся к «скидке» (для вердикта по акции)
FAKE_CODES = {"NO_REAL_DISCOUNT", "PCT_MISMATCH", "OLD_ABOVE_PRE_DISCOUNT_MIN"}
SUSPICIOUS_CODES = {"OLD_ABOVE_MARKET_MAX", "OLD_ABOVE_MARKET_MEDIAN"}


class SynthData:
    def __init__(self, seed: int = 42):
        t = build(seed)
        self.tables = t
        self.stores = {s["id"]: s for s in t["stores"]}
        self.products = {p["id"]: p for p in t["products"]}
        self.offers = {o["id"]: o for o in t["offers"]}
        self.by_product: dict[str, list[dict]] = defaultdict(list)
        for o in t["offers"]:
            self.by_product[o["product_id"]].append(o)
        self.history: dict[str, list[dict]] = defaultdict(list)
        for r in t["price_history"]:
            self.history[r["offer_id"]].append(r)
        self.counters: dict[str, list[dict]] = defaultdict(list)
        for r in t["counter_history"]:
            self.counters[r["offer_id"]].append(r)
        self.truth = {x["entity_id"]: x["anomaly_type"] for x in t["ground_truth"] if x["entity_type"] == "offer"}
        self._analysis: dict[str, dict] = {}

    # ---- снимки для analyze
    def snapshots(self, offer_id: str) -> list[dict[str, Any]]:
        rows, ctr, o = self.history[offer_id], self.counters[offer_id], self.offers[offer_id]
        by_date = {r["date"]: r for r in rows}
        first_ctr = datetime.fromisoformat(ctr[0]["ts"]) if ctr else None
        snaps: list[dict[str, Any]] = []
        for r in rows:
            ts = datetime.combine(date.fromisoformat(r["date"]), time(12))
            if first_ctr is None or ts < first_ctr:
                snaps.append({"ts": ts, "price": r["price"], "old_price": r["old_price"]})
        for c in ctr:
            ts = datetime.fromisoformat(c["ts"])
            r = by_date[ts.date().isoformat()]
            snaps.append({"ts": ts, "price": r["price"], "old_price": r["old_price"],
                          "stock_left": c["stock_left"], "in_carts": c["in_carts"]})
        snaps[-1]["installment_monthly"] = o["installment_monthly"]
        snaps[-1]["installment_months"] = o["installment_months"]
        return snaps

    def analyze_offer(self, offer_id: str) -> dict:
        if offer_id not in self._analysis:
            o = self.offers[offer_id]
            market = [x["price"] for x in self.by_product[o["product_id"]] if x["id"] != offer_id]
            self._analysis[offer_id] = analyze(
                self.snapshots(offer_id), shown_discount_pct=o["shown_discount_pct"], market_prices=market)
        return self._analysis[offer_id]

    def promo_verdict(self, offer_id: str) -> str:
        """none — акции нет; real — акция без нарушений; suspicious — сигнал; fake — факт нарушения."""
        if not self.offers[offer_id]["old_price"]:
            return "none"
        codes = {r["code"] for r in self.analyze_offer(offer_id)["reasons"]}
        if codes & FAKE_CODES:
            return "fake"
        if codes & SUSPICIOUS_CODES:
            return "suspicious"
        return "real"


@lru_cache(maxsize=2)
def get_data(seed: int = 42) -> SynthData:
    return SynthData(seed)
