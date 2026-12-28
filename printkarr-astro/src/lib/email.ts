import { getAllowedAdminEmail } from './auth/admin';

export interface EmailEnv {
  RESEND_API_KEY?: string;
  EMAIL_API_KEY?: string;
  SMTP_FROM?: string;
  EMAIL_FROM?: string;
  ADMIN_EMAIL?: string;
  PUBLIC_SITE_URL?: string;
  SESSION_SECRET?: string;
}

export interface SendResendEmailOptions {
  to?: string;
  replyTo?: string;
  subject: string;
  text: string;
  html?: string;
}

export interface OrderEmailSplitMeta {
  orderId: string;
  document?: string | null;
  pages: number;
  printType: string;
  total?: number | null;
}

export interface OrderEmailDetails {
  orderId: string;
  purchaseId?: string | null;
  shopId?: string | null;
  shopName?: string | null;
  tokenNumber?: string | null;
  customerName: string;
  customerPhone?: string | null;
  deliveryMode?: string | null;
  deliveryZone?: string | null;
  address?: string | null;
  area?: string | null;
  pin?: string | null;
  document: string;
  pages: number;
  copies?: number;
  printType?: string | null;
  sides?: string | null;
  paperGsm?: number | string | null;
  orientation?: string | null;
  binding?: string | null;
  notes?: string | null;
  gstin?: string | null;
  companyName?: string | null;
  couponCode?: string | null;
  subtotal?: number | null;
  bulkDiscount?: number | null;
  couponDiscount?: number | null;
  deliveryFee?: number | null;
  lateNightFee?: number | null;
  total: number;
  paymentMethod: string;
  paymentStatus?: string | null;
  addonsSummary?: string | null;
  splitOrder?: OrderEmailSplitMeta | null;
}

const DEFAULT_FROM = 'PrintKarr <team@printkarr.in>';
const DEFAULT_SITE_URL = 'https://printkarr.in';
const DEFAULT_ORDER_FILE_TTL_SECONDS = 7 * 24 * 3600;

function getOrderFileSecret(env: EmailEnv): string {
  return String(env.SESSION_SECRET || 'pk-prod-fallback-session-key-32chars-min!!');
}

function getSiteUrl(env: EmailEnv): string {
  return String(env.PUBLIC_SITE_URL || DEFAULT_SITE_URL).replace(/\/+$/, '');
}

async function computeHmacHex(payload: string, secret: string): Promise<string> {
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sigBuffer = await crypto.subtle.sign('HMAC', key, encoder.encode(payload));
  return Array.from(new Uint8Array(sigBuffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function constantTimeEqualHex(a: string, b: string): boolean {
  if (a.length !== b.length || a.length === 0) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

export async function createOrderFileToken(
  orderId: string,
  env: EmailEnv,
  ttlSeconds = DEFAULT_ORDER_FILE_TTL_SECONDS
): Promise<{ exp: number; sig: string }> {
  const exp = Math.floor(Date.now() / 1000) + Math.max(60, Math.floor(ttlSeconds));
  const sig = await computeHmacHex(`${orderId}:${exp}`, getOrderFileSecret(env));
  return { exp, sig };
}

export async function verifyOrderFileToken(
  orderId: string,
  expRaw: string | number | null | undefined,
  sig: string | null | undefined,
  env: EmailEnv
): Promise<boolean> {
  if (!orderId || !sig || !/^[0-9a-f]{64}$/i.test(sig)) return false;
  const exp = Number(expRaw);
  if (!Number.isInteger(exp) || exp <= Math.floor(Date.now() / 1000)) return false;
  const expected = await computeHmacHex(`${orderId}:${exp}`, getOrderFileSecret(env));
  return constantTimeEqualHex(sig.toLowerCase(), expected.toLowerCase());
}

export async function buildOrderFileUrl(
  orderId: string,
  env: EmailEnv,
  ttlSeconds = DEFAULT_ORDER_FILE_TTL_SECONDS
): Promise<string> {
  const { exp, sig } = await createOrderFileToken(orderId, env, ttlSeconds);
  return `${getSiteUrl(env)}/api/order/file/${encodeURIComponent(orderId)}?exp=${exp}&sig=${sig}`;
}

export async function sendResendEmail(env: EmailEnv, options: SendResendEmailOptions): Promise<boolean> {
  const apiKey = String(env.RESEND_API_KEY || env.EMAIL_API_KEY || '').trim();
  if (!apiKey) return false;

  const toEmail = String(options.to || getAllowedAdminEmail(env as any)).trim();
  const fromEmail = String(env.SMTP_FROM || env.EMAIL_FROM || DEFAULT_FROM).trim();

  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: fromEmail,
        to: [toEmail],
        ...(options.replyTo ? { reply_to: options.replyTo } : {}),
        subject: options.subject,
        text: options.text,
        ...(options.html ? { html: options.html } : {}),
      }),
    });

    if (!res.ok) {
      const errBody = await res.text().catch(() => '');
      console.warn('Resend email failed:', res.status, errBody.slice(0, 300));
      return false;
    }
    return true;
  } catch (err) {
    console.warn('Resend email exception:', err);
    return false;
  }
}

