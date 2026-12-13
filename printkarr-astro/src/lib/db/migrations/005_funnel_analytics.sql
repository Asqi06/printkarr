-- Migration 005: First-party Funnel, Attribution & Drop-off Analytics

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
CREATE INDEX IF NOT EXISTS idx_analytics_session ON analytics_events(session_id, created_at);
