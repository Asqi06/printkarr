-- PrintKarr Database Schema for Cloudflare D1
-- Run with: wrangler d1 execute printkarr-prod --file=./schema.sql

-- Users table
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  password_hash TEXT,
  phone TEXT,
  role TEXT NOT NULL CHECK (role IN ('customer', 'admin', 'rider')),
  student INTEGER NOT NULL DEFAULT 0,
  google_id TEXT UNIQUE,
  referral_code TEXT UNIQUE,
  marketing_opt_in INTEGER NOT NULL DEFAULT 0,
  is_deleted INTEGER NOT NULL DEFAULT 0,
  deleted_at TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_users_google_id ON users(google_id);
CREATE INDEX IF NOT EXISTS idx_users_referral_code ON users(referral_code);

-- Addresses table
CREATE TABLE IF NOT EXISTS addresses (
  id TEXT PRIMARY KEY,
  customer_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  label TEXT NOT NULL,
  name TEXT NOT NULL,
  phone TEXT NOT NULL,
  address TEXT NOT NULL,
  area TEXT NOT NULL,
  landmark TEXT,
  pin TEXT NOT NULL,
  lat REAL,
  lng REAL,
  is_default INTEGER NOT NULL DEFAULT 0,
  campus_id TEXT,
  institution_name TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_addresses_customer ON addresses(customer_id);
CREATE INDEX IF NOT EXISTS idx_addresses_campus ON addresses(campus_id);

-- Orders table
CREATE TABLE IF NOT EXISTS orders (
  id TEXT PRIMARY KEY,
  customer_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  draft_id TEXT,
  purchase_id TEXT,
  document TEXT NOT NULL,
  file_ext TEXT NOT NULL,
  stored_filename TEXT NOT NULL,
  pages INTEGER NOT NULL,
  eff_pages INTEGER NOT NULL,
  bw_pages INTEGER NOT NULL,
  color_pages INTEGER NOT NULL,
  copies INTEGER NOT NULL,
  print_type TEXT NOT NULL CHECK (print_type IN ('bw', 'color', 'mixed')),
  sides TEXT NOT NULL CHECK (sides IN ('single', 'double')),
  paper_gsm TEXT NOT NULL CHECK (paper_gsm IN ('75gsm', '100gsm', 'glossy')),
  orientation TEXT NOT NULL CHECK (orientation IN ('portrait', 'landscape', 'auto')),
  binding TEXT NOT NULL CHECK (binding IN ('none', 'staple', 'spiral', 'wiro', 'hardcover')),
  notes TEXT,
  address_id TEXT NOT NULL REFERENCES addresses(id),
  delivery_zone TEXT NOT NULL,
  delivery_mode TEXT NOT NULL CHECK (delivery_mode IN ('address', 'campus', 'pickup', 'express')),
  campus_id TEXT,
  slot_id TEXT,
  delivery_fee REAL NOT NULL DEFAULT 0,
  subtotal REAL NOT NULL,
  bulk_discount REAL NOT NULL DEFAULT 0,
  first_print_discount REAL NOT NULL DEFAULT 0,
  pack_discount REAL NOT NULL DEFAULT 0,
  coupon_discount REAL NOT NULL DEFAULT 0,
  referral_discount REAL NOT NULL DEFAULT 0,
  processing_fee REAL NOT NULL DEFAULT 0,
  late_night_fee REAL NOT NULL DEFAULT 0,
  surge_fee REAL NOT NULL DEFAULT 0,
  total REAL NOT NULL,
  status TEXT NOT NULL CHECK (status IN (
    'CREATED', 'PAYMENT_PENDING', 'CONFIRMED', 'PRINT_QUEUE', 'PRINTING',
    'PRINTED', 'READY_FOR_PICKUP', 'RIDER_ASSIGNED', 'OUT_FOR_DELIVERY',
    'DELIVERED', 'CANCELLED', 'PAYMENT_FAILED', 'PRINT_FAILED',
    'DELIVERY_FAILED', 'REFUNDED'
  )),
  payment_status TEXT NOT NULL CHECK (payment_status IN ('pending', 'paid', 'demo', 'refunded', 'failed')),
  payment_method TEXT,
  pack_sub_id TEXT,
  pack_restored INTEGER NOT NULL DEFAULT 0,
  print_awaiting_verification INTEGER NOT NULL DEFAULT 0,
  print_agent_active INTEGER NOT NULL DEFAULT 0,
  print_owner TEXT,
  print_progress INTEGER,
  print_stop_requested INTEGER NOT NULL DEFAULT 0,
  idempotency_key TEXT UNIQUE,
  gstin TEXT,
  company_name TEXT,
  cod_confirmed INTEGER NOT NULL DEFAULT 0,
  shop_id TEXT,
  token_number TEXT,
  print_error TEXT,
  addons_json TEXT,
  addons_fee REAL NOT NULL DEFAULT 0,
  priority INTEGER NOT NULL DEFAULT 0,
  job_mode TEXT NOT NULL DEFAULT 'document',
  rider_id TEXT,
  rider_lat REAL,
  rider_lng REAL,
  rider_updated_at TEXT,
  is_deleted INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  printed_at TEXT
);

CREATE INDEX IF NOT EXISTS idx_orders_customer ON orders(customer_id);
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);
CREATE INDEX IF NOT EXISTS idx_orders_created ON orders(created_at);
CREATE INDEX IF NOT EXISTS idx_orders_purchase ON orders(purchase_id);
CREATE INDEX IF NOT EXISTS idx_orders_shop_status ON orders(shop_id, status, created_at);
CREATE INDEX IF NOT EXISTS idx_orders_shop_priority ON orders(shop_id, status, priority DESC, created_at ASC);