function escapeHtml(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatInr(amount: number | null | undefined): string {
  const num = Number(amount || 0);
  return `₹${Number.isInteger(num) ? num : num.toFixed(2)}`;
}

function formatAddonsSummary(rawJson: unknown): string | null {
  if (!rawJson) return null;
  try {
    const parsed = typeof rawJson === 'string' ? JSON.parse(rawJson) : rawJson;
    if (!Array.isArray(parsed) || !parsed.length) return null;
    const labels = parsed
      .map((item) => {
        if (typeof item === 'string') return item;
        if (item && typeof item === 'object') {
          const obj = item as Record<string, unknown>;
          const name = String(obj.label || obj.name || obj.id || '').trim();
          const fee = obj.price ?? obj.fee;
          return fee != null && name ? `${name} (${formatInr(Number(fee))})` : name;
        }
        return '';
      })
      .filter(Boolean);
    return labels.length ? labels.join(', ') : null;
  } catch {
    return null;
  }
}

export async function sendNewOrderEmail(env: EmailEnv, details: OrderEmailDetails): Promise<boolean> {
  const apiKey = String(env.RESEND_API_KEY || env.EMAIL_API_KEY || '').trim();
  if (!apiKey) return false;

  const siteUrl = getSiteUrl(env);
  const adminUrl = `${siteUrl}/admin`;
  const primaryFileUrl = await buildOrderFileUrl(details.orderId, env);
  const splitFileUrl = details.splitOrder?.orderId
    ? await buildOrderFileUrl(details.splitOrder.orderId, env)
    : null;

  const orderHeading = details.splitOrder
    ? `${details.orderId} + ${details.splitOrder.orderId}`
    : details.orderId;
  const subjectTag = details.tokenNumber
    ? `Token ${details.tokenNumber} (${details.shopName || 'Shop'})`
    : details.deliveryMode
      ? details.deliveryMode.toUpperCase()
      : 'Order';

  const subject = `[PrintKarr Order ${orderHeading}] ${formatInr(details.total)} — ${details.customerName} (${subjectTag})`;

  const addressParts = [details.address, details.area, details.pin ? `PIN ${details.pin}` : null]
    .filter(Boolean)
    .join(', ');

  const rows: Array<[string, string]> = [
    ['Order ID', orderHeading],
    ...(details.purchaseId ? [['Purchase ID', details.purchaseId] as [string, string]] : []),
    ...(details.shopName || details.shopId
      ? [['Partner Shop', `${details.shopName || details.shopId}${details.tokenNumber ? ` (Token ${details.tokenNumber})` : ''}`] as [string, string]]
      : []),
    ['Customer Name', details.customerName || 'Customer'],
    ...(details.customerPhone ? [['Phone', details.customerPhone] as [string, string]] : []),
    ...(details.deliveryMode
      ? [['Delivery', `${details.deliveryMode}${details.deliveryZone ? ` — ${details.deliveryZone}` : ''}`] as [string, string]]
      : []),
    ...(addressParts ? [['Address', addressParts] as [string, string]] : []),
    ['Document', details.document],
    ['Pages & Copies', `${details.pages} page(s) × ${Math.max(1, Number(details.copies || 1))} cop${Number(details.copies || 1) === 1 ? 'y' : 'ies'}`],
    ...(details.printType ? [['Print Type', details.printType] as [string, string]] : []),
    ...(details.sides ? [['Sides', details.sides] as [string, string]] : []),
    ...(details.paperGsm
      ? [['Paper GSM', /gsm/i.test(String(details.paperGsm)) ? String(details.paperGsm) : `${details.paperGsm} GSM`] as [string, string]]
      : []),
    ...(details.orientation ? [['Orientation', details.orientation] as [string, string]] : []),
    ...(details.binding ? [['Binding', details.binding] as [string, string]] : []),
    ...(details.addonsSummary ? [['Add-ons', details.addonsSummary] as [string, string]] : []),
    ...(details.notes ? [['Customer Notes', details.notes] as [string, string]] : []),
    ...(details.gstin || details.companyName
      ? [['GST / Business', [details.companyName, details.gstin].filter(Boolean).join(' · ')] as [string, string]]
      : []),
    ['Payment', `${String(details.paymentMethod || '').toUpperCase()}${details.paymentStatus ? ` (${details.paymentStatus})` : ''}`],
    ...(details.subtotal != null ? [['Print Subtotal', formatInr(details.subtotal)] as [string, string]] : []),
    ...(details.bulkDiscount ? [['Bulk Discount', `-${formatInr(details.bulkDiscount)}`] as [string, string]] : []),
    ...(details.couponDiscount
      ? [[`Coupon (${details.couponCode || 'Applied'})`, `-${formatInr(details.couponDiscount)}`] as [string, string]]
      : []),
    ...(details.deliveryFee != null ? [['Delivery Fee', formatInr(details.deliveryFee)] as [string, string]] : []),
    ...(details.lateNightFee ? [['Late-Night Fee', formatInr(details.lateNightFee)] as [string, string]] : []),
    ['Total Payable / Paid', formatInr(details.total)],
  ];

  const textLines = [
    'New PrintKarr order received:',
    '',
    ...rows.map(([label, value]) => `${label}: ${value}`),
    '',
    `Document Link (${details.orderId}): ${primaryFileUrl}`,
    ...(splitFileUrl && details.splitOrder
      ? [`Split Document Link (${details.splitOrder.orderId} · ${details.splitOrder.printType}, ${details.splitOrder.pages}p): ${splitFileUrl}`]
      : []),
    `Admin Dashboard: ${adminUrl}`,
    '',
    'Note: Document links stay valid for 7 days.',
  ];

  const htmlRows = rows
    .map(
      ([label, value]) =>
        `<tr><td style="padding:8px 12px;border-bottom:1px solid #e5e7eb;color:#475569;font-weight:600;width:180px;vertical-align:top;">${escapeHtml(label)}</td><td style="padding:8px 12px;border-bottom:1px solid #e5e7eb;color:#0f172a;">${escapeHtml(value)}</td></tr>`
    )
    .join('');

  const html = `
<div style="font-family:Inter,Arial,sans-serif;max-width:640px;margin:0 auto;color:#0f172a;">
  <div style="background:#0f172a;color:#ffffff;padding:18px 22px;border-radius:10px 10px 0 0;">
    <div style="font-size:12px;letter-spacing:0.08em;text-transform:uppercase;color:#facc15;font-weight:700;">New PrintKarr Order</div>
    <div style="font-size:20px;font-weight:700;margin-top:4px;">${escapeHtml(orderHeading)} · ${escapeHtml(formatInr(details.total))}</div>
  </div>
  <div style="border:1px solid #e5e7eb;border-top:none;border-radius:0 0 10px 10px;padding:18px 22px;background:#ffffff;">
    <div style="margin-bottom:16px;">
      <a href="${escapeHtml(primaryFileUrl)}" style="display:inline-block;background:#facc15;color:#0f172a;text-decoration:none;font-weight:700;padding:10px 16px;border-radius:8px;margin-right:8px;margin-bottom:8px;">Open / Download Document (${escapeHtml(details.orderId)})</a>
      ${splitFileUrl && details.splitOrder ? `<a href="${escapeHtml(splitFileUrl)}" style="display:inline-block;background:#fef08a;color:#0f172a;text-decoration:none;font-weight:700;padding:10px 16px;border-radius:8px;margin-right:8px;margin-bottom:8px;">Open Split Doc (${escapeHtml(details.splitOrder.orderId)})</a>` : ''}
      <a href="${escapeHtml(adminUrl)}" style="display:inline-block;background:#0f172a;color:#ffffff;text-decoration:none;font-weight:600;padding:10px 16px;border-radius:8px;margin-bottom:8px;">Open Admin Panel</a>
    </div>
    <table style="width:100%;border-collapse:collapse;font-size:14px;">${htmlRows}</table>
    <p style="font-size:12px;color:#64748b;margin-top:16px;">Signed document link(s) stay valid for 7 days. You can also access all files anytime inside the PrintKarr Admin Dashboard.</p>
  </div>
</div>`.trim();

  return sendResendEmail(env, {
    subject,
    text: textLines.join('\n'),
    html,
  });
}

export async function sendCustomerOrderConfirmationEmail(
  env: EmailEnv & { DB?: D1Database },
  toEmail: string | null | undefined,
  details: { orderId: string; customerName?: string | null; document?: string | null; total: number; paymentMethod?: string | null }
): Promise<boolean> {
  const cleanTo = String(toEmail || '').trim().toLowerCase();
  if (!cleanTo || cleanTo.endsWith('@guest.printkarr.in') || !cleanTo.includes('@')) return false;
  const siteUrl = getSiteUrl(env);
  const trackUrl = `${siteUrl}/track?order=${encodeURIComponent(details.orderId)}`;
  const receiptUrl = `${siteUrl}/order/success?order=${encodeURIComponent(details.orderId)}`;
  const totalText = formatInr(details.total);
  const docLabel = String(details.document || 'PrintKarr Order');
  const payLabel = String(details.paymentMethod || 'online').toUpperCase();
  const subject = `Order Confirmed: ${details.orderId} (${totalText}) — PrintKarr`;
  const text = [
    `Hi ${details.customerName || 'there'},`,
    '',
    `Your PrintKarr order ${details.orderId} is confirmed and queued for printing.`,
    `Item: ${docLabel}`,
    `Total Paid: ${totalText} (${payLabel})`,
    '',
    `Track your order: ${trackUrl}`,
    `View receipt: ${receiptUrl}`,
    '',
    'Need help? Call or WhatsApp +91 90167 03180.',
  ].join('\n');
  const html = `
<div style="font-family:Inter,Arial,sans-serif;max-width:560px;margin:0 auto;color:#111315;">
  <div style="background:#111315;color:#F7F6F2;padding:20px 24px;border-radius:12px 12px 0 0;">
    <div style="font-size:11px;letter-spacing:0.08em;text-transform:uppercase;color:#F26444;font-weight:700;">Payment Confirmed</div>
    <div style="font-size:20px;font-weight:700;margin-top:4px;">Order ${escapeHtml(details.orderId)} · ${escapeHtml(totalText)}</div>
  </div>
  <div style="border:1px solid #E3E1DA;border-top:none;border-radius:0 0 12px 12px;padding:20px 24px;background:#FFFFFF;">
    <p style="margin:0 0 12px;font-size:14px;">Hi ${escapeHtml(details.customerName || 'there')},</p>
    <p style="margin:0 0 16px;font-size:14px;color:#4F5359;">We have received your payment (${escapeHtml(payLabel)}) and queued your order for printing.</p>
    <p style="margin:0 0 16px;padding:12px 14px;background:#F7F6F2;border-radius:8px;font-size:13px;"><strong>Item:</strong> ${escapeHtml(docLabel)}<br/><strong>Total Paid:</strong> ${escapeHtml(totalText)}</p>
    <a href="${escapeHtml(trackUrl)}" style="display:inline-block;background:#D93F1F;color:#FFFFFF;text-decoration:none;font-weight:600;padding:10px 18px;border-radius:999px;font-size:13px;margin-right:8px;">Track order</a>
    <a href="${escapeHtml(receiptUrl)}" style="display:inline-block;background:#F7F6F2;color:#111315;text-decoration:none;font-weight:600;padding:10px 18px;border-radius:999px;font-size:13px;border:1px solid #E3E1DA;">View receipt</a>
    <p style="margin:18px 0 0;font-size:12px;color:#6B7077;">Questions? Call or WhatsApp <a href="tel:+919016703180" style="color:#111315;font-weight:600;">+91 90167 03180</a>.</p>
  </div>
</div>`.trim();
  return sendResendEmail(env, { to: cleanTo, subject, text, html });
}

export interface NotifyOrderMeta {
  orderId: string;
  shopId?: string | null;
  tokenNumber?: string | null;
  customerName: string;
  customerPhone?: string | null;
  document: string;
  pages: number;
  total: number;
  paymentMethod: string;
}

export async function sendNewOrderEmailFromDb(
  env: EmailEnv & { DB?: D1Database },
  meta: NotifyOrderMeta
): Promise<boolean> {
  const apiKey = String(env.RESEND_API_KEY || env.EMAIL_API_KEY || '').trim();
  if (!apiKey) return false;

  if (!env.DB) {
    return sendNewOrderEmail(env, meta);
  }

  try {
    const row = await env.DB.prepare(
      `SELECT o.*,
              a.name AS addr_name,
              a.phone AS addr_phone,
              a.address AS addr_address,
              a.area AS addr_area,
              a.pin AS addr_pin,
              s.name AS shop_name
       FROM orders o
       LEFT JOIN addresses a ON a.id = o.address_id
       LEFT JOIN shops s ON s.id = o.shop_id
       WHERE o.id = ?`
    )
      .bind(meta.orderId)
      .first<Record<string, any>>();

    if (!row) {
      return sendNewOrderEmail(env, meta);
    }

    let splitOrder: OrderEmailSplitMeta | null = null;
    let purchaseRow: Record<string, any> | null = null;
    if (row.purchase_id) {
      const [sib, pur] = await Promise.all([
        env.DB.prepare('SELECT id, document, pages, print_type, total FROM orders WHERE purchase_id = ? AND id != ? ORDER BY created_at ASC LIMIT 1')
          .bind(row.purchase_id, meta.orderId)
          .first<Record<string, any>>(),
        env.DB.prepare('SELECT subtotal, bulk_discount, delivery_fee, total FROM purchases WHERE id = ?')
          .bind(row.purchase_id)
          .first<Record<string, any>>(),
      ]);
      if (sib?.id) {
        splitOrder = {
          orderId: String(sib.id),
          document: sib.document ? String(sib.document) : null,
          pages: Number(sib.pages || 1),
          printType: String(sib.print_type || 'bw'),
          total: sib.total != null ? Number(sib.total) : null,
        };
      }
      purchaseRow = pur || null;
    }

    const total = Number(purchaseRow?.total ?? (meta.total || row.total || 0));
    const subtotal = purchaseRow?.subtotal ?? row.subtotal;
    const bulkDiscount = purchaseRow?.bulk_discount ?? row.bulk_discount;
    const deliveryFee = purchaseRow?.delivery_fee ?? row.delivery_fee;

    return await sendNewOrderEmail(env, {
      orderId: String(row.id || meta.orderId),
      purchaseId: row.purchase_id ? String(row.purchase_id) : null,
      shopId: row.shop_id ? String(row.shop_id) : meta.shopId,
      shopName: row.shop_name ? String(row.shop_name) : null,
      tokenNumber: row.token_number ? String(row.token_number) : meta.tokenNumber,
      customerName: String(row.addr_name || meta.customerName || 'Customer'),
      customerPhone: String(row.addr_phone || meta.customerPhone || '').trim() || null,
      deliveryMode: row.delivery_mode ? String(row.delivery_mode) : null,
      deliveryZone: row.delivery_zone ? String(row.delivery_zone) : null,
      address: row.addr_address ? String(row.addr_address) : null,
      area: row.addr_area ? String(row.addr_area) : null,
      pin: row.addr_pin ? String(row.addr_pin) : null,
      document: String(row.document || meta.document),
      pages: Number(row.pages || meta.pages || 1),
      copies: Number(row.copies || 1),
      printType: splitOrder ? `Split (${String(row.print_type || 'color')} + ${splitOrder.printType})` : (row.print_type ? String(row.print_type) : null),
      sides: row.sides ? String(row.sides) : null,
      paperGsm: row.paper_gsm != null ? String(row.paper_gsm) : null,
      orientation: row.orientation ? String(row.orientation) : null,
      binding: row.binding ? String(row.binding) : null,
      notes: row.notes ? String(row.notes) : null,
      gstin: row.gstin ? String(row.gstin) : null,
      companyName: row.company_name ? String(row.company_name) : null,
      couponCode: row.coupon_code ? String(row.coupon_code) : null,
      subtotal: subtotal != null ? Number(subtotal) : null,
      bulkDiscount: bulkDiscount != null ? Number(bulkDiscount) : null,
      couponDiscount: row.coupon_discount != null ? Number(row.coupon_discount) : null,
      deliveryFee: deliveryFee != null ? Number(deliveryFee) : null,
      lateNightFee: row.late_night_fee != null ? Number(row.late_night_fee) : null,
      total,
      paymentMethod: String(row.payment_method || meta.paymentMethod || ''),
      paymentStatus: row.payment_status ? String(row.payment_status) : null,
      addonsSummary: formatAddonsSummary(row.addons_json),
      splitOrder,
    });
  } catch (err) {
    console.warn('sendNewOrderEmailFromDb fallback:', err);
    return sendNewOrderEmail(env, meta);
  }
}
