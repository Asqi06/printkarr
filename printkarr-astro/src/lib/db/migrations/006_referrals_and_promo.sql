-- Migration 006: Gradual Anti-Loss Referral Tracking + Active Dec 20 P1G1F Promo Metadata
CREATE TABLE IF NOT EXISTS referrals (
  id TEXT PRIMARY KEY,
  referrer_id TEXT NOT NULL,
  referee_id TEXT NOT NULL UNIQUE,
  referral_code TEXT NOT NULL,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'qualified', 'rewarded')),
  qualifying_topup_amount REAL DEFAULT 0,
  qualifying_topup_at TEXT,
  delivered_orders_count INTEGER DEFAULT 0,
  referrer_reward_total REAL DEFAULT 0,
  referee_reward_total REAL DEFAULT 0,
  stage_0_paid INTEGER DEFAULT 0,
  stage_1_paid INTEGER DEFAULT 0,
  stage_2_paid INTEGER DEFAULT 0,
  stage_3_paid INTEGER DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_referrals_referrer ON referrals(referrer_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_referrals_code ON referrals(referral_code);
