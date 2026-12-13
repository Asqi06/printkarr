import type { D1Database, D1PreparedStatement } from '@cloudflare/workers-types';

export type FunnelStageNumber = 1 | 2 | 3 | 4 | 5 | 6 | 7;

export const FUNNEL_STAGES: ReadonlyArray<{
  stage: FunnelStageNumber;
  key: string;
  label: string;
  dropHint: string;
}> = [
  {
    stage: 1,
    key: 'landed',
    label: 'Landed on Site',
    dropHint: 'Visitors left without clicking any CTA or exploring rates/order.',
  },
  {
    stage: 2,
    key: 'engaged',
    label: 'Engaged / Clicked CTA',
    dropHint: 'Clicked links or talked to PrintBot, but never opened the /order page.',
  },
  {
    stage: 3,
    key: 'order_page',
    label: 'Opened Upload Page',
    dropHint: 'Opened /order but left before selecting a PDF/JPG file.',
  },
  {
    stage: 4,
    key: 'file_selected',
    label: 'File Selected',
    dropHint: 'Picked a file on /order but exited before clicking Upload & Continue (check file limits / Terms checkbox).',
  },
  {
    stage: 5,
    key: 'options_page',
    label: 'Configured Options',
    dropHint: 'Uploaded document successfully but left while choosing print options, delivery fee, or address.',
  },
  {
    stage: 6,
    key: 'checkout_started',
    label: 'Initiated Checkout / Pay',
    dropHint: 'Clicked Place Order / Razorpay but closed or failed before confirmation.',
  },
  {
    stage: 7,
    key: 'order_completed',
    label: 'Order Confirmed',
    dropHint: 'Completed checkout!',
  },
];

export function stageLabel(stage: number): string {
  return FUNNEL_STAGES.find((s) => s.stage === stage)?.label || 'Landed on Site';
}

export function cleanPath(rawPath?: string | null): string {
  const s = String(rawPath || '/').trim();
  if (!s) return '/';
  const withoutOrigin = s.replace(/^https?:\/\/[^/]+/i, '');
  const pathOnly = withoutOrigin.split('#')[0].split('?')[0] || '/';
  if (pathOnly.length > 1 && pathOnly.endsWith('/')) return pathOnly.slice(0, -1).slice(0, 140);
  return pathOnly.slice(0, 140);
}

export function stripLangFromPath(path: string): { lang: 'en' | 'gu' | 'hinglish'; base: string } {
  const cleaned = cleanPath(path);
  if (cleaned === '/gu' || cleaned.startsWith('/gu/')) {
    return { lang: 'gu', base: cleaned === '/gu' ? '/' : cleaned.slice(3) };
  }
  if (cleaned === '/hinglish' || cleaned.startsWith('/hinglish/')) {
    return { lang: 'hinglish', base: cleaned === '/hinglish' ? '/' : cleaned.slice(9) };
  }
  return { lang: 'en', base: cleaned };
}

export function inferIntentTopic(landingPage: string): string {
  const { base } = stripLangFromPath(landingPage);
  if (base === '/') return 'Homepage · Vapi & Daman Printing';
  if (base === '/printing-in-vapi') return 'Local SEO · Printing in Vapi & GIDC';
  if (base === '/printing-in-daman') return 'Local SEO · Printing in Daman';
  if (base === '/admit-card-printing') return 'High-Intent · Admit Card Printout';
  if (base === '/printing-prices') return 'Pricing & Bulk Rate Check';
  if (base === '/custom-printing-vapi') return 'Custom Brochures, Bond & Photo Prints';
  if (base === '/spiral-binding-vapi') return 'Spiral, Wiro & Thesis Binding';
  if (base === '/for-shops') return 'Partner Print Shop SaaS';
  if (base === '/order' || base === '/order/options') return 'Direct Online Print Upload';
  if (base === '/how-it-works') return 'How Online Printing Works';
  if (base === '/track') return 'Order Status Tracking';
  if (base === '/contact') return 'Bulk Quote / Contact Enquiry';
  if (base === '/faq') return 'Printing FAQs & Doubts';
  if (base.startsWith('/s/')) return 'Partner Shop Counter QR';
  return `Page · ${base}`;
}

export interface AcquisitionInput {
  referrer?: string | null;
  utmSource?: string | null;
  utmMedium?: string | null;
  utmCampaign?: string | null;
  utmTerm?: string | null;
  landingUrl?: string | null;
  landingPage?: string | null;
}

export interface AcquisitionResult {
  channel: string;
  sourceName: string;
  referrerHost: string | null;
  keyword: string | null;
  intentTopic: string;
}

