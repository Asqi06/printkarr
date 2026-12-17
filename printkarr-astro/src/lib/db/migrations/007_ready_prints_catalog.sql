-- Migration 007: Ready Prints Catalog, Unified Order Items, Phone OTP & Order Issues (PRD v1.0)

CREATE TABLE IF NOT EXISTS products (
  id TEXT PRIMARY KEY,
  slug TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  category TEXT NOT NULL,
  price REAL NOT NULL,
  mrp REAL NOT NULL,
  pages TEXT,
  binding TEXT,
  image TEXT,
  languages_json TEXT,
  stock INTEGER NOT NULL DEFAULT 50,
  active INTEGER NOT NULL DEFAULT 1,
  phase INTEGER NOT NULL DEFAULT 1,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_products_category_active ON products(category, active, sort_order);

CREATE TABLE IF NOT EXISTS order_items (
  id TEXT PRIMARY KEY,
  order_id TEXT NOT NULL,
  purchase_id TEXT,
  item_type TEXT NOT NULL CHECK (item_type IN ('file', 'product')),
  product_id TEXT,
  file_draft_id TEXT,
  name TEXT NOT NULL,
  settings_json TEXT,
  qty INTEGER NOT NULL DEFAULT 1,
  unit_price REAL NOT NULL,
  total_price REAL NOT NULL,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_order_items_order ON order_items(order_id);
CREATE INDEX IF NOT EXISTS idx_order_items_purchase ON order_items(purchase_id);

CREATE TABLE IF NOT EXISTS otp_challenges (
  phone TEXT PRIMARY KEY,
  code_hash TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  attempts INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS order_issues (
  id TEXT PRIMARY KEY,
  order_id TEXT,
  customer_phone TEXT NOT NULL,
  issue_type TEXT NOT NULL CHECK (issue_type IN ('reprint', 'missing', 'late', 'quality', 'other')),
  note TEXT NOT NULL,
  photo_key TEXT,
  status TEXT NOT NULL DEFAULT 'open',
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_order_issues_status ON order_issues(status, created_at DESC);
