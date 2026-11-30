-- Migration 002: Shop Revenue & Convenience Features
-- (1-Tap Upsells, Urgent Priority Queue, ID Card / Passport Sheet Studio, Shop Prepaid Passes)

ALTER TABLE shops ADD COLUMN addons_json TEXT;
ALTER TABLE shops ADD COLUMN id_card_price REAL NOT NULL DEFAULT 15;
ALTER TABLE shops ADD COLUMN passport_sheet_price REAL NOT NULL DEFAULT 40;

ALTER TABLE orders ADD COLUMN addons_json TEXT;
ALTER TABLE orders ADD COLUMN addons_fee REAL NOT NULL DEFAULT 0;
ALTER TABLE orders ADD COLUMN priority INTEGER NOT NULL DEFAULT 0;
ALTER TABLE orders ADD COLUMN job_mode TEXT NOT NULL DEFAULT 'document';

CREATE INDEX IF NOT EXISTS idx_orders_shop_priority ON orders(shop_id, status, priority DESC, created_at ASC);

CREATE TABLE IF NOT EXISTS shop_passes (
  id TEXT PRIMARY KEY,
  shop_id TEXT NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
  phone TEXT NOT NULL,
  customer_name TEXT NOT NULL,
  bw_credits INTEGER NOT NULL DEFAULT 0,
  color_credits INTEGER NOT NULL DEFAULT 0,
  total_paid REAL NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  UNIQUE(shop_id, phone)
);

CREATE INDEX IF NOT EXISTS idx_shop_passes_shop_phone ON shop_passes(shop_id, phone);

CREATE TABLE IF NOT EXISTS shop_pass_txns (
  id TEXT PRIMARY KEY,
  shop_id TEXT NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
  pass_id TEXT NOT NULL REFERENCES shop_passes(id) ON DELETE CASCADE,
  type TEXT NOT NULL CHECK (type IN ('topup', 'use')),
  bw_delta INTEGER NOT NULL DEFAULT 0,
  color_delta INTEGER NOT NULL DEFAULT 0,
  amount REAL NOT NULL DEFAULT 0,
  order_id TEXT,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_shop_pass_txns_shop_created ON shop_pass_txns(shop_id, created_at);
