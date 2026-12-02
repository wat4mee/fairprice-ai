"""Генератор демо-набора: 31 день истории (шаг 12 ч), вымышленные магазины, сценарии нарушений.

Все данные синтетические (source="demo"). Реальные бренды не используются.
Формат снимков совпадает с реальным (seller_id, sku_id, terms, флаги подтверждения),
поэтому ml.analyze считает их тем же кодом. Запуск: python -m demodata.generate > data.json
"""
from __future__ import annotations

import json
import random
from datetime import datetime, timedelta, timezone

from ml import notices as N
from ml.analyze import analyze
from ml.trusted import TERMS_CASH, derive_trusted_fields

SEED = 42
DEMO_NOW = datetime(2026, 12, 2, 12, 0, tzinfo=timezone.utc)  # «сейчас» внутри демо-набора
STEP = timedelta(hours=12)
HISTORY_STEPS = 60                      # 0..59 — история, 60 — текущий снимок (DEMO_NOW)
T0 = DEMO_NOW - HISTORY_STEPS * STEP    # ровно 30 суток до «сейчас»

STORES = [
    {"id": "demo_online", "name": "Demo Online", "factor": 0.97},
    {"id": "demo_market", "name": "Demo Market", "factor": 1.00},
    {"id": "demo_hyper", "name": "Demo Hyper", "factor": 1.03},
    {"id": "demo_bozor", "name": "Demo Bozor", "factor": 1.00},
    {"id": "demo_express", "name": "Demo Express", "factor": 1.06},
    {"id": "demo_mini", "name": "Demo Mini", "factor": 1.02},
]
# (id, название, фасовка, единица, количество в единицах, базовая цена, категория)
PRODUCTS = [
    ("yog", "Kungaboqar yog'i", "5 L", "L", 5, 68000, "Yog'"),
    ("un", "Un, oliy nav", "2 kg", "kg", 2, 17000, "Un va yorma"),
    ("shakar", "Shakar", "1 kg", "kg", 1, 12600, "Shakar"),
    ("guruch", "Guruch", "1 kg", "kg", 1, 18400, "Un va yorma"),
    ("sut", "Sut 2.5%", "1 L", "L", 1, 10200, "Sut mahsulotlari"),
    ("non", "Non", "1 dona", "dona", 1, 4800, "Non"),
    ("tuxum", "Tuxum", "10 dona", "dona", 10, 16500, "Tuxum"),
    ("makaron", "Makaron", "500 g", "kg", 0.5, 6800, "Un va yorma"),
    ("choy", "Qora choy", "100 g", "kg", 0.1, 14500, "Choy"),
    ("kartoshka", "Kartoshka", "1 kg", "kg", 1, 7200, "Sabzavot"),
]
MINI_SELLS = {"yog", "un", "shakar", "guruch", "sut", "choy"}

# Шаги цены: (product, store) -> [(индекс снимка, множитель)]
STEPS = {
    ("yog", "demo_bozor"): [(50, 1.25)],        # сценарий 1: рост за 5 дней до «скидки»
    ("un", "demo_express"): [(56, 1.09)],       # сценарий 2: рост без уведомления
    ("guruch", "demo_online"): [(50, 1.06)],    # сценарий 3: уведомление вовремя
    ("sut", "demo_hyper"): [(56, 1.07)],        # сценарий 4: уведомление поздно
    ("shakar", "demo_online"): [(58, 1.08)],    # сценарий 5: синхронный рост трёх сетей
    ("shakar", "demo_market"): [(58, 1.09)],
    ("shakar", "demo_hyper"): [(59, 1.10)],
}
CONST = {("choy", "demo_mini"): 2.2}            # сценарий 6: выброс цены


def _r100(x: float) -> int:
    return int(round(x / 100.0)) * 100


def _ts(i: int) -> datetime:
    return T0 + i * STEP


def _iso(dt: datetime) -> str:
    return dt.isoformat().replace("+00:00", "Z")