const AI_DOMAINS: Array<{ match: RegExp; name: string }> = [
  { match: /(^|\.)(chatgpt\.com|chat\.openai\.com|openai\.com)$/i, name: 'ChatGPT' },
  { match: /(^|\.)perplexity\.ai$/i, name: 'Perplexity' },
  { match: /(^|\.)(gemini\.google\.com|bard\.google\.com|aistudio\.google\.com)$/i, name: 'Google Gemini' },
  { match: /(^|\.)claude\.ai$/i, name: 'Claude' },
  { match: /(^|\.)(copilot\.microsoft\.com|edgeservices\.bing\.com)$/i, name: 'Microsoft Copilot' },
  { match: /(^|\.)(grok\.com|x\.ai)$/i, name: 'Grok' },
  { match: /(^|\.)(you\.com|phind\.com|kagi\.com|meta\.ai|poe\.com)$/i, name: 'AI Assistant' },
];

const QUERY_PARAM_KEYS = ['utm_term', 'kw', 'keyword', 'q', 'query', 'search', 'p', 'text', 'wd'];

export function extractKeywordFromUrl(rawUrl?: string | null): string | null {
  if (!rawUrl) return null;
  try {
    const u = rawUrl.startsWith('http') ? new URL(rawUrl) : new URL(rawUrl, 'https://printkarr.in');
    for (const key of QUERY_PARAM_KEYS) {
      const val = u.searchParams.get(key)?.trim();
      if (val && val.length >= 2 && val.length <= 140) {
        return val.replace(/\s+/g, ' ');
      }
    }
  } catch {
    return null;
  }
  return null;
}

export function classifyAcquisition(input: AcquisitionInput): AcquisitionResult {
  let landingParams: URLSearchParams | null = null;
  if (input.landingUrl) {
    try {
      const lu = input.landingUrl.startsWith('http')
        ? new URL(input.landingUrl)
        : new URL(input.landingUrl, 'https://printkarr.in');
      landingParams = lu.searchParams;
    } catch {}
  }
  const utmSource = String(input.utmSource || landingParams?.get('utm_source') || '').trim().toLowerCase();
  const utmMedium = String(input.utmMedium || landingParams?.get('utm_medium') || '').trim().toLowerCase();
  const utmTerm = String(input.utmTerm || landingParams?.get('utm_term') || '').trim();
  const landingPath = cleanPath(input.landingPage || input.landingUrl || '/');
  const intentTopic = inferIntentTopic(landingPath);

  let refHost: string | null = null;
  let refPath = '';
  let refSearch = '';
  if (input.referrer) {
    try {
      const refUrl = new URL(input.referrer);
      const h = refUrl.hostname.toLowerCase().replace(/^www\./, '');
      if (h && h !== 'printkarr.in') {
        refHost = h;
        refPath = refUrl.pathname.toLowerCase();
        refSearch = refUrl.search;
      }
    } catch {
      // Ignore malformed referrer strings
    }
  }

  // Extract genuine search keyword when passed via UTM or search referrer params
  let keyword: string | null = utmTerm || extractKeywordFromUrl(input.landingUrl) || extractKeywordFromUrl(input.referrer);
  if (keyword && keyword.length > 140) keyword = keyword.slice(0, 140);

  // Partner Shop QR direct route
  if (landingPath.startsWith('/s/')) {
    return {
      channel: 'Partner QR',
      sourceName: `Shop QR (${landingPath.slice(3, 28) || 'scan'})`,
      referrerHost: refHost,
      keyword,
      intentTopic,
    };
  }

  // Google AI Overviews / explicit AI UTM
  const aiUtmMatch = utmSource.match(/chatgpt|openai|perplexity|gemini|claude|copilot|grok|ai[-_]?search/);
  if (aiUtmMatch || utmMedium === 'ai' || utmMedium === 'llm') {
    const labelMap: Record<string, string> = {
      chatgpt: 'ChatGPT',
      openai: 'ChatGPT',
      perplexity: 'Perplexity',
      gemini: 'Google Gemini',
      claude: 'Claude',
      copilot: 'Microsoft Copilot',
      grok: 'Grok',
    };
    return {
      channel: 'AI Search',
      sourceName: labelMap[aiUtmMatch?.[0] || ''] || (utmSource ? `AI · ${utmSource}` : 'AI Assistant'),
      referrerHost: refHost,
      keyword,
      intentTopic,
    };
  }

  // AI Referrer Domain Match
  if (refHost) {
    for (const ai of AI_DOMAINS) {
      if (ai.match.test(refHost)) {
        return {
          channel: 'AI Search',
          sourceName: ai.name,
          referrerHost: refHost,
          keyword,
          intentTopic,
        };
      }
    }
  }

  // Google Maps / Google Business Profile
  if (
    ['gbp', 'gmb', 'google_maps', 'maps', 'google-business'].includes(utmSource) ||
    utmMedium === 'maps' ||
    (refHost && (/^(maps\.google\.|g\.page$)/i.test(refHost) || (/^google\./i.test(refHost) && refPath.startsWith('/maps'))))
  ) {
    return {
      channel: 'Google Maps / GBP',
      sourceName: 'Google Business Profile',
      referrerHost: refHost,
      keyword,
      intentTopic,
    };
  }

  // Google Ads vs Organic Google Search
  const isGoogle = utmSource === 'google' || (refHost !== null && /(^|\.)google\.[a-z.]+$/i.test(refHost));
  let isPaid = Boolean(
    input.landingUrl && /[?&](gclid|gbraid|wbraid|fbclid)=/i.test(input.landingUrl)
  ) || ['cpc', 'ppc', 'paid', 'ads'].includes(utmMedium);

  // Google AI Mode referrer param udm=50 heuristic
  const isGoogleAiMode = Boolean(refHost && /^google\./i.test(refHost) && /[?&]udm=50(&|$)/i.test(refSearch));
  if (isGoogleAiMode) {
    return {
      channel: 'AI Search',
      sourceName: 'Google AI Mode',
      referrerHost: refHost,
      keyword,
      intentTopic,
    };
  }

  if (isGoogle) {
    if (isPaid) {
      return {
        channel: 'Google Ads',
        sourceName: 'Google Ads',
        referrerHost: refHost,
        keyword,
        intentTopic,
      };
    }
    return {
      channel: 'Google Search',
      sourceName: 'Google Organic',
      referrerHost: refHost,
      keyword,
      intentTopic,
    };
  }

  // Other Search Engines
  if (refHost && /(bing\.com|duckduckgo\.com|search\.yahoo\.com|ecosia\.org|yandex\.)/i.test(refHost)) {
    return {
      channel: 'Other Search',
      sourceName: refHost,
      referrerHost: refHost,
      keyword,
      intentTopic,
    };
  }

  // WhatsApp & Social
  if (
    utmSource === 'whatsapp' ||
    utmMedium === 'whatsapp' ||
    (refHost && /(wa\.me|whatsapp\.com)/i.test(refHost))
  ) {
    return {
      channel: 'WhatsApp',
      sourceName: 'WhatsApp',
      referrerHost: refHost,
      keyword,
      intentTopic,
    };
  }
  if (utmSource === 'instagram' || (refHost && /instagram\.com$/i.test(refHost))) {
    return {
      channel: 'Social',
      sourceName: 'Instagram',
      referrerHost: refHost,
      keyword,
      intentTopic,
    };
  }
  if (utmSource === 'facebook' || (refHost && /(facebook\.com|fb\.com)$/i.test(refHost))) {
    return {
      channel: 'Social',
      sourceName: 'Facebook',
      referrerHost: refHost,
      keyword,
      intentTopic,
    };
  }
  if (refHost && /(youtube\.com|youtu\.be|linkedin\.com|t\.co|x\.com|twitter\.com|reddit\.com)/i.test(refHost)) {
    return {
      channel: 'Social',
      sourceName: refHost,
      referrerHost: refHost,
      keyword,
      intentTopic,
    };
  }

  if (utmSource) {
    return {
      channel: isPaid ? 'Paid Campaign' : 'Campaign',
      sourceName: utmSource,
      referrerHost: refHost,
      keyword,
      intentTopic,
    };
  }

  if (refHost) {
    return {
      channel: 'Referral',
      sourceName: refHost,
      referrerHost: refHost,
      keyword,
      intentTopic,
    };
  }

  return {
    channel: 'Direct',
    sourceName: 'Direct / Typed URL',
    referrerHost: null,
    keyword,
    intentTopic,
  };
}

