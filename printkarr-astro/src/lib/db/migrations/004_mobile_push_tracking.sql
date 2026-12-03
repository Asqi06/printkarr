-- Migration 004: Mobile Push Tokens (FCM) & Live Rider GPS Tracking

CREATE TABLE IF NOT EXISTS device_push_tokens (
  id TEXT PRIMARY KEY,
  user_id TEXT,
  shop_id TEXT,
  role TEXT NOT NULL CHECK (role IN ('admin', 'shop_owner', 'rider', 'customer')),
  fcm_token TEXT UNIQUE NOT NULL,
  device_name TEXT,
  platform TEXT NOT NULL DEFAULT 'android',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_push_tokens_role ON device_push_tokens(role);
CREATE INDEX IF NOT EXISTS idx_push_tokens_shop ON device_push_tokens(shop_id);
CREATE INDEX IF NOT EXISTS idx_push_tokens_user ON device_push_tokens(user_id);

ALTER TABLE orders ADD COLUMN rider_id TEXT;
ALTER TABLE orders ADD COLUMN rider_lat REAL;
ALTER TABLE orders ADD COLUMN rider_lng REAL;
ALTER TABLE orders ADD COLUMN rider_updated_at TEXT;

CREATE INDEX IF NOT EXISTS idx_orders_rider ON orders(rider_id, status);