def _series(pid: str, sid: str, base: int, factor: float) -> list[int]:
    rng = random.Random(f"{SEED}:{pid}:{sid}")
    const = CONST.get((pid, sid), 1.0)
    out = []
    for i in range(HISTORY_STEPS + 1):
        level = 1.0
        for at, mult in STEPS.get((pid, sid), []):
            if i >= at:
                level *= mult
        out.append(_r100(base * factor * const * level * (1 + rng.uniform(-0.004, 0.004))))
    return out


def _offer(pid: str, sid: str, base: int, factor: float) -> dict:
    prices = _series(pid, sid, base, factor)
    old_price = None
    if (pid, sid) == ("yog", "demo_bozor"):          # фейковая скидка: «старая» цена = раздутая
        pre = _r100(base * factor)
        old_price, prices[-1] = prices[HISTORY_STEPS - 1], _r100(pre * 1.05)
    elif (pid, sid) == ("tuxum", "demo_market"):     # честная скидка: старая = минимум за 30 дней
        old_price = min(prices[:HISTORY_STEPS])
        prices[-1] = _r100(old_price * 0.9)
    seller, sku = f"demo:{sid}", f"demo:{pid}"
    snaps = [{"id": f"{pid}:{sid}:{i}", "ts": _ts(i), "price": prices[i], "old_price": None,
              "seller_id": seller, "sku_id": sku, "terms": TERMS_CASH} for i in range(HISTORY_STEPS)]
    last = {"id": f"{pid}:{sid}:{HISTORY_STEPS}", "ts": DEMO_NOW, "price": prices[-1], "old_price": old_price,
            "seller_id": seller, "sku_id": sku, "terms": TERMS_CASH}
    verdict = {"status": "NO_DISCOUNT", "reasons": [], "coverage": None}
    if old_price:
        t = derive_trusted_fields(snaps, DEMO_NOW, prices[-1], old_price, seller, sku)
        last.update(t)
        shown = round((old_price - prices[-1]) / old_price * 100)
        res = analyze(snaps + [last], shown_discount_pct=shown, discount_started_at=t["discount_started_at"],
                      discount_start_confirmed=t["discount_start_confirmed"],
                      history_complete_confirmed=t["history_complete_confirmed"])
        verdict = {"status": res["status"], "reasons": res["reasons"], "coverage": res["coverage"],
                   "shown_discount_pct": shown}
    return {"prices": prices, "old_price": old_price, "verdict": verdict}


def _notice(nid, kind, store, product, old, new, reason, submitted, effective, status, unit, extra=None):
    d = {"id": nid, "kind": kind, "store_id": store["id"], "store_name": store["name"],
         "product_id": product[0] if product else None, "product_name": product[1] if product else None,
         "old": old, "new": new, "unit": unit, "reason": reason,
         "submitted_at": _iso(submitted), "effective_at": _iso(effective), "status": status, "source": "demo"}
    d.update(extra or {})
    return d


def _match_notice(change: dict, notices: list[dict], *, commission: bool = False) -> dict:
    old_key, new_key = ("old_rate", "new_rate") if commission else ("old_price", "new_price")
    check = N.check_commission if commission else N.check_notice
    matched = check(change, [{"id": n["id"], "submitted_at": n["submitted_at"],
                               "effective_at": n["effective_at"], old_key: n["old"], new_key: n["new"]}
                              for n in notices if n["status"] != "REJECTED"])
    if "notice" in matched:
        row = next(n for n in notices if n["id"] == matched["notice"]["id"])
        kind = matched["result"]
        row["status"] = "APPROVED" if kind == "OK" else "SUSPICIOUS"
        row["recommendation"] = N.recommend(kind, matched)
    return matched


