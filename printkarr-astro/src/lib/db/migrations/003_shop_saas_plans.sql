-- Migration 003: 15-Day Free Trial, 3-Tier Monthly Subscriptions (Basic/Premium/Advanced),
-- Shop Self-Onboarding & Lead Capture Funnel

ALTER TABLE shops ADD COLUMN plan TEXT NOT NULL DEFAULT 'trial';
ALTER TABLE shops ADD COLUMN trial_ends_at TEXT;
ALTER TABLE shops ADD COLUMN subscription_ends_at TEXT;

-- Backfill existing shops with a 15-day free trial from migration time
UPDATE shops
SET trial_ends_at = datetime('now', '+15 days')
WHERE trial_ends_at IS NULL;

CREATE TABLE IF NOT EXISTS shop_leads (
  id TEXT PRIMARY KEY,
  owner_name TEXT NOT NULL,
  shop_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  city TEXT NOT NULL DEFAULT 'Vapi',
  daily_volume TEXT,
  source TEXT NOT NULL DEFAULT 'homepage',
  status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'contacted', 'onboarded', 'closed')),
  shop_id TEXT,
  notes TEXT,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_shop_leads_created ON shop_leads(created_at);
CREATE INDEX IF NOT EXISTS idx_shop_leads_status ON shop_leads(status);

CREATE TABLE IF NOT EXISTS shop_subscription_payments (
  id TEXT PRIMARY KEY,
  shop_id TEXT NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
  plan TEXT NOT NULL CHECK (plan IN ('basic', 'premium', 'advanced')),
  amount REAL NOT NULL,
  razorpay_order_id TEXT,
  razorpay_payment_id TEXT,
  status TEXT NOT NULL CHECK (status IN ('pending', 'paid', 'failed')),
  period_starts_at TEXT,
  period_ends_at TEXT,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_shop_sub_payments_shop ON shop_subscription_payments(shop_id, created_at);
