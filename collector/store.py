"""Запись в PostgreSQL. Каждый снимок хранит сырые данные и их SHA-256 — это доказательство для протокола."""
from __future__ import annotations

import os
from typing import Any

import psycopg
from psycopg.rows import dict_row
from psycopg.types.json import Jsonb

from .parsers import sha256_of

DATABASE_URL = os.getenv("DATABASE_URL", "postgresql://fairprice:fairprice@localhost:5432/fairprice")


def connect() -> psycopg.Connection:
    return psycopg.connect(DATABASE_URL, row_factory=dict_row, autocommit=True)


def upsert_product(conn: psycopg.Connection, p: dict[str, Any], category: str | None = None) -> None:
    conn.execute(
        """INSERT INTO products (id, store, product_id, url, title, category)
           VALUES (%(id)s, %(store)s, %(product_id)s, %(url)s, %(title)s, %(category)s)
           ON CONFLICT (id) DO UPDATE SET title = EXCLUDED.title,
               category = COALESCE(EXCLUDED.category, products.category)""",
        {**{k: p.get(k) for k in ("id", "store", "product_id", "url", "title")}, "category": category},
    )


def insert_snapshot(conn: psycopg.Connection, product_id: str, s: dict[str, Any], source: str) -> str:
    raw = s.get("raw") or {}
    digest = sha256_of(raw)
    conn.execute(
        """INSERT INTO snapshots (product_id, price, old_price, card_price, installment_monthly,
                                  installment_months, stock_left, in_carts, source, raw_json, sha256)
           VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)""",
        (product_id, s["price"], s.get("old_price"), s.get("card_price"),
         s.get("installment_monthly"), s.get("installment_months"),
         s.get("stock_left"), s.get("in_carts"), source, Jsonb(raw), digest),
    )
    return digest


def get_snapshots(conn: psycopg.Connection, product_id: str) -> list[dict]:
    return conn.execute(
        "SELECT * FROM snapshots WHERE product_id = %s ORDER BY ts", (product_id,)).fetchall()