let schemaEnsured = false;

export async function ensureAnalyticsSchema(db: D1Database): Promise<void> {
  if (schemaEnsured) return;
  await db.batch([
    db.prepare(
      `CREATE TABLE IF NOT EXISTS analytics_events (
        id TEXT PRIMARY KEY,
        event_type TEXT NOT NULL,
        user_id TEXT,
        session_id TEXT,
        page TEXT,
        data TEXT,
        created_at TEXT NOT NULL
      )`
    ),
    db.prepare(
      `CREATE TABLE IF NOT EXISTS funnel_sessions (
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
        stage_label TEXT NOT NULL DEFAULT 'Landed on Site',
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
      )`
    ),
    db.prepare('CREATE INDEX IF NOT EXISTS idx_funnel_created ON funnel_sessions(created_at)'),
    db.prepare('CREATE INDEX IF NOT EXISTS idx_funnel_channel ON funnel_sessions(channel, created_at)'),
    db.prepare('CREATE INDEX IF NOT EXISTS idx_funnel_stage ON funnel_sessions(max_stage, created_at)'),
    db.prepare('CREATE INDEX IF NOT EXISTS idx_analytics_session ON analytics_events(session_id, created_at)'),
  ]);
  schemaEnsured = true;
}

export function resetAnalyticsSchemaCacheForTest(): void {
  schemaEnsured = false;
}

