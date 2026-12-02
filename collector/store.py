"""Запись в PostgreSQL. Каждый снимок хранит сырые данные и их SHA-256 — это доказательство для протокола."""
from __future__ import annotations

import os
from datetime import datetime, timezone
from typing import Any

import psycopg
from psycopg.rows import dict_row
from psycopg.types.json import Jsonb

from ml.trusted import TERMS_CASH, derive_trusted_fields

from .parsers import sha256_of

DATABASE_URL = os.getenv("DATABASE_URL", "postgresql://fairprice:fairprice@localhost:5432/fairprice")


# Additive-миграция доверенных полей: идемпотентна, чинит и свежую БД, и восстановленную из старого дампа.
_TRUSTED_COLUMNS = (
    "seller_id TEXT", "sku_id TEXT", "terms JSONB", "discount_started_at TIMESTAMPTZ",
    "discount_start_confirmed BOOLEAN", "history_complete_confirmed BOOLEAN",
)
_schema_ready = False


def ensure_schema(conn: psycopg.Connection) -> None:
    global _schema_ready
    if _schema_ready:
        return
    for col in _TRUSTED_COLUMNS:
        conn.execute(f"ALTER TABLE snapshots ADD COLUMN IF NOT EXISTS {col}")
    _schema_ready = True


def connect() -> psycopg.Connection:
    conn = psycopg.connect(DATABASE_URL, row_factory=dict_row, autocommit=True)
    ensure_schema(conn)
    return conn


def upsert_seller(conn: psycopg.Connection, seller: dict[str, Any], store: str = "uzum") -> str:
    conn.execute(
        """INSERT INTO sellers (id, store, name, on_platform_since)
           VALUES (%s, %s, %s, %s)
           ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name,
               on_platform_since = COALESCE(EXCLUDED.on_platform_since, sellers.on_platform_since)""",
        (seller["id"], store, seller.get("name"), seller.get("on_platform_since")),
    )
    return seller["id"]


def upsert_product(conn: psycopg.Connection, p: dict[str, Any], category: str | None = None,
                   seller_id: str | None = None) -> None:
    conn.execute(
        """INSERT INTO products (id, store, product_id, url, title, category, seller_id)
           VALUES (%(id)s, %(store)s, %(product_id)s, %(url)s, %(title)s, %(category)s, %(seller_id)s)
           ON CONFLICT (id) DO UPDATE SET title = EXCLUDED.title,
               category = COALESCE(EXCLUDED.category, products.category),
               seller_id = COALESCE(EXCLUDED.seller_id, products.seller_id)""",
        {**{k: p.get(k) for k in ("id", "store", "product_id", "url", "title")},
         "category": category, "seller_id": seller_id},
    )


def insert_snapshot(conn: psycopg.Connection, product_id: str, s: dict[str, Any], source: str) -> str:
    raw = s.get("raw") or {}
    digest = sha256_of(raw)
    now = datetime.now(timezone.utc)
    # Продавец — только если он пришёл вместе с этим снимком; прошлые значения не подставляем.
    seller_id = (s.get("seller") or {}).get("id")
    sku_id = product_id.split(":", 1)[1] if ":" in product_id else None
    history = conn.execute(
        """SELECT ts, price, old_price, seller_id, sku_id, terms, discount_started_at, discount_start_confirmed
             FROM snapshots WHERE product_id = %s AND seller_id IS NOT NULL ORDER BY ts""",
        (product_id,)).fetchall()
    t = derive_trusted_fields(history, now, s["price"], s.get("old_price"), seller_id, sku_id)
    conn.execute(
        """INSERT INTO snapshots (product_id, ts, price, old_price, card_price, installment_monthly,
                                  installment_months, stock_left, in_carts, source, raw_json, sha256,
                                  seller_id, sku_id, terms, discount_started_at,
                                  discount_start_confirmed, history_complete_confirmed)
           VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)""",
        (product_id, now, s["price"], s.get("old_price"), s.get("card_price"),
         s.get("installment_monthly"), s.get("installment_months"),
         s.get("stock_left"), s.get("in_carts"), source, Jsonb(raw), digest,
         seller_id, sku_id, Jsonb(TERMS_CASH), t["discount_started_at"],
         t["discount_start_confirmed"], t["history_complete_confirmed"]),
    )
    return digest


def get_snapshots(conn: psycopg.Connection, product_id: str) -> list[dict]:
    return conn.execute(
        "SELECT * FROM snapshots WHERE product_id = %s ORDER BY ts", (product_id,)).fetchall()
