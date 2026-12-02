"""Экспорт демо-базы в переносимый набор для второй платформы (Umarxo'ja): CSV + schema.sql + import.sh + SQLite.

    python -m demodata.export --out export --zip        # папка export/ и export.zip

Все данные СИНТЕТИЧЕСКИЕ (вымышленные магазины и цены). Набор не содержит ключей и паролей и не трогает никакую базу:
импорт выполняет тот, кто принимает данные (import.sh — только в базу, имя которой оканчивается на _test).
"""
from __future__ import annotations

import argparse
import csv
import json
import sqlite3
import zipfile
from datetime import timedelta
from pathlib import Path

from . import i18n
from .generate import COUNTER_POINTS, COUNTER_STEP_H, DEMO_NOW, STEP, T0, build, image_slug

# таблица -> колонки (порядок = порядок в CSV)
TABLES: dict[str, list[str]] = {
    "stores": ["id", "name", "type", "city_uz", "city_ru", "city_en", "rating", "is_marketplace"],
    "products": ["id", "family_id", "category", "subcategory_uz", "subcategory_ru", "subcategory_en",
                 "name_uz", "name_ru", "name_en", "brand", "pack_uz", "pack_ru", "pack_en", "unit", "qty",
                 "base_price", "quality_score", "image_key"],
    "offers": ["offer_id", "product_id", "store_id", "price", "old_price", "shown_discount_pct", "rating", "stock_left",
               "in_carts", "installment_monthly", "installment_months", "verdict_status"],
    "price_history": ["offer_id", "ts", "price"],
    "stock_history": ["offer_id", "ts", "stock_left", "in_carts"],
    "violations": ["id", "kind", "severity", "store_id", "product_id", "summary_uz", "recommendation_action",
                   "recommendation_text", "evidence_json"],
    "notices": ["id", "kind", "store_id", "product_id", "old_value", "new_value", "unit", "reason", "submitted_at",
                "effective_at", "status"],
    "commission_history": ["store_id", "at", "rate_pct"],
    "ground_truth": ["product_id", "store_id", "scenario", "kinds"],
}

SCHEMA_SQL = """-- FairPrice demo baza (SINTETIK). PostgreSQL 14+. Alohida sxema: fairprice.
-- DIQQAT: shu fayl `fairprice` sxemasini o'chirib qayta yaratadi. Faqat TEST bazada ishlating (import.sh buni tekshiradi).
DROP SCHEMA IF EXISTS fairprice CASCADE;
CREATE SCHEMA fairprice;
SET search_path = fairprice;

CREATE TABLE stores (
  id TEXT PRIMARY KEY, name TEXT NOT NULL, type TEXT NOT NULL,   -- marketplace | electronics | supermarket | pharmacy
  city_uz TEXT, city_ru TEXT, city_en TEXT, rating NUMERIC(3,1), is_marketplace BOOLEAN NOT NULL
);
CREATE TABLE products (
  id TEXT PRIMARY KEY, family_id TEXT NOT NULL,                  -- family_id: bir xil tovar (nom + brend), ichida qadoqlar
  category TEXT NOT NULL,                                        -- food | electronics | medicine
  subcategory_uz TEXT, subcategory_ru TEXT, subcategory_en TEXT,
  name_uz TEXT, name_ru TEXT, name_en TEXT, brand TEXT,
  pack_uz TEXT, pack_ru TEXT, pack_en TEXT, unit TEXT, qty NUMERIC, base_price BIGINT, quality_score INT, image_key TEXT
);
CREATE TABLE offers (
  offer_id TEXT PRIMARY KEY, product_id TEXT NOT NULL REFERENCES products(id), store_id TEXT NOT NULL REFERENCES stores(id),
  price BIGINT NOT NULL, old_price BIGINT, shown_discount_pct NUMERIC(5,1), rating NUMERIC(3,1),
  stock_left INT, in_carts INT, installment_monthly BIGINT, installment_months INT,
  verdict_status TEXT                                            -- NO_DISCOUNT | NORMAL | FACT | ...
);
CREATE TABLE price_history (offer_id TEXT NOT NULL REFERENCES offers(offer_id), ts TIMESTAMPTZ NOT NULL, price BIGINT NOT NULL,
  PRIMARY KEY (offer_id, ts));
CREATE TABLE stock_history (offer_id TEXT NOT NULL REFERENCES offers(offer_id), ts TIMESTAMPTZ NOT NULL, stock_left INT, in_carts INT,
  PRIMARY KEY (offer_id, ts));
CREATE TABLE violations (
  id TEXT PRIMARY KEY, kind TEXT NOT NULL, severity TEXT NOT NULL,                -- FACT | SIGNAL
  store_id TEXT, product_id TEXT, summary_uz TEXT, recommendation_action TEXT, recommendation_text TEXT, evidence_json JSONB
);
CREATE TABLE notices (
  id TEXT PRIMARY KEY, kind TEXT NOT NULL, store_id TEXT, product_id TEXT, old_value NUMERIC, new_value NUMERIC, unit TEXT,
  reason TEXT, submitted_at TIMESTAMPTZ, effective_at TIMESTAMPTZ, status TEXT
);
CREATE TABLE commission_history (store_id TEXT NOT NULL, at TIMESTAMPTZ NOT NULL, rate_pct NUMERIC(5,2) NOT NULL);
-- javoblar varag'i: faqat sifatni o'lchash uchun, detektorlarga kirish sifatida BERMANG
CREATE TABLE ground_truth (product_id TEXT, store_id TEXT, scenario TEXT NOT NULL, kinds TEXT);
CREATE INDEX offers_product ON offers(product_id);
CREATE INDEX offers_store ON offers(store_id);
CREATE INDEX violations_kind ON violations(kind, severity);
"""