export function stageFromEvent(type: string, page: string, explicitStage?: number): number {
  if (typeof explicitStage === 'number' && explicitStage >= 1 && explicitStage <= 7) {
    return Math.round(explicitStage);
  }
  const { base } = stripLangFromPath(page);
  if (type === 'order_completed' || base === '/order/success') return 7;
  if (type === 'checkout_started' || type === 'payment_initiated' || type === 'payment_abandoned' || base === '/order/failure') return 6;
  if (type === 'options_view' || base === '/order/options') return 5;
  if (type === 'file_selected') return 4;
  if (base === '/order' || type === 'order_page_view') return 3;
  if (
    type === 'click' ||
    type === 'cta_click' ||
    type === 'chat_open' ||
    type === 'chat_message' ||
    type === 'whatsapp_click' ||
    type === 'lead_submit' ||
    type === 'scroll_engaged'
  ) {
    return 2;
  }
  return 1;
}

export interface IncomingTelemetryEvent {
  type: string;
  page?: string;
  label?: string;
  href?: string;
  section?: string;
  stage?: number;
  orderId?: string;
  revenue?: number;
  ts?: number;
  meta?: Record<string, unknown>;
}

export interface IncomingTelemetryBatch {
  sessionId: string;
  deviceType?: string;
  lang?: string;
  durationSec?: number;
  firstTouch?: {
    landingPage?: string;
    landingUrl?: string;
    referrer?: string;
    utmSource?: string;
    utmMedium?: string;
    utmCampaign?: string;
    utmTerm?: string;
  };
  events: IncomingTelemetryEvent[];
}

const ALLOWED_EVENT_TYPES = new Set([
  'page_view',
  'click',
  'cta_click',
  'scroll_engaged',
  'order_page_view',
  'file_selected',
  'options_view',
  'checkout_started',
  'payment_initiated',
  'payment_abandoned',
  'order_completed',
  'chat_open',
  'chat_proactive_shown',
  'chat_message',
  'whatsapp_click',
  'lead_submit',
]);