-- Partner Print Shops (Multi-shop QR-to-AutoPrint SaaS)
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
  addons_json TEXT,
  id_card_price REAL NOT NULL DEFAULT 15,
  passport_sheet_price REAL NOT NULL DEFAULT 40,
  allow_pay_at_counter INTEGER NOT NULL DEFAULT 1,
  auto_print INTEGER NOT NULL DEFAULT 1,
  active INTEGER NOT NULL DEFAULT 1,
  plan TEXT NOT NULL DEFAULT 'trial',
  trial_ends_at TEXT,
  subscription_ends_at TEXT,
  pin_hash TEXT NOT NULL,
  agent_token_hash TEXT UNIQUE NOT NULL,
  agent_last_seen_at TEXT,
  agent_printer_name TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_shops_slug ON shops(slug);
CREATE INDEX IF NOT EXISTS idx_shops_agent_token ON shops(agent_token_hash);

-- Interested Shop Owner Leads (Homepage / Popup / Self-Onboard Funnel)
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

-- Mobile Device Push Tokens (FCM)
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

-- Shop-Branded Prepaid Print Passes (Zero Udhaari)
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

-- Purchases (shared baskets) table
CREATE TABLE IF NOT EXISTS purchases (
  id TEXT PRIMARY KEY,
  customer_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  status TEXT NOT NULL CHECK (status IN ('CREATED', 'CONFIRMED', 'CANCELLED', 'REFUNDED')),
  payment_status TEXT NOT NULL CHECK (payment_status IN ('pending', 'paid', 'demo', 'refunded', 'failed')),
  payment_method TEXT,
  gateway_order_id TEXT,
  subtotal REAL NOT NULL,
  bulk_discount REAL NOT NULL DEFAULT 0,
  delivery_fee REAL NOT NULL DEFAULT 0,
  total REAL NOT NULL,
  address_id TEXT NOT NULL REFERENCES addresses(id),
  delivery_slot TEXT NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_purchases_customer ON purchases(customer_id);
CREATE INDEX IF NOT EXISTS idx_purchases_status ON purchases(status);

-- Purchase items (linking orders to purchases)
CREATE TABLE IF NOT EXISTS purchase_items (
  id TEXT PRIMARY KEY,
  purchase_id TEXT NOT NULL REFERENCES purchases(id) ON DELETE CASCADE,
  order_id TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_purchase_items_purchase ON purchase_items(purchase_id);
CREATE INDEX IF NOT EXISTS idx_purchase_items_order ON purchase_items(order_id);

-- Drafts table
CREATE TABLE IF NOT EXISTS drafts (
  id TEXT PRIMARY KEY,
  customer_id TEXT REFERENCES users(id) ON DELETE CASCADE,
  guest TEXT,
  document TEXT NOT NULL,
  stored TEXT NOT NULL,
  pages INTEGER NOT NULL,
  file_type TEXT NOT NULL CHECK (file_type IN ('pdf', 'image')),
  file_ext TEXT NOT NULL,
  selections TEXT, -- JSON
  form TEXT, -- JSON
  contact_form TEXT, -- JSON
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_drafts_customer ON drafts(customer_id);
CREATE INDEX IF NOT EXISTS idx_drafts_guest ON drafts(guest);
CREATE INDEX IF NOT EXISTS idx_drafts_created ON drafts(created_at);

-- Wallets table
CREATE TABLE IF NOT EXISTS wallets (
  customer_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  balance REAL NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL
);

-- Wallet transactions table
CREATE TABLE IF NOT EXISTS wallet_transactions (
  id TEXT PRIMARY KEY,
  customer_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  type TEXT NOT NULL CHECK (type IN (
    'topup', 'payment', 'refund', 'bonus', 'referral',
    'wallet_credit', 'free_files'
  )),
  amount REAL NOT NULL,
  balance_after REAL NOT NULL,
  order_id TEXT,
  purchase_id TEXT,
  coupon_code TEXT,
  referral_code TEXT,
  description TEXT NOT NULL,
  free_files TEXT, -- JSON
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_wallet_tx_customer ON wallet_transactions(customer_id);
CREATE INDEX IF NOT EXISTS idx_wallet_tx_created ON wallet_transactions(created_at);
CREATE INDEX IF NOT EXISTS idx_wallet_tx_order ON wallet_transactions(order_id);

-- Coupons table
CREATE TABLE IF NOT EXISTS coupons (
  code TEXT PRIMARY KEY,
  type TEXT NOT NULL CHECK (type IN ('percent', 'fixed')),
  value REAL NOT NULL,
  min_order REAL NOT NULL DEFAULT 0,
  influencer TEXT,
  expiry TEXT NOT NULL,
  active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_coupons_active ON coupons(active);
CREATE INDEX IF NOT EXISTS idx_coupons_expiry ON coupons(expiry);

-- Packs table
CREATE TABLE IF NOT EXISTS packs (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  blurb TEXT,
  bw INTEGER NOT NULL,
  color INTEGER NOT NULL,
  files INTEGER NOT NULL,
  price REAL NOT NULL,
  save REAL NOT NULL,
  active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL
);

-- Pack subscriptions table
CREATE TABLE IF NOT EXISTS pack_subscriptions (
  id TEXT PRIMARY KEY,
  customer_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  pack_id TEXT NOT NULL REFERENCES packs(id),
  bw_used INTEGER NOT NULL DEFAULT 0,
  color_used INTEGER NOT NULL DEFAULT 0,
  files_used INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL CHECK (status IN ('active', 'expired', 'cancelled')),
  starts_at TEXT NOT NULL,
  ends_at TEXT NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_pack_subs_customer ON pack_subscriptions(customer_id);
CREATE INDEX IF NOT EXISTS idx_pack_subs_status ON pack_subscriptions(status);

-- Settings table (single row)
CREATE TABLE IF NOT EXISTS settings (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  business_name TEXT NOT NULL,
  business_phone TEXT,
  business_email TEXT,
  business_address TEXT,
  hours TEXT,
  order_max_file_mb INTEGER NOT NULL DEFAULT 20,
  order_max_pages INTEGER NOT NULL DEFAULT 1000,
  order_min_total REAL NOT NULL DEFAULT 0,
  festival_theme TEXT,
  campaign TEXT, -- JSON
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

-- Pricing table (single row)
CREATE TABLE IF NOT EXISTS pricing (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  bw REAL NOT NULL DEFAULT 2,
  color REAL NOT NULL DEFAULT 5,
  student_bw REAL NOT NULL DEFAULT 1.5,
  student_color REAL NOT NULL DEFAULT 4,
  print_offers TEXT, -- JSON
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

-- Reviews table
CREATE TABLE IF NOT EXISTS reviews (
  id TEXT PRIMARY KEY,
  customer_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  order_id TEXT REFERENCES orders(id) ON DELETE SET NULL,
  rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
  text TEXT NOT NULL,
  verified INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_reviews_customer ON reviews(customer_id);
CREATE INDEX IF NOT EXISTS idx_reviews_order ON reviews(order_id);

-- Notifications table
CREATE TABLE IF NOT EXISTS notifications (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  type TEXT NOT NULL,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  read INTEGER NOT NULL DEFAULT 0,
  data TEXT, -- JSON
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_notifications_read ON notifications(read);
CREATE INDEX IF NOT EXISTS idx_notifications_created ON notifications(created_at);

-- Referrals table (gradual anti-loss rewards on verified ₹99+ top-up + delivered orders)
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

-- Sessions table (for server-side session storage if not using KV)
CREATE TABLE IF NOT EXISTS sessions (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_sessions_expires ON sessions(expires_at);

-- OTP table (for email/phone verification)
CREATE TABLE IF NOT EXISTS otps (
  id TEXT PRIMARY KEY,
  contact TEXT NOT NULL, -- email or phone
  code TEXT NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('email', 'phone')),
  purpose TEXT NOT NULL CHECK (purpose IN ('login', 'signup', 'verify', 'reset')),
  expires_at TEXT NOT NULL,
  used INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_otps_contact ON otps(contact);
CREATE INDEX IF NOT EXISTS idx_otps_expires ON otps(expires_at);

-- Share tokens (for public PDF links)
CREATE TABLE IF NOT EXISTS share_tokens (
  token TEXT PRIMARY KEY,
  order_id TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_share_tokens_order ON share_tokens(order_id);
CREATE INDEX IF NOT EXISTS idx_share_tokens_expires ON share_tokens(expires_at);

-- Print queue (for admin)
CREATE TABLE IF NOT EXISTS print_queue (
  id TEXT PRIMARY KEY,
  order_id TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  status TEXT NOT NULL CHECK (status IN ('queued', 'printing', 'completed', 'failed')),
  priority INTEGER NOT NULL DEFAULT 0,
  printer_id TEXT,
  started_at TEXT,
  completed_at TEXT,
  error TEXT,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_print_queue_status ON print_queue(status);
CREATE INDEX IF NOT EXISTS idx_print_queue_priority ON print_queue(priority DESC, created_at);

-- Analytics events (for tracking)
CREATE TABLE IF NOT EXISTS analytics_events (
  id TEXT PRIMARY KEY,
  event_type TEXT NOT NULL,
  user_id TEXT,
  session_id TEXT,
  page TEXT,
  data TEXT, -- JSON
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_analytics_type ON analytics_events(event_type);
CREATE INDEX IF NOT EXISTS idx_analytics_user ON analytics_events(user_id);
CREATE INDEX IF NOT EXISTS idx_analytics_session ON analytics_events(session_id, created_at);
CREATE INDEX IF NOT EXISTS idx_analytics_created ON analytics_events(created_at);

-- First-party funnel, attribution & drop-off sessions
CREATE TABLE IF NOT EXISTS funnel_sessions (
  session_id TEXT PRIMARY KEY,
  channel TEXT NOT NULL,
  source_name TEXT NOT NULL,
  referrer_host TEXT,
  referrer_url TEXT,
  utm_source TEXT,
  utm_medium TEXT,
  utm_campaign TEXT,
  utm_term TEXT,
  keyword TEXT,
  intent_topic TEXT NOT NULL,
  landing_page TEXT NOT NULL,
  last_page TEXT NOT NULL,
  pages_visited TEXT NOT NULL DEFAULT '[]',
  max_stage INTEGER NOT NULL DEFAULT 1,
  stage_label TEXT NOT NULL DEFAULT 'Landed',
  last_event TEXT NOT NULL DEFAULT 'page_view',
  last_click_label TEXT,
  last_click_page TEXT,
  device_type TEXT NOT NULL DEFAULT 'desktop',
  lang TEXT NOT NULL DEFAULT 'en',
  chat_used INTEGER NOT NULL DEFAULT 0,
  whatsapp_clicked INTEGER NOT NULL DEFAULT 0,
  lead_submitted INTEGER NOT NULL DEFAULT 0,
  order_id TEXT,
  revenue REAL NOT NULL DEFAULT 0,
  page_views INTEGER NOT NULL DEFAULT 1,
  click_count INTEGER NOT NULL DEFAULT 0,
  duration_sec INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_funnel_created ON funnel_sessions(created_at);
CREATE INDEX IF NOT EXISTS idx_funnel_channel ON funnel_sessions(channel, created_at);
CREATE INDEX IF NOT EXISTS idx_funnel_stage ON funnel_sessions(max_stage, created_at);
CREATE INDEX IF NOT EXISTS idx_funnel_landing ON funnel_sessions(landing_page, created_at);

-- Contact enquiries table (used by /api/contact)
CREATE TABLE IF NOT EXISTS contact_enquiries (
  id TEXT PRIMARY KEY,
  topic TEXT NOT NULL,
  name TEXT NOT NULL,
  phone TEXT NOT NULL,
  email TEXT NOT NULL,
  message TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_contact_enquiries_created ON contact_enquiries(created_at);

-- DPDP Act 2023 / CCPA Consent Audit Trail
CREATE TABLE IF NOT EXISTS consent_audit_log (
  id TEXT PRIMARY KEY,
  user_id TEXT,
  guest_id TEXT,
  consent_type TEXT NOT NULL CHECK (consent_type IN (
    'checkout_terms', 'signup_dpdp', 'marketing_opt_in', 'marketing_opt_out',
    'cookie_preferences', 'cod_confirmation', 'account_erasure_request'
  )),
  policy_version TEXT NOT NULL,
  accepted INTEGER NOT NULL,
  ip_address TEXT,
  user_agent TEXT,
  metadata TEXT,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_consent_user ON consent_audit_log(user_id);
CREATE INDEX IF NOT EXISTS idx_consent_type ON consent_audit_log(consent_type);
CREATE INDEX IF NOT EXISTS idx_consent_created ON consent_audit_log(created_at);