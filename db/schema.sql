-- FairPrice AI — схема БД (PostgreSQL 16)
-- Применяется автоматически при первом запуске контейнера postgres (docker-entrypoint-initdb.d).

CREATE TABLE IF NOT EXISTS sellers (
    id                 TEXT PRIMARY KEY,          -- "<store>:<seller_id>"
    store              TEXT NOT NULL,
    name               TEXT,
    on_platform_since  DATE
);

CREATE TABLE IF NOT EXISTS products (
    id            TEXT PRIMARY KEY,               -- "<store>:<sku_id>"
    store         TEXT NOT NULL,                  -- uzum | texnomart | asaxiy | olcha
    product_id    TEXT,                           -- id товара в магазине
    url           TEXT NOT NULL,
    title         TEXT NOT NULL,
    category      TEXT,
    brand         TEXT,
    model         TEXT,
    memory        TEXT,
    seller_id     TEXT REFERENCES sellers(id),
    first_seen    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS snapshots (
    id                   BIGSERIAL PRIMARY KEY,
    product_id           TEXT NOT NULL REFERENCES products(id),
    ts                   TIMESTAMPTZ NOT NULL DEFAULT now(),
    price                BIGINT NOT NULL,         -- текущая цена (sellPrice), сум
    old_price            BIGINT,                  -- зачёркнутая цена (fullPrice), сум
    card_price           BIGINT,                  -- цена по карте Uzum, если есть
    installment_monthly  BIGINT,                  -- платёж в месяц
    installment_months   INT,                     -- число месяцев для этого платежа
    stock_left           INT,                     -- «N dona xarid qilish mumkin»
    in_carts             INT,                     -- «N kishining savatida»
    source               TEXT NOT NULL,           -- search_api | product_page
    raw_json             JSONB NOT NULL,          -- сырые данные = доказательство
    sha256               TEXT NOT NULL,           -- хеш raw_json
    -- доверенные поля (пишет сборщик в момент наблюдения; те же ALTER — в collector/store.py::ensure_schema)
    seller_id                   TEXT,
    sku_id                      TEXT,
    terms                       JSONB,
    discount_started_at         TIMESTAMPTZ,
    discount_start_confirmed    BOOLEAN,
    history_complete_confirmed  BOOLEAN
);
CREATE INDEX IF NOT EXISTS snapshots_product_ts ON snapshots(product_id, ts DESC);

CREATE TABLE IF NOT EXISTS matches (
    product_id        TEXT NOT NULL REFERENCES products(id),
    other_product_id  TEXT NOT NULL REFERENCES products(id),
    score             REAL NOT NULL,
    PRIMARY KEY (product_id, other_product_id)
);

CREATE TABLE IF NOT EXISTS cases (
    id             TEXT PRIMARY KEY,              -- "c_<n>"
    product_id     TEXT NOT NULL REFERENCES products(id),
    status         TEXT NOT NULL,                 -- FACT | SIGNAL | INSUFFICIENT_DATA | NORMAL
    reasons_json   JSONB NOT NULL DEFAULT '[]',
    coverage_days  REAL NOT NULL DEFAULT 0,
    result_json    JSONB NOT NULL,                -- полный ответ /check
    created_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS cases_status ON cases(status);

CREATE TABLE IF NOT EXISTS reviews (
    id        BIGSERIAL PRIMARY KEY,
    case_id   TEXT NOT NULL REFERENCES cases(id),
    decision  TEXT NOT NULL CHECK (decision IN ('confirm', 'reject')),
    comment   TEXT,
    ts        TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS labels (
    case_id    TEXT NOT NULL REFERENCES cases(id),
    labeler    TEXT NOT NULL DEFAULT 'team',
    decision   TEXT NOT NULL,                 -- soxta | halol | skip (ручная разметка, backend/app/labels.py)
    comment    TEXT,
    ts         TIMESTAMPTZ NOT NULL DEFAULT now(),
    PRIMARY KEY (case_id, labeler)
);