export function sanitizeClickLabel(raw?: string | null): string {
  return String(raw || '')
    .replace(/\s+/g, ' ')
    .replace(/[<>`]/g, '')
    .trim()
    .slice(0, 80);
}

export async function ingestTelemetryBatch(
  db: D1Database,
  batch: IncomingTelemetryBatch,
  userId?: string | null
): Promise<{ accepted: number }> {
  await ensureAnalyticsSchema(db);

  const sessionId = String(batch.sessionId || '')
    .replace(/[^a-zA-Z0-9_-]/g, '')
    .slice(0, 64);
  if (!sessionId || sessionId.length < 8) {
    return { accepted: 0 };
  }

  const events = Array.isArray(batch.events) ? batch.events.slice(0, 40) : [];
  if (events.length === 0) return { accepted: 0 };

  const now = new Date().toISOString();
  const existing = await db
    .prepare('SELECT * FROM funnel_sessions WHERE session_id = ?')
    .bind(sessionId)
    .first<Record<string, any>>();

  const firstEventPage = cleanPath(events[0]?.page || '/');
  const landingPage = existing?.landing_page || cleanPath(batch.firstTouch?.landingPage || firstEventPage);
  const acquisition = classifyAcquisition({
    referrer: batch.firstTouch?.referrer,
    utmSource: batch.firstTouch?.utmSource,
    utmMedium: batch.firstTouch?.utmMedium,
    utmCampaign: batch.firstTouch?.utmCampaign,
    utmTerm: batch.firstTouch?.utmTerm,
    landingUrl: batch.firstTouch?.landingUrl,
    landingPage,
  });

  let pagesVisited: string[] = [];
  if (existing?.pages_visited) {
    try {
      const parsed = JSON.parse(String(existing.pages_visited));
      if (Array.isArray(parsed)) pagesVisited = parsed.map(String).slice(0, 15);
    } catch {}
  }

  let maxStage = Number(existing?.max_stage || 1);
  let lastPage = String(existing?.last_page || landingPage);
  let lastEvent = String(existing?.last_event || 'page_view');
  let lastClickLabel: string | null = existing?.last_click_label ? String(existing.last_click_label) : null;
  let lastClickPage: string | null = existing?.last_click_page ? String(existing.last_click_page) : null;
  let chatUsed = Number(existing?.chat_used || 0);
  let whatsappClicked = Number(existing?.whatsapp_clicked || 0);
  let leadSubmitted = Number(existing?.lead_submitted || 0);
  let orderId: string | null = existing?.order_id ? String(existing.order_id) : null;
  let revenue = Number(existing?.revenue || 0);
  let pageViews = Number(existing?.page_views || 0);
  let clickCount = Number(existing?.click_count || 0);

  const eventStmts: D1PreparedStatement[] = [];

  for (const ev of events) {
    const type = String(ev?.type || '').trim();
    if (!ALLOWED_EVENT_TYPES.has(type)) continue;

    const evPage = cleanPath(ev.page || lastPage);
    lastPage = evPage;
    lastEvent = type;

    if (!pagesVisited.includes(evPage) && pagesVisited.length < 15) {
      pagesVisited.push(evPage);
    }

    if (type === 'page_view' || type === 'order_page_view' || type === 'options_view') {
      pageViews += 1;
    }
    if (type === 'click' || type === 'cta_click' || type === 'whatsapp_click') {
      clickCount += 1;
      const cleanLabel = sanitizeClickLabel(ev.label);
      if (cleanLabel) {
        lastClickLabel = cleanLabel;
        lastClickPage = evPage;
      }
    }
    if (type === 'chat_open' || type === 'chat_message') chatUsed = 1;
    if (type === 'whatsapp_click') whatsappClicked = 1;
    if (type === 'lead_submit') leadSubmitted = 1;
    if (ev.orderId && typeof ev.orderId === 'string') {
      orderId = ev.orderId.trim().slice(0, 40);
    }
    if (typeof ev.revenue === 'number' && Number.isFinite(ev.revenue) && ev.revenue > revenue && ev.revenue <= 500000) {
      revenue = Math.round(ev.revenue * 100) / 100;
    }

    const evStage = stageFromEvent(type, evPage, ev.stage);
    if (evStage > maxStage) maxStage = evStage;

    // Persist rich event details for click/conversion/chat inspection (skip passive proactive banner impression if noisy)
    if (type !== 'chat_proactive_shown') {
      const payloadData: Record<string, unknown> = {};
      if (ev.label) payloadData.label = sanitizeClickLabel(ev.label);
      if (ev.href) payloadData.href = String(ev.href).slice(0, 180);
      if (ev.section) payloadData.section = sanitizeClickLabel(ev.section).slice(0, 48);
      if (ev.orderId) payloadData.orderId = String(ev.orderId).slice(0, 40);
      if (typeof ev.revenue === 'number') payloadData.revenue = ev.revenue;
      if (evStage > 1) payloadData.stage = evStage;
      payloadData.channel = existing?.channel || acquisition.channel;
      payloadData.source = existing?.source_name || acquisition.sourceName;

      eventStmts.push(
        db
          .prepare(
            `INSERT INTO analytics_events (id, event_type, user_id, session_id, page, data, created_at)
             VALUES (?, ?, ?, ?, ?, ?, ?)`
          )
          .bind(
            `EV-${crypto.randomUUID().slice(0, 14)}`,
            type,
            userId || null,
            sessionId,
            evPage,
            JSON.stringify(payloadData),
            now
          )
      );
    }
  }

  if (eventStmts.length === 0 && !existing) {
    return { accepted: 0 };
  }

  const deviceType = batch.deviceType === 'mobile' || batch.deviceType === 'tablet' ? batch.deviceType : 'desktop';
  const lang = batch.lang === 'gu' || batch.lang === 'hinglish' ? batch.lang : 'en';
  const incomingDur = typeof batch.durationSec === 'number' && Number.isFinite(batch.durationSec)
    ? Math.max(0, Math.min(86400, Math.round(batch.durationSec)))
    : 0;
  const durationSec = Math.max(Number(existing?.duration_sec || 0), incomingDur);
  const resolvedStageLabel = stageLabel(maxStage);

  const upsertStmt = db
    .prepare(
      `INSERT INTO funnel_sessions (
        session_id, channel, source_name, referrer_host, referrer_url,
        utm_source, utm_medium, utm_campaign, utm_term, keyword,
        intent_topic, landing_page, last_page, pages_visited,
        max_stage, stage_label, last_event, last_click_label, last_click_page,
        device_type, lang, chat_used, whatsapp_clicked, lead_submitted,
        order_id, revenue, page_views, click_count, duration_sec, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(session_id) DO UPDATE SET
        last_page = excluded.last_page,
        pages_visited = excluded.pages_visited,
        max_stage = excluded.max_stage,
        stage_label = excluded.stage_label,
        last_event = excluded.last_event,
        last_click_label = COALESCE(excluded.last_click_label, funnel_sessions.last_click_label),
        last_click_page = COALESCE(excluded.last_click_page, funnel_sessions.last_click_page),
        chat_used = MAX(funnel_sessions.chat_used, excluded.chat_used),
        whatsapp_clicked = MAX(funnel_sessions.whatsapp_clicked, excluded.whatsapp_clicked),
        lead_submitted = MAX(funnel_sessions.lead_submitted, excluded.lead_submitted),
        order_id = COALESCE(excluded.order_id, funnel_sessions.order_id),
        revenue = MAX(funnel_sessions.revenue, excluded.revenue),
        page_views = excluded.page_views,
        click_count = excluded.click_count,
        duration_sec = MAX(funnel_sessions.duration_sec, excluded.duration_sec),
        updated_at = excluded.updated_at`
    )
    .bind(
      sessionId,
      existing?.channel || acquisition.channel,
      existing?.source_name || acquisition.sourceName,
      existing?.referrer_host ?? acquisition.referrerHost,
      existing?.referrer_url ?? (batch.firstTouch?.referrer ? String(batch.firstTouch.referrer).slice(0, 260) : null),
      existing?.utm_source ?? (batch.firstTouch?.utmSource ? String(batch.firstTouch.utmSource).slice(0, 60) : null),
      existing?.utm_medium ?? (batch.firstTouch?.utmMedium ? String(batch.firstTouch.utmMedium).slice(0, 60) : null),
      existing?.utm_campaign ?? (batch.firstTouch?.utmCampaign ? String(batch.firstTouch.utmCampaign).slice(0, 80) : null),
      existing?.utm_term ?? (batch.firstTouch?.utmTerm ? String(batch.firstTouch.utmTerm).slice(0, 100) : null),
      existing?.keyword ?? acquisition.keyword,
      existing?.intent_topic || acquisition.intentTopic,
      landingPage,
      lastPage,
      JSON.stringify(pagesVisited),
      maxStage,
      resolvedStageLabel,
      lastEvent,
      lastClickLabel,
      lastClickPage,
      existing?.device_type || deviceType,
      existing?.lang || lang,
      chatUsed,
      whatsappClicked,
      leadSubmitted,
      orderId,
      revenue,
      Math.max(1, pageViews),
      clickCount,
      durationSec,
      existing?.created_at || now,
      now
    );

  await db.batch([upsertStmt, ...eventStmts]);
  return { accepted: eventStmts.length };
}

export interface FunnelReport {
  rangeDays: number;
  sinceIso: string;
  totals: {
    sessions: number;
    clicks: number;
    pageViews: number;
    uploadStarts: number;
    fileSelected: number;
    optionsReached: number;
    checkoutStarted: number;
    ordersCompleted: number;
    whatsappClicks: number;
    chatUsers: number;
    chatConverted: number;
    nonChatConverted: number;
    revenue: number;
    conversionRate: number;
    avgDurationSec: number;
  };
  stages: Array<{
    stage: number;
    label: string;
    dropHint: string;
    reachedCount: number;
    droppedHereCount: number;
    pctOfTotal: number;
    stepDropPct: number;
  }>;
  sources: Array<{
    channel: string;
    sourceName: string;
    sessions: number;
    orderStarts: number;
    orders: number;
    conversionRate: number;
    revenue: number;
  }>;
  keywords: Array<{
    keyword: string;
    channel: string;
    sessions: number;
    orders: number;
    conversionRate: number;
  }>;
  intents: Array<{
    landingPage: string;
    intentTopic: string;
    sessions: number;
    orderStarts: number;
    orders: number;
    dropRate: number;
  }>;
  topClicks: Array<{
    label: string;
    page: string;
    clicks: number;
  }>;
  devices: Array<{
    deviceType: string;
    sessions: number;
    orders: number;
    conversionRate: number;
  }>;
  recentJourneys: Array<{
    sessionId: string;
    channel: string;
    sourceName: string;
    keyword: string | null;
    intentTopic: string;
    landingPage: string;
    lastPage: string;
    pagesVisited: string[];
    maxStage: number;
    stageLabel: string;
    lastClickLabel: string | null;
    deviceType: string;
    chatUsed: boolean;
    whatsappClicked: boolean;
    orderId: string | null;
    revenue: number;
    clickCount: number;
    durationSec: number;
    updatedAt: string;
  }>;
  insights: string[];
}

export async function getFunnelReport(db: D1Database, rangeDays = 30): Promise<FunnelReport> {
  await ensureAnalyticsSchema(db);
  const safeDays = [1, 7, 30, 90, 365].includes(rangeDays) ? rangeDays : 30;
  const sinceIso = new Date(Date.now() - safeDays * 86_400_000).toISOString();

  const [sessionsRes, clicksRes] = await Promise.all([
    db
      .prepare(
        `SELECT * FROM funnel_sessions
         WHERE created_at >= ?
         ORDER BY updated_at DESC
         LIMIT 1500`
      )
      .bind(sinceIso)
      .all(),
    db
      .prepare(
        `SELECT page, json_extract(data, '$.label') AS label, COUNT(*) AS cnt
         FROM analytics_events
         WHERE created_at >= ?
           AND event_type IN ('click', 'cta_click', 'whatsapp_click')
           AND json_extract(data, '$.label') IS NOT NULL
         GROUP BY page, label
         ORDER BY cnt DESC
         LIMIT 20`
      )
      .bind(sinceIso)
      .all(),
  ]);

  const rows = (sessionsRes.results || []) as Array<Record<string, any>>;
  const totalSessions = rows.length;
  const totalClicks = rows.reduce((s, r) => s + Number(r.click_count || 0), 0);
  const totalPageViews = rows.reduce((s, r) => s + Number(r.page_views || 0), 0);
  const uploadStarts = rows.filter((r) => Number(r.max_stage || 1) >= 3).length;
  const fileSelected = rows.filter((r) => Number(r.max_stage || 1) >= 4).length;
  const optionsReached = rows.filter((r) => Number(r.max_stage || 1) >= 5).length;
  const checkoutStarted = rows.filter((r) => Number(r.max_stage || 1) >= 6).length;
  const ordersCompleted = rows.filter((r) => Number(r.max_stage || 1) >= 7).length;
  const whatsappClicks = rows.filter((r) => Number(r.whatsapp_clicked || 0) === 1).length;
  const chatUsersRows = rows.filter((r) => Number(r.chat_used || 0) === 1);
  const nonChatRows = rows.filter((r) => Number(r.chat_used || 0) === 0);
  const chatConverted = chatUsersRows.filter((r) => Number(r.max_stage || 1) >= 7).length;
  const nonChatConverted = nonChatRows.filter((r) => Number(r.max_stage || 1) >= 7).length;
  const revenue = Math.round(rows.reduce((s, r) => s + Number(r.revenue || 0), 0) * 100) / 100;
  const avgDurationSec = totalSessions > 0
    ? Math.round(rows.reduce((s, r) => s + Number(r.duration_sec || 0), 0) / totalSessions)
    : 0;
  const conversionRate = totalSessions > 0 ? Math.round((ordersCompleted / totalSessions) * 1000) / 10 : 0;

  const stages = FUNNEL_STAGES.map((st, idx) => {
    const reached = rows.filter((r) => Number(r.max_stage || 1) >= st.stage).length;
    const droppedHere = rows.filter((r) => Number(r.max_stage || 1) === st.stage && st.stage < 7).length;
    const prevReached = idx === 0 ? totalSessions : rows.filter((r) => Number(r.max_stage || 1) >= FUNNEL_STAGES[idx - 1].stage).length;
    const stepDropPct = prevReached > 0 && idx > 0 ? Math.round(((prevReached - reached) / prevReached) * 1000) / 10 : 0;
    return {
      stage: st.stage,
      label: st.label,
      dropHint: st.dropHint,
      reachedCount: reached,
      droppedHereCount: droppedHere,
      pctOfTotal: totalSessions > 0 ? Math.round((reached / totalSessions) * 1000) / 10 : 0,
      stepDropPct,
    };
  });

  // Group sources (channel + source_name)
  const sourceMap = new Map<string, { channel: string; sourceName: string; sessions: number; orderStarts: number; orders: number; revenue: number }>();
  const keywordMap = new Map<string, { keyword: string; channel: string; sessions: number; orders: number }>();
  const intentMap = new Map<string, { landingPage: string; intentTopic: string; sessions: number; orderStarts: number; orders: number }>();
  const deviceMap = new Map<string, { deviceType: string; sessions: number; orders: number }>();

  for (const r of rows) {
    const stage = Number(r.max_stage || 1);
    const channel = String(r.channel || 'Direct');
    const sourceName = String(r.source_name || 'Direct');
    const sKey = `${channel}::${sourceName}`;
    const sObj = sourceMap.get(sKey) || { channel, sourceName, sessions: 0, orderStarts: 0, orders: 0, revenue: 0 };
    sObj.sessions += 1;
    if (stage >= 3) sObj.orderStarts += 1;
    if (stage >= 7) {
      sObj.orders += 1;
      sObj.revenue += Number(r.revenue || 0);
    }
    sourceMap.set(sKey, sObj);

    const kw = String(r.keyword || '').trim();
    if (kw) {
      const kKey = `${kw.toLowerCase()}::${channel}`;
      const kObj = keywordMap.get(kKey) || { keyword: kw, channel, sessions: 0, orders: 0 };
      kObj.sessions += 1;
      if (stage >= 7) kObj.orders += 1;
      keywordMap.set(kKey, kObj);
    }

    const lp = String(r.landing_page || '/');
    const it = String(r.intent_topic || inferIntentTopic(lp));
    const iObj = intentMap.get(lp) || { landingPage: lp, intentTopic: it, sessions: 0, orderStarts: 0, orders: 0 };
    iObj.sessions += 1;
    if (stage >= 3) iObj.orderStarts += 1;
    if (stage >= 7) iObj.orders += 1;
    intentMap.set(lp, iObj);

    const dt = String(r.device_type || 'desktop');
    const dObj = deviceMap.get(dt) || { deviceType: dt, sessions: 0, orders: 0 };
    dObj.sessions += 1;
    if (stage >= 7) dObj.orders += 1;
    deviceMap.set(dt, dObj);
  }

  const sources = Array.from(sourceMap.values())
    .map((s) => ({
      ...s,
      revenue: Math.round(s.revenue * 100) / 100,
      conversionRate: s.sessions > 0 ? Math.round((s.orders / s.sessions) * 1000) / 10 : 0,
    }))
    .sort((a, b) => b.sessions - a.sessions);

  const keywords = Array.from(keywordMap.values())
    .map((k) => ({
      ...k,
      conversionRate: k.sessions > 0 ? Math.round((k.orders / k.sessions) * 1000) / 10 : 0,
    }))
    .sort((a, b) => b.sessions - a.sessions)
    .slice(0, 25);

  const intents = Array.from(intentMap.values())
    .map((i) => ({
      ...i,
      dropRate: i.sessions > 0 ? Math.round(((i.sessions - i.orders) / i.sessions) * 1000) / 10 : 0,
    }))
    .sort((a, b) => b.sessions - a.sessions)
    .slice(0, 20);

  const devices = Array.from(deviceMap.values())
    .map((d) => ({
      ...d,
      conversionRate: d.sessions > 0 ? Math.round((d.orders / d.sessions) * 1000) / 10 : 0,
    }))
    .sort((a, b) => b.sessions - a.sessions);

  const topClicks = ((clicksRes.results || []) as Array<Record<string, any>>).map((c) => ({
    label: String(c.label || ''),
    page: String(c.page || '/'),
    clicks: Number(c.cnt || 0),
  }));

  const recentJourneys = rows.slice(0, 60).map((r) => {
    let pages: string[] = [];
    try {
      const parsed = JSON.parse(String(r.pages_visited || '[]'));
      if (Array.isArray(parsed)) pages = parsed.map(String);
    } catch {}
    return {
      sessionId: String(r.session_id),
      channel: String(r.channel || 'Direct'),
      sourceName: String(r.source_name || 'Direct'),
      keyword: r.keyword ? String(r.keyword) : null,
      intentTopic: String(r.intent_topic || ''),
      landingPage: String(r.landing_page || '/'),
      lastPage: String(r.last_page || '/'),
      pagesVisited: pages,
      maxStage: Number(r.max_stage || 1),
      stageLabel: String(r.stage_label || stageLabel(Number(r.max_stage || 1))),
      lastClickLabel: r.last_click_label ? String(r.last_click_label) : null,
      deviceType: String(r.device_type || 'desktop'),
      chatUsed: Number(r.chat_used || 0) === 1,
      whatsappClicked: Number(r.whatsapp_clicked || 0) === 1,
      orderId: r.order_id ? String(r.order_id) : null,
      revenue: Number(r.revenue || 0),
      clickCount: Number(r.click_count || 0),
      durationSec: Number(r.duration_sec || 0),
      updatedAt: String(r.updated_at || r.created_at || ''),
    };
  });

  // Actionable Insights Engine
  const insights: string[] = [];
  if (totalSessions === 0) {
    insights.push(
      'Tracker live hai! Customer visits aane par yahan automatically source (AI/Google/Maps), clicked buttons, aur drop-off points dikhne lagenge.'
    );
  } else {
    const biggestDrop = stages
      .filter((s) => s.stage < 7 && s.droppedHereCount > 0)
      .sort((a, b) => b.droppedHereCount - a.droppedHereCount)[0];
    if (biggestDrop) {
      insights.push(
        `Biggest drop-off stage: "${biggestDrop.label}" (${biggestDrop.droppedHereCount} visitors choddke gaye). Tip: ${biggestDrop.dropHint}`
      );
    }

    const aiSessions = sources.filter((s) => s.channel === 'AI Search').reduce((sum, s) => sum + s.sessions, 0);
    const googleSessions = sources.filter((s) => s.channel === 'Google Search').reduce((sum, s) => sum + s.sessions, 0);
    if (aiSessions > 0 || googleSessions > 0) {
      insights.push(
        `Discovery mix: ${googleSessions} visits Google Search se aur ${aiSessions} visits AI Assistants (ChatGPT/Perplexity/Gemini) se aaye.`
      );
    }

    if (chatUsersRows.length > 0 && nonChatRows.length > 0) {
      const chatRate = Math.round((chatConverted / chatUsersRows.length) * 1000) / 10;
      const nonChatRate = Math.round((nonChatConverted / nonChatRows.length) * 1000) / 10;
      insights.push(
        `PrintBot AI Assistant impact: AI se baat karne walon ka conversion rate ${chatRate}% hai vs bina chat ke ${nonChatRate}%.`
      );
    }

    if (fileSelected > 0 && optionsReached < fileSelected * 0.7) {
      insights.push(
        `${fileSelected - optionsReached} users ne /order pe file select ki par "Continue" dabaya nahi — PDF/Terms consent step simplify karne se immediate orders badhenge.`
      );
    }
  }

  return {
    rangeDays: safeDays,
    sinceIso,
    totals: {
      sessions: totalSessions,
      clicks: totalClicks,
      pageViews: totalPageViews,
      uploadStarts,
      fileSelected,
      optionsReached,
      checkoutStarted,
      ordersCompleted,
      whatsappClicks,
      chatUsers: chatUsersRows.length,
      chatConverted,
      nonChatConverted,
      revenue,
      conversionRate,
      avgDurationSec,
    },
    stages,
    sources,
    keywords,
    intents,
    topClicks,
    devices,
    recentJourneys,
    insights,
  };
}