IMPORT_SH = """#!/usr/bin/env bash
# PostgreSQL ga import. Ishlatish:
#   DATABASE_URL=postgresql://postgres:test@localhost:55432/fairprice_test bash import.sh
# Xavfsizlik: faqat nomi _test bilan tugaydigan bazaga yozadi. Boshqasida to'xtaydi.
set -euo pipefail
: "${DATABASE_URL:?DATABASE_URL kerak, masalan postgresql://postgres:test@localhost:55432/fairprice_test}"
db="${DATABASE_URL##*/}"; db="${db%%\\?*}"
case "$db" in
  *_test) ;;
  *) echo "XATO: baza nomi _test bilan tugamaydi ($db). Import to'xtatildi." >&2; exit 1 ;;
esac
cd "$(dirname "$0")"
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f schema.sql
for t in stores products offers price_history stock_history violations notices commission_history ground_truth; do
  psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -c "\\copy fairprice.$t FROM '$t.csv' WITH (FORMAT csv, HEADER true)"
done
psql "$DATABASE_URL" -c "SELECT 'products' t, count(*) FROM fairprice.products UNION ALL SELECT 'offers', count(*) FROM fairprice.offers UNION ALL SELECT 'price_history', count(*) FROM fairprice.price_history UNION ALL SELECT 'violations', count(*) FROM fairprice.violations;"
"""


def _cell(v):
    return "" if v is None else (str(v).lower() if isinstance(v, bool) else v)


def _iso(dt) -> str:
    return dt.isoformat().replace("+00:00", "Z")


