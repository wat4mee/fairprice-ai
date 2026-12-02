"""Загрузка синтетической базы в PostgreSQL (схема `synth`).

    python -m data_gen.load --seed 42            # перезаписать данные генератора
    python -m data_gen.load --seed 42 --reset    # удалить всю схему synth и создать заново

Внимание: без --reset очищаются таблицы генератора вместе со связанными findings/reviews (CASCADE),
потому что id предложений привязаны к seed. Нужен DATABASE_URL (по умолчанию как в collector/store.py).
"""
from __future__ import annotations

import argparse
from datetime import date
from pathlib import Path

from .generate import COLUMNS, build

SCHEMA = Path(__file__).resolve().parent.parent / "db" / "synthetic_schema.sql"
# Порядок важен из-за внешних ключей.
ORDER = ["stores", "category_norms", "commission_rates", "products", "offers",
         "price_history", "counter_history", "ground_truth"]


def load(seed: int = 42, end_date: date = date(2026, 12, 2), reset: bool = False) -> dict[str, int]:
    from collector.store import connect   # импорт здесь, чтобы генератор работал без psycopg

    tables = build(seed, end_date)
    conn = connect()
    try:
        if reset:
            conn.execute("DROP SCHEMA IF EXISTS synth CASCADE")
        conn.execute(SCHEMA.read_text(encoding="utf-8"))
        conn.execute("TRUNCATE " + ", ".join(f"synth.{t}" for t in ORDER) + " CASCADE")
        counts: dict[str, int] = {}
        for name in ORDER:
            cols = COLUMNS[name]
            with conn.cursor() as cur:
                with cur.copy(f"COPY synth.{name} ({', '.join(cols)}) FROM STDIN") as cp:
                    for row in tables[name]:
                        cp.write_row([row[c] for c in cols])
            counts[name] = len(tables[name])
        return counts
    finally:
        conn.close()


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--seed", type=int, default=42)
    ap.add_argument("--end-date", default="2026-12-02")
    ap.add_argument("--reset", action="store_true")
    args = ap.parse_args()
    for name, n in load(args.seed, date.fromisoformat(args.end_date), args.reset).items():
        print(f"synth.{name:<17}{n:>8}")


if __name__ == "__main__":
    main()
