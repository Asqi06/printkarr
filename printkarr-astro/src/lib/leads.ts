import type { D1Database } from '@cloudflare/workers-types';
import { sendResendEmail, type EmailEnv } from './email';
import { isSpamOrHtmlProbe, validateIndianPhone } from './compliance';

export type LeadInterest = 'student' | 'home_pooja' | 'business_bulk' | 'stickers_brochures' | 'general';

export interface GrowthLead {
  id: string;
  name: string;
  whatsapp: string;
  email: string;
  interest: LeadInterest;
  source: string;
  coupon_code: string;
  marketing_opt_in: number;
  emails_sent: number;
  last_emailed_at: string | null;
  status: string;
  created_at: string;
  updated_at: string;
}

export type NurtureTemplateKey = 'welcome' | 'why_printkarr' | 'ready_prints' | 'custom_bulk';

let growthLeadsSchemaReady = false;

export function resetGrowthLeadsSchemaCacheForTest(): void {
  growthLeadsSchemaReady = false;
}

export async function ensureGrowthLeadsSchema(db: D1Database): Promise<void> {
  if (growthLeadsSchemaReady) return;
  await db.batch([
    db.prepare(
      `CREATE TABLE IF NOT EXISTS growth_leads (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        whatsapp TEXT NOT NULL,
        email TEXT NOT NULL,
        interest TEXT NOT NULL DEFAULT 'general',
        source TEXT NOT NULL DEFAULT 'homepage_rate_pass',
        coupon_code TEXT NOT NULL DEFAULT 'FIRST10',
        marketing_opt_in INTEGER NOT NULL DEFAULT 1,
        emails_sent INTEGER NOT NULL DEFAULT 0,
        last_emailed_at TEXT,
        status TEXT NOT NULL DEFAULT 'new',
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      )`
    ),
    db.prepare('CREATE INDEX IF NOT EXISTS idx_growth_leads_email ON growth_leads(LOWER(email))'),
    db.prepare('CREATE INDEX IF NOT EXISTS idx_growth_leads_whatsapp ON growth_leads(whatsapp)'),
    db.prepare('CREATE INDEX IF NOT EXISTS idx_growth_leads_created ON growth_leads(created_at DESC)'),
  ]);
  growthLeadsSchemaReady = true;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function interestLabel(interest: LeadInterest): string {
  if (interest === 'student') return 'College Assignments, Admit Cards & Spiral Binding';
  if (interest === 'home_pooja') return 'Large-Print Pooja Books & Kids 100 GSM Worksheets';
  if (interest === 'business_bulk') return 'Office Bulk Prints, GST Invoices & Vapi GIDC Delivery';
  if (interest === 'stickers_brochures') return 'Custom A4 Sticker Sheets, Brochures & 250 GSM Cards';
  return 'Fast Local Printing in Vapi & Daman';
}

export function buildNurtureEmail(
  template: NurtureTemplateKey,
  lead: { name: string; interest: LeadInterest; coupon_code?: string },
  siteUrl = 'https://printkarr.in'
): { subject: string; text: string; html: string } {
  const cleanSite = siteUrl.replace(/\/+$/, '');
  const firstName = (lead.name || 'Friend').trim().split(/\s+/)[0] || 'Friend';
  const coupon = lead.coupon_code || 'FIRST10';
  const focus = interestLabel(lead.interest);

  const templates: Record<
    NurtureTemplateKey,
    { subject: string; headline: string; intro: string; bullets: string[]; ctaText: string; ctaHref: string }
  > = {
    welcome: {
      subject: `Your PrintKarr Rate Card + Code ${coupon} (10% OFF)`,
      headline: `Namaste ${firstName}, your PrintKarr Pass is active`,
      intro: `Thanks for requesting our Vapi & Daman print rate card for ${focus}. Use code ${coupon} at checkout for 10% OFF (and get FREE doorstep delivery above ₹149, or ₹0 Chala Hub self-pickup).`,
      bullets: [
        'A4 B&W starts at ₹3/side and drops automatically to ₹2.50 (50+ sides) and ₹1.50 (500+ sides)',
        'Mixed PDF? Pick exact colour pages — pay B&W rate for the rest',
        'Spiral binding (₹30), Wiro (₹45), 100 GSM bond, Glossy photos & A4 Sticker sheets (₹69)',
        'Every uploaded PDF is automatically deleted from cloud storage right after printing',
      ],
      ctaText: 'Upload PDF or Browse Ready Prints',
      ctaHref: `${cleanSite}/order`,
    },
    why_printkarr: {
      subject: `${firstName}, stop paying flat ₹10/page — print straight from our Chala desk`,
      headline: 'Why locals switch from generic quick-delivery print apps',
      intro: `Hi ${firstName}, generic delivery apps charge flat rates, skip spiral binding, and cannot split colour pages in your PDF. PrintKarr prints directly at our Chala, Vapi desk and delivers in 18–45 mins.`,
      bullets: [
        'Real human quality check before dispatch — free reprint if anything smudges',
        'Mixed colour + B&W PDF support so you never overpay for black-and-white pages',
        'Direct WhatsApp & Call access to the actual printer operator (+91 90167 03180)',
        `Apply code ${coupon} on your next order or download our Android App for extra 10% OFF (APP10)`,
      ],
      ctaText: 'Check Live Rates & Order',
      ctaHref: `${cleanSite}/printing-prices`,
    },
    ready_prints: {
      subject: `Ready Prints delivered in 30 mins — Pooja Books, Kids Sheets & Exam Kits`,
      headline: 'No PDF? Pick from our freshly printed local shelf',
      intro: `Hi ${firstName}, besides custom PDFs, PrintKarr prints crisp 100 GSM Large-Print Aarti Sangrah (₹79), Hanuman Chalisa (₹29), Kids 100 GSM Colouring Packs (₹99), and Student Exam Kits (₹129) on demand.`,
      bullets: [
        '100 GSM thick paper — sketch pens and markers never bleed through',
        'Available in Hindi, Gujarati, and English editions',
        'Bulk family packs: 11+, 21+, and 51+ copy discounts automatically applied',
        'Combine ready packs + your own PDF in one order to unlock FREE delivery above ₹149',
      ],
      ctaText: 'Explore Ready Prints Shop',
      ctaHref: `${cleanSite}/#ready-shop`,
    },
    custom_bulk: {
      subject: `Need Custom Stickers, Brochures or GST Bulk Prints in Vapi/Daman?`,
      headline: 'Direct Print Desk Rates — Zero Middlemen',
      intro: `Hi ${firstName}, whether you need 1 sheet of custom product stickers (₹69), 100 GSM brochures, 250 GSM certificates, or 500+ office manuals with a GST tax invoice, our Chala print desk handles it same day.`,
      bullets: [
        'Zero minimum order — test 1 sticker sheet or 1 brochure before ordering 100',
        'GST tax invoices available for Vapi GIDC, Daman & Pan-India B2B courier orders',
        'Unsure about margins or bleed? Call our print operator directly at +91 90167 03180',
      ],
      ctaText: 'Get Instant Quote or Call Desk',
      ctaHref: `${cleanSite}/business-printing-india`,
    },
  };

  const tpl = templates[template] || templates.welcome;
  const text = [
    tpl.headline,
    '',
    tpl.intro,
    '',
    ...tpl.bullets.map((b) => `- ${b}`),
    '',
    `${tpl.ctaText}: ${tpl.ctaHref}`,
    `Download Android App (10% OFF code APP10): ${cleanSite}/downloads/printkarr.apk`,
    'Call / WhatsApp PrintKarr Chala Desk: +91 90167 03180',
    '',
    'You received this because you requested the PrintKarr Rate Card & Offers pass. Reply STOP anytime to opt out.',
  ].join('\n');

  const bulletHtml = tpl.bullets
    .map((b) => `<li style="margin:0 0 8px;color:#1e2230;line-height:1.5;">${escapeHtml(b)}</li>`)
    .join('');

  const html = `
<div style="font-family:Figtree,Arial,sans-serif;max-width:600px;margin:0 auto;background:#FAF8F3;padding:20px;">
  <div style="background:#12141D;color:#FFFFFF;padding:20px 22px;border-radius:14px 14px 0 0;">
    <div style="font-size:11px;font-weight:700;letter-spacing:0.06em;text-transform:uppercase;color:#FFE14D;">PrintKarr · Chala, Vapi &amp; Daman</div>
    <h1 style="margin:6px 0 0;font-size:21px;line-height:1.25;color:#FFFFFF;">${escapeHtml(tpl.headline)}</h1>
  </div>
  <div style="background:#FFFFFF;border:1px solid #D9DCE5;border-top:none;border-radius:0 0 14px 14px;padding:22px;">
    <p style="margin:0 0 16px;font-size:15px;line-height:1.55;color:#374151;">${escapeHtml(tpl.intro)}</p>
    <div style="background:#FFFBEA;border:1.5px dashed #12141D;border-radius:10px;padding:12px 14px;margin-bottom:16px;">
      <span style="font-size:12px;color:#555B6B;display:block;">Your Active Discount Code</span>
      <strong style="font-size:20px;color:#12141D;letter-spacing:0.06em;">${escapeHtml(coupon)}</strong>
      <span style="font-size:12px;color:#0B7A44;font-weight:700;margin-left:8px;">10% OFF · Free delivery above ₹149</span>
    </div>
    <ul style="padding-left:18px;margin:0 0 20px;font-size:14px;">${bulletHtml}</ul>
    <div style="margin-bottom:18px;">
      <a href="${escapeHtml(tpl.ctaHref)}" style="display:inline-block;background:#2440E6;color:#FFFFFF;text-decoration:none;font-weight:700;padding:12px 18px;border-radius:10px;font-size:14px;margin-right:8px;margin-bottom:8px;">${escapeHtml(tpl.ctaText)} →</a>
      <a href="https://wa.me/919016703180?text=${encodeURIComponent(`Hi PrintKarr, I got code ${coupon} and need help with printing.`)}" style="display:inline-block;background:#FFE14D;color:#12141D;text-decoration:none;font-weight:700;padding:12px 16px;border-radius:10px;font-size:14px;margin-bottom:8px;">WhatsApp Desk</a>
    </div>
    <p style="margin:0;font-size:12px;color:#6B7280;border-top:1px dashed #D9DCE5;padding-top:12px;">
      PrintKarr Desk · Sarjan Residency, Chala, Vapi 396191 · Call +91 90167 03180.<br/>
      You opted in for PrintKarr rate cards &amp; offers. Reply <strong>STOP</strong> anytime to unsubscribe.
    </p>
  </div>
</div>`.trim();

  return { subject: tpl.subject, text, html };
}

export async function captureGrowthLead(
  env: EmailEnv & { DB?: D1Database },
  input: {
    name: string;
    whatsapp: string;
    email: string;
    interest?: string;
    source?: string;
    optIn?: boolean;
  }
): Promise<{ ok: true; leadId: string; couponCode: string; emailSent: boolean } | { ok: false; error: string }> {
  const name = String(input.name || '').trim().slice(0, 80);
  const email = String(input.email || '').trim().toLowerCase().slice(0, 200);
  const phoneCheck = validateIndianPhone(String(input.whatsapp || ''));
  const rawInterest = String(input.interest || 'general').trim();
  const interest: LeadInterest = ['student', 'home_pooja', 'business_bulk', 'stickers_brochures', 'general'].includes(
    rawInterest
  )
    ? (rawInterest as LeadInterest)
    : 'general';
  const source = String(input.source || 'homepage_rate_pass').trim().slice(0, 60);

  if (name.length < 2) return { ok: false, error: 'Please enter your name.' };
  if (!phoneCheck.valid || !phoneCheck.normalized) {
    return { ok: false, error: 'Enter a valid 10-digit Indian WhatsApp number.' };
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { ok: false, error: 'Enter a valid email address (e.g. you@gmail.com).' };
  }
  if (isSpamOrHtmlProbe({ name, email, topic: source })) {
    return { ok: true, leadId: 'LEAD-OK', couponCode: 'FIRST10', emailSent: false };
  }
  if (!env?.DB) {
    return { ok: false, error: 'Service temporarily unavailable. Please try again.' };
  }

  await ensureGrowthLeadsSchema(env.DB);
  const now = new Date().toISOString();
  const couponCode = 'FIRST10';
  const whatsapp = phoneCheck.normalized;

  const existing = await env.DB.prepare(
    'SELECT id, emails_sent FROM growth_leads WHERE LOWER(email) = ? OR whatsapp = ? LIMIT 1'
  )
    .bind(email, whatsapp)
    .first<{ id: string; emails_sent: number }>();

  let leadId = existing?.id || `GLD-${crypto.randomUUID().slice(0, 10).toUpperCase()}`;

  if (existing) {
    await env.DB.prepare(
      `UPDATE growth_leads
       SET name = ?, whatsapp = ?, email = ?, interest = ?, source = ?, marketing_opt_in = ?, updated_at = ?
       WHERE id = ?`
    )
      .bind(name, whatsapp, email, interest, source, input.optIn === false ? 0 : 1, now, leadId)
      .run();
  } else {
    await env.DB.prepare(
      `INSERT INTO growth_leads (id, name, whatsapp, email, interest, source, coupon_code, marketing_opt_in, emails_sent, status, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, 'new', ?, ?)`
    )
      .bind(leadId, name, whatsapp, email, interest, source, couponCode, input.optIn === false ? 0 : 1, now, now)
      .run();

    // Mirror into contact_enquiries so founder sees every lead in existing enquiries tab too
    await env.DB.prepare(
      `INSERT OR IGNORE INTO contact_enquiries (id, topic, name, phone, email, message, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    )
      .bind(
        `ENQ-${leadId.slice(4)}`,
        `Lead Pass · ${interest}`,
        name,
        whatsapp,
        email,
        `Requested Rate Card + Code ${couponCode} (${interestLabel(interest)}) via ${source}`,
        now
      )
      .run()
      .catch(() => null);
  }

  // Send immediate personalized welcome email to the lead + notify admin with 1-tap WhatsApp link
  const welcome = buildNurtureEmail('welcome', { name, interest, coupon_code: couponCode }, env.PUBLIC_SITE_URL);
  const digits10 = whatsapp.replace(/\D/g, '').slice(-10);
  const waQuick = `https://wa.me/91${digits10}?text=${encodeURIComponent(`Hi ${name}, PrintKarr here! Saw you grabbed our rate card (${couponCode}). Need any PDF printed or ready packs today?`)}`;

  const [leadMailRes] = await Promise.allSettled([
    sendResendEmail(env, {
      to: email,
      subject: welcome.subject,
      text: welcome.text,
      html: welcome.html,
    }),
    sendResendEmail(env, {
      replyTo: email,
      subject: `[New Website Lead] ${name} (+91 ${digits10}) · ${interest}`,
      text: `New PrintKarr Rate Pass Lead:\nName: ${name}\nWhatsApp: +91 ${digits10}\nEmail: ${email}\nInterest: ${interestLabel(interest)}\nSource: ${source}\n\n1-Tap WhatsApp: ${waQuick}`,
    }),
  ]);

  const emailSent = leadMailRes.status === 'fulfilled' && Boolean(leadMailRes.value);
  if (emailSent) {
    await env.DB.prepare(
      'UPDATE growth_leads SET emails_sent = emails_sent + 1, last_emailed_at = ?, updated_at = ? WHERE id = ?'
    )
      .bind(now, now, leadId)
      .run();
  }

  return { ok: true, leadId, couponCode, emailSent };
}

export async function listGrowthLeads(db: D1Database, limit = 60): Promise<GrowthLead[]> {
  await ensureGrowthLeadsSchema(db);
  const res = await db
    .prepare('SELECT * FROM growth_leads ORDER BY created_at DESC LIMIT ?')
    .bind(Math.max(1, Math.min(200, limit)))
    .all<GrowthLead>();
  return res.results || [];
}

export async function sendLeadNurtureEmail(
  env: EmailEnv & { DB?: D1Database },
  leadId: string,
  template: NurtureTemplateKey
): Promise<{ ok: boolean; sent: boolean; error?: string }> {
  if (!env?.DB) return { ok: false, sent: false, error: 'Database unavailable' };
  await ensureGrowthLeadsSchema(env.DB);
  const lead = await env.DB.prepare('SELECT * FROM growth_leads WHERE id = ? LIMIT 1')
    .bind(leadId)
    .first<GrowthLead>();
  if (!lead) return { ok: false, sent: false, error: 'Lead not found' };
  if (!lead.marketing_opt_in) return { ok: false, sent: false, error: 'Lead opted out of emails' };

  const mail = buildNurtureEmail(template, lead, env.PUBLIC_SITE_URL);
  const sent = await sendResendEmail(env, {
    to: lead.email,
    subject: mail.subject,
    text: mail.text,
    html: mail.html,
  });

  if (sent) {
    const now = new Date().toISOString();
    await env.DB.prepare(
      'UPDATE growth_leads SET emails_sent = emails_sent + 1, last_emailed_at = ?, status = CASE WHEN status = "new" THEN "nurtured" ELSE status END, updated_at = ? WHERE id = ?'
    )
      .bind(now, now, lead.id)
      .run();
  }
  return { ok: true, sent };
}
