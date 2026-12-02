-- FairPrice AI — sintetik baza (v3). Alohida sxema `synth`: eski Uzum jadvallari (products, reviews...) bilan to'qnashmaydi.
-- Hamma ma'lumot UYDIRMA (is_synthetic = true). Qarang: docs/synthetic-data-spec.md
CREATE SCHEMA IF NOT EXISTS synth;

CREATE TABLE IF NOT EXISTS synth.stores (
    id            TEXT PRIMARY KEY,
    name          TEXT NOT NULL,
    type          TEXT NOT NULL CHECK (type IN ('marketplace', 'electronics', 'supermarket', 'pharmacy')),
    city          TEXT NOT NULL,
    opened_at     DATE NOT NULL,
    rating        REAL,
    is_synthetic  BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS synth.category_norms (
    category             TEXT NOT NULL,
    subcategory          TEXT NOT NULL,
    median_margin_pct    REAL NOT NULL,
    commission_norm_pct  REAL NOT NULL,
    is_synthetic         BOOLEAN NOT NULL DEFAULT TRUE,
    PRIMARY KEY (category, subcategory)
);

CREATE TABLE IF NOT EXISTS synth.commission_rates (
    store_id        TEXT NOT NULL REFERENCES synth.stores(id),
    category        TEXT NOT NULL,
    commission_pct  REAL NOT NULL,
    is_synthetic    BOOLEAN NOT NULL DEFAULT TRUE,
    PRIMARY KEY (store_id, category)
);

CREATE TABLE IF NOT EXISTS synth.products (
    id             TEXT PRIMARY KEY,
    category       TEXT NOT NULL CHECK (category IN ('food', 'electronics', 'medicine')),
    subcategory    TEXT NOT NULL,
    brand          TEXT NOT NULL,
    title          TEXT NOT NULL,
    unit           TEXT,
    quality_score  INT NOT NULL,
    ref_price      BIGINT NOT NULL,
    is_synthetic   BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS synth.offers (
    id                    TEXT PRIMARY KEY,
    product_id            TEXT NOT NULL REFERENCES synth.products(id),
    store_id              TEXT NOT NULL REFERENCES synth.stores(id),
    price                 BIGINT NOT NULL,
    old_price             BIGINT,
    shown_discount_pct    INT,
    rating                REAL,
    stock_left            INT,
    in_carts              INT,
    installment_monthly   BIGINT,
    installment_months    INT,
    promo_label           TEXT,
    updated_at            TIMESTAMP NOT NULL,
    is_synthetic          BOOLEAN NOT NULL DEFAULT TRUE,
    UNIQUE (product_id, store_id)
);
CREATE INDEX IF NOT EXISTS synth_offers_product ON synth.offers(product_id);
CREATE INDEX IF NOT EXISTS synth_offers_store ON synth.offers(store_id);

CREATE TABLE IF NOT EXISTS synth.price_history (
    offer_id   TEXT NOT NULL REFERENCES synth.offers(id),
    date       DATE NOT NULL,
    price      BIGINT NOT NULL,
    old_price  BIGINT,
    PRIMARY KEY (offer_id, date)
);

CREATE TABLE IF NOT EXISTS synth.counter_history (
    offer_id    TEXT NOT NULL REFERENCES synth.offers(id),
    ts          TIMESTAMP NOT NULL,
    stock_left  INT,
    in_carts    INT,
    PRIMARY KEY (offer_id, ts)
);

-- Javoblar varag'i: faqat AI sifatini o'lchash uchun. Detektorlarga kirish sifatida BERILMAYDI.
CREATE TABLE IF NOT EXISTS synth.ground_truth (
    entity_type   TEXT NOT NULL CHECK (entity_type IN ('offer', 'store_category')),
    entity_id     TEXT NOT NULL,                 -- offer: "o00001"; store_category: "s03:electronics"
    anomaly_type  TEXT NOT NULL,
    PRIMARY KEY (entity_type, entity_id, anomaly_type)
);

-- AI natijasi (Umarxo'ja yozadi). Ikkala platforma ham shuni o'qiydi.
CREATE TABLE IF NOT EXISTS synth.findings (
    id             BIGSERIAL PRIMARY KEY,
    offer_id       TEXT REFERENCES synth.offers(id),      -- do'kon darajasidagi holatlarda NULL
    store_id       TEXT REFERENCES synth.stores(id),
    category       TEXT,
    type           TEXT NOT NULL,
    severity       TEXT NOT NULL CHECK (severity IN ('FACT', 'SIGNAL')),
    score          REAL,
    evidence_json  JSONB NOT NULL DEFAULT '{}',
    rule_ref       TEXT,
    status         TEXT NOT NULL DEFAULT 'new',            -- new | confirmed | rejected
    detected_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS synth_findings_type ON synth.findings(type, severity);

CREATE TABLE IF NOT EXISTS synth.reviews (
    id          BIGSERIAL PRIMARY KEY,
    finding_id  BIGINT NOT NULL REFERENCES synth.findings(id),
    decision    TEXT NOT NULL CHECK (decision IN ('confirm', 'reject')),
    comment     TEXT,
    ts          TIMESTAMPTZ NOT NULL DEFAULT now()
);
