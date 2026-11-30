-- Migration 001: Multi-shop QR-to-AutoPrint SaaS tables & order columns
-- Run locally:  wrangler d1 execute printkarr-prod --local --file=./src/lib/db/migrations/001_multi_shop.sql
-- Run on prod:  wrangler d1 execute printkarr-prod --remote --file=./src/lib/db/migrations/001_multi_shop.sql

CREATE TABLE IF NOT EXISTS shops (
  id TEXT PRIMARY KEY,
  slug TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  owner_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  address TEXT NOT NULL,
  area TEXT NOT NULL DEFAULT 'Vapi',
  pin TEXT NOT NULL DEFAULT '396191',
  upi_id TEXT,
  bw_price REAL NOT NULL DEFAULT 2,
  color_price REAL NOT NULL DEFAULT 5,
  duplex_discount REAL NOT NULL DEFAULT 0,
  allow_pay_at_counter INTEGER NOT NULL DEFAULT 1,
  auto_print INTEGER NOT NULL DEFAULT 1,
  active INTEGER NOT NULL DEFAULT 1,
  pin_hash TEXT NOT NULL,
  agent_token_hash TEXT UNIQUE NOT NULL,
  agent_last_seen_at TEXT,
  agent_printer_name TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_shops_slug ON shops(slug);
CREATE INDEX IF NOT EXISTS idx_shops_agent_token ON shops(agent_token_hash);

ALTER TABLE orders ADD COLUMN shop_id TEXT;
ALTER TABLE orders ADD COLUMN token_number TEXT;
ALTER TABLE orders ADD COLUMN print_error TEXT;

CREATE INDEX IF NOT EXISTS idx_orders_shop_status ON orders(shop_id, status, created_at);