def rows(d: dict) -> dict[str, list[dict]]:
    meta = d["product_meta"]
    mp = {m["id"] for m in d["marketplaces"]}
    out: dict[str, list[dict]] = {t: [] for t in TABLES}
    for s in d["stores"]:
        c = i18n.city_i18n(s["city"])
        out["stores"].append({"id": s["id"], "name": s["name"], "type": s["type"], "city_uz": c["uz"], "city_ru": c["ru"],
                              "city_en": c["en"], "rating": s["rating"], "is_marketplace": s["id"] in mp})
    for pid, name, pack, unit, qty, base, sub in d["products"]:
        m = meta[pid]
        b, p, sb = i18n.base_i18n(m["base"]), i18n.pack_i18n(pack), i18n.subcategory_i18n(sub)
        out["products"].append({
            "id": pid, "family_id": f"{image_slug(m['base'])}-{image_slug(m['brand'])}", "category": m["category"],
            "subcategory_uz": sb["uz"], "subcategory_ru": sb["ru"], "subcategory_en": sb["en"],
            **{f"name_{k}": f"{b[k]} «{m['brand']}»" for k in ("uz", "ru", "en")}, "brand": m["brand"],
            **{f"pack_{k}": p[k] for k in ("uz", "ru", "en")}, "unit": unit, "qty": qty, "base_price": base,
            "quality_score": m["quality_score"], "image_key": image_slug(m["base"])})
    for key, o in d["offers"].items():
        inst = o.get("installment") or {}
        out["offers"].append({
            "offer_id": key, "product_id": o["product_id"], "store_id": o["store_id"], "price": o["prices"][-1],
            "old_price": o["old_price"], "shown_discount_pct": o["verdict"].get("shown_discount_pct") if o["old_price"] else None,
            "rating": o["rating"], "stock_left": o.get("stock_left"), "in_carts": o.get("in_carts"),
            "installment_monthly": inst.get("monthly"), "installment_months": inst.get("months"),
            "verdict_status": o["verdict"]["status"]})
        for i, price in enumerate(o["prices"]):
            out["price_history"].append({"offer_id": key, "ts": _iso(T0 + i * STEP), "price": price})
        c = o["counters"]
        for i in range(COUNTER_POINTS):
            ts = DEMO_NOW - timedelta(hours=COUNTER_STEP_H * (COUNTER_POINTS - 1 - i))
            out["stock_history"].append({"offer_id": key, "ts": _iso(ts), "stock_left": c["stock"][i],
                                         "in_carts": c["carts"][i] if c["carts"] else None})
    for v in d["violations"]:
        out["violations"].append({
            "id": v["id"], "kind": v["kind"], "severity": v["severity"], "store_id": v["store_id"], "product_id": v["product_id"],
            "summary_uz": v["summary_uz"], "recommendation_action": v["recommendation"]["action"],
            "recommendation_text": v["recommendation"]["text"],
            "evidence_json": json.dumps(v["evidence"], ensure_ascii=False, default=str)})
    for n in d["notices"]:
        out["notices"].append({"id": n["id"], "kind": n["kind"], "store_id": n["store_id"], "product_id": n["product_id"],
                               "old_value": n["old"], "new_value": n["new"], "unit": n["unit"], "reason": n["reason"],
                               "submitted_at": n["submitted_at"], "effective_at": n["effective_at"], "status": n["status"]})
    for sid, hist in d["commission_history"].items():
        for h in hist:
            out["commission_history"].append({"store_id": sid, "at": h["at"], "rate_pct": h["rate"]})
    for g in d["ground_truth"]:
        out["ground_truth"].append({"product_id": g["product_id"], "store_id": g["store_id"], "scenario": g["scenario"],
                                    "kinds": "|".join(g["kinds"])})
    return out


def write_csv(data: dict[str, list[dict]], out: Path) -> dict[str, int]:
    out.mkdir(parents=True, exist_ok=True)
    counts = {}
    for t, cols in TABLES.items():
        with (out / f"{t}.csv").open("w", newline="", encoding="utf-8") as f:
            w = csv.writer(f)
            w.writerow(cols)
            for r in data[t]:
                w.writerow([_cell(r[c]) for c in cols])
        counts[t] = len(data[t])
    return counts


def write_sqlite(data: dict[str, list[dict]], path: Path) -> None:
    """Готовый файл SQLite (те же таблицы и колонки): открывается в DB Browser, pandas, любом ORM."""
    if path.exists():
        path.unlink()
    con = sqlite3.connect(path)
    for t, cols in TABLES.items():
        con.execute(f"CREATE TABLE {t} ({', '.join(cols)})")
        con.executemany(f"INSERT INTO {t} VALUES ({', '.join('?' for _ in cols)})",
                        [[None if r[c] is None else _cell(r[c]) for c in cols] for r in data[t]])
    con.execute("CREATE INDEX offers_product ON offers(product_id)")
    con.execute("CREATE INDEX history_offer ON price_history(offer_id)")
    con.commit()
    con.close()


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--out", default="export")
    ap.add_argument("--zip", action="store_true", help="export.zip ham yaratish")
    args = ap.parse_args()
    out = Path(args.out)
    data = rows(build())
    counts = write_csv(data, out)
    (out / "schema.sql").write_text(SCHEMA_SQL, encoding="utf-8")
    (out / "import.sh").write_text(IMPORT_SH, encoding="utf-8")
    write_sqlite(data, out / "fairprice.sqlite")
    (out / "README.txt").write_text(
        "FairPrice demo baza (SINTETIK, uydirma do'konlar). Fayllar: *.csv (har jadval), schema.sql (PostgreSQL),\n"
        "import.sh (faqat *_test bazaga), fairprice.sqlite (tayyor SQLite). To'liq qo'llanma: docs/team/umarxoja_baza_import_qollanma.md\n",
        encoding="utf-8")
    for t, n in counts.items():
        print(f"{t:<20}{n:>9}")
    if args.zip:
        z = out.with_suffix(".zip")
        with zipfile.ZipFile(z, "w", zipfile.ZIP_DEFLATED) as zf:
            for p in sorted(out.iterdir()):
                zf.write(p, f"{out.name}/{p.name}")
        print("zip:", z, round(z.stat().st_size / 1e6, 2), "MB")


if __name__ == "__main__":
    main()