def build() -> dict:
    stores = {s["id"]: s for s in STORES}
    products = {p[0]: p for p in PRODUCTS}
    offers: dict[str, dict] = {}
    for pid, name, pack, unit, qty, base, cat in PRODUCTS:
        for s in STORES:
            if s["id"] == "demo_mini" and pid not in MINI_SELLS:
                continue
            o = _offer(pid, s["id"], base, s["factor"])
            o.update(product_id=pid, store_id=s["id"])
            offers[f"{pid}|{s['id']}"] = o

    notices: list[dict] = []

    def add(**kw):
        notices.append(_notice(f"n_{len(notices) + 1}", **kw))

    P = lambda pid: products[pid]  # noqa: E731
    add(kind="PRICE", store=stores["demo_online"], product=P("guruch"),
        old=offers["guruch|demo_online"]["prices"][49], new=offers["guruch|demo_online"]["prices"][50],
        reason="Yetkazib beruvchi narxi oshdi", submitted=_ts(46), effective=_ts(50), status="PENDING", unit="so'm")
    add(kind="PRICE", store=stores["demo_hyper"], product=P("sut"),
        old=offers["sut|demo_hyper"]["prices"][55], new=offers["sut|demo_hyper"]["prices"][56],
        reason="Xom ashyo qimmatlashdi", submitted=_ts(54), effective=_ts(56), status="PENDING", unit="so'm")
    cur = lambda pid, sid: offers[f"{pid}|{sid}"]["prices"][-1]  # noqa: E731
    add(kind="PRICE", store=stores["demo_bozor"], product=P("yog"), old=cur("yog", "demo_bozor"),
        new=_r100(cur("yog", "demo_bozor") * 1.08), reason="Yetkazib beruvchi narxi oshdi",
        submitted=DEMO_NOW - timedelta(hours=17), effective=DEMO_NOW + timedelta(hours=31), status="PENDING", unit="so'm")
    add(kind="PRICE", store=stores["demo_hyper"], product=P("tuxum"), old=cur("tuxum", "demo_hyper"),
        new=_r100(cur("tuxum", "demo_hyper") * 1.06), reason="Mavsumiy talab",
        submitted=DEMO_NOW - timedelta(hours=5), effective=DEMO_NOW + timedelta(hours=43), status="PENDING", unit="so'm")
    # Комиссия маркетплейсов
    mp = {"id": "demo_marketplace", "name": "Demo Marketplace"}
    mall = {"id": "demo_mall", "name": "Demo Mall"}
    add(kind="COMMISSION", store=mp, product=None, old=10.0, new=11.0, reason="Logistika xarajatlari",
        submitted=_ts(30), effective=_ts(40), status="PENDING", unit="%")
    add(kind="COMMISSION", store=mp, product=None, old=11.0, new=14.0, reason="Platforma xizmatlari kengaytirildi",
        submitted=DEMO_NOW - timedelta(hours=1), effective=DEMO_NOW + timedelta(hours=47), status="PENDING", unit="%")
    commission_history = {
        "demo_marketplace": [{"at": _iso(T0), "rate": 10.0}, {"at": _iso(_ts(40)), "rate": 11.0}],
        "demo_mall": [{"at": _iso(T0), "rate": 8.0}, {"at": _iso(_ts(54)), "rate": 11.0}],
    }

    violations: list[dict] = []

    def viol(kind, severity, store_id, product_id, text, evidence, rec_kind, rec_detail=None):
        violations.append({"id": f"v_{len(violations) + 1}", "kind": kind, "severity": severity,
                           "store_id": store_id, "store_name": (stores.get(store_id) or {"name": store_id})["name"],
                           "product_id": product_id, "product_name": products[product_id][1] if product_id else None,
                           "summary_uz": text, "evidence": evidence,
                           "recommendation": N.recommend(rec_kind, rec_detail), "source": "demo"})

    inc_by_product: dict[str, list[dict]] = {}
    for key, o in offers.items():
        pid, sid = key.split("|")
        series = [{"ts": _ts(i), "price": p} for i, p in enumerate(o["prices"])]
        mine = [n for n in notices if n["kind"] == "PRICE" and n["product_id"] == pid and n["store_id"] == sid]
        for inc in N.detect_increases(series):
            inc_by_product.setdefault(pid, []).append({"store": sid, "at": inc["at"], "pct": inc["pct"]})
            res = _match_notice(inc, mine)
            label = f"{stores[sid]['name']}: {products[pid][1]} narxi {inc['pct']}% oshgan"
            ev = {"old_price": inc["old"], "new_price": inc["new"], "increase_pct": inc["pct"],
                  "observed_at": _iso(inc["at"]), "previous_observed_at": _iso(inc["previous_at"]),
                  "rule_basis": "PROPOSED_48H"}
            if res["result"] == "NO_NOTICE":
                viol("NO_NOTICE_INCREASE", "FACT", sid, pid, label + ", mos xabarnoma topilmadi.",
                     ev, "NO_NOTICE")
            elif res["result"] == "TOO_LATE":
                n = res["notice"]
                viol("NOTICE_TOO_LATE", "FACT", sid, pid,
                     label + f", xabarnoma {res['lead_hours']:g} soat oldin berilgan.",
                     {**ev, "lead_hours": res["lead_hours"], "notice_id": n["id"],
                      "effective_at": n["effective_at"]}, "TOO_LATE", res)
        r = next((r for r in o["verdict"]["reasons"]
                  if r["severity"] == "FACT" and r["code"] == "OLD_ABOVE_PRE_DISCOUNT_MIN"), None)
        if r is not None:
            viol("FAKE_DISCOUNT", "FACT", sid, pid,
                 f"{stores[sid]['name']}: {products[pid][1]} uchun chizilgan narx oxirgi 30 kundagi eng past narxdan baland.",
                 r["evidence"], "FAKE_DISCOUNT")
    for pid, incs in inc_by_product.items():
        for g in N.detect_sync_increases(incs):
            viol("SYNC_INCREASE", "SIGNAL", None, pid,
                 f"{products[pid][1]}: {len(g['stores'])} ta do'kon {g['pct_min']}–{g['pct_max']}% oshirgan, 24 soat ichida.",
                 {"stores": g["stores"], "from": _iso(g["from"]), "to": _iso(g["to"])}, "SYNC")
    for pid in products:
        cur_prices = {k.split("|")[1]: o["prices"][-1] for k, o in offers.items() if k.startswith(pid + "|")}
        for out in N.detect_outliers(cur_prices):
            viol("PRICE_ANOMALY", "SIGNAL", out["store"], pid,
                 f"{stores[out['store']]['name']}: {products[pid][1]} narxi medianadan {out['deviation_pct']}% farq qiladi.",
                 out, "OUTLIER")
    for sid, hist in commission_history.items():
        for a, b in zip(hist, hist[1:]):
            if b["rate"] <= a["rate"]:
                continue
            ch = {"at": b["at"], "previous_at": a["at"], "old": a["rate"], "new": b["rate"]}
            mine = [n for n in notices if n["kind"] == "COMMISSION" and n["store_id"] == sid]
            res = _match_notice(ch, mine, commission=True)
            name = "Demo Marketplace" if sid == "demo_marketplace" else "Demo Mall"
            if res["result"] == "NO_NOTICE":
                viol("NO_NOTICE_COMMISSION", "FACT", sid, None,
                     f"{name}: komissiya {a['rate']}% dan {b['rate']}% ga oshgan, mos xabarnoma topilmadi.",
                     {"old": a["rate"], "new": b["rate"], "at": b["at"],
                      "previous_observed_at": a["at"], "rule_basis": "PROPOSED_48H"},
                     "NO_NOTICE", {"kind": "COMMISSION"})
    for n in notices:
        if "recommendation" not in n:
            if n["kind"] == "COMMISSION" and N.commission_jump(n["old"], n["new"]):
                n["recommendation"] = N.recommend("COMMISSION_JUMP")
            else:
                n["recommendation"] = N.recommend("PENDING")

    flagged = {(v["product_id"], v["store_id"]) for v in violations if v["store_id"] and v["product_id"]}
    for v in violations:
        if v["kind"] == "SYNC_INCREASE":
            flagged |= {(v["product_id"], s) for s in v["evidence"]["stores"]}
    total = len(offers)
    clean = total - len({(k.split("|")[0], k.split("|")[1]) for k in offers} & flagged)
    index = {"score": round(100 * clean / total, 1), "offers": total, "clean_offers": clean,
             "formula": "100 × (buzilishsiz takliflar) / (barcha takliflar). Demo ma'lumot bo'yicha."}
    return {"source": "demo", "now": _iso(DEMO_NOW), "history_days": 30, "stores": STORES,
            "marketplaces": [mp, mall], "products": PRODUCTS, "offers": offers, "notices": notices,
            "violations": violations, "commission_history": commission_history, "index": index}


if __name__ == "__main__":
    print(json.dumps(build(), ensure_ascii=False, default=str)[:2000])
