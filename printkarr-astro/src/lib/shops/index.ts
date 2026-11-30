import { SignJWT, jwtVerify } from 'jose';
import type { DbEnv, Order } from '../db';
import { hashPassword, verifyPassword } from '../auth/password';
import { fromPaise, toPaise, todayInIST } from '../compliance';
import { serializeCookie } from '../utils/cookies';

export interface ShopAddon {
  id: string;
  label: string;
  price: number;
  enabled: boolean;
  priority?: boolean;
}

export const DEFAULT_SHOP_ADDONS: ShopAddon[] = [
  { id: 'folder', label: 'Clear Plastic Folder', price: 15, enabled: true },
  { id: 'lamination', label: 'Lamination (A4/ID)', price: 25, enabled: true },
  { id: 'envelope', label: 'A4 Kraft Envelope', price: 10, enabled: true },
  { id: 'urgent', label: 'Urgent Priority Print', price: 10, enabled: true, priority: true },
];

export function parseShopAddons(raw?: string | null): ShopAddon[] {
  if (!raw) return DEFAULT_SHOP_ADDONS.map((a) => ({ ...a }));
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || !parsed.length) return DEFAULT_SHOP_ADDONS.map((a) => ({ ...a }));
    const cleaned = parsed
      .filter((item) => item && typeof item.id === 'string' && typeof item.label === 'string')
      .slice(0, 8)
      .map((item) => ({
        id: String(item.id).trim().toLowerCase().replace(/[^a-z0-9_-]/g, '').slice(0, 24),
        label: String(item.label).trim().slice(0, 48),
        price: Math.max(0, Math.min(2000, Number(item.price) || 0)),
        enabled: item.enabled !== false,
        priority: Boolean(item.priority || item.id === 'urgent'),
      }))
      .filter((a) => a.id && a.label);
    return cleaned.length ? cleaned : DEFAULT_SHOP_ADDONS.map((a) => ({ ...a }));
  } catch {
    return DEFAULT_SHOP_ADDONS.map((a) => ({ ...a }));
  }
}

export interface Shop {
  id: string;
  slug: string;
  name: string;
  owner_name: string;
  phone: string;
  address: string;
  area: string;
  pin: string;
  upi_id?: string | null;
  bw_price: number;
  color_price: number;
  duplex_discount: number;
  id_card_price: number;
  passport_sheet_price: number;
  addons: ShopAddon[];
  allow_pay_at_counter: boolean;
  auto_print: boolean;
  active: boolean;
  agent_last_seen_at?: string | null;
  agent_printer_name?: string | null;
  created_at: string;
  updated_at: string;
}

export interface ShopPass {
  id: string;
  shop_id: string;
  phone: string;
  customer_name: string;
  bw_credits: number;
  color_credits: number;
  total_paid: number;
  created_at: string;
  updated_at: string;
}

export interface ShopWithSecrets extends Shop {
  pin_hash: string;
  agent_token_hash: string;
}

export interface PartnerSession {
  shopId: string;
  slug: string;
  name: string;
}

export const PARTNER_COOKIE_NAME = 'pk_partner';
const PARTNER_SESSION_SECONDS = 30 * 24 * 60 * 60;

export const SHOP_BINDING_FEES: Record<string, number> = {
  none: 0,
  staple: 5,
  spiral: 30,
  wiro: 45,
  hardcover: 120,
};

export function normalizeShopSlug(raw: string): string {
  return String(raw || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40);
}

export function isValidShopSlug(slug: string): boolean {
  return /^[a-z0-9][a-z0-9-]{1,38}[a-z0-9]$/.test(slug);
}

export function generateSecretToken(prefix = 'pka'): string {
  const bytes = new Uint8Array(24);
  crypto.getRandomValues(bytes);
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  return `${prefix}_${hex}`;
}

export async function sha256Hex(value: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value));
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
}

function getPartnerJwtSecret(env?: { SESSION_SECRET?: string }): Uint8Array {
  const raw = env?.SESSION_SECRET || (typeof process !== 'undefined' ? process.env?.SESSION_SECRET : undefined);
  const key = raw && raw.length >= 32
    ? raw
    : raw && raw.length > 0
      ? raw.padEnd(32, '!#pk')
      : 'pk-prod-fallback-session-key-32chars-min!!';
  return new TextEncoder().encode(`partner:${key}`);
}

export async function createPartnerSessionToken(session: PartnerSession, env?: { SESSION_SECRET?: string }): Promise<string> {
  return new SignJWT({ ...session })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime(`${PARTNER_SESSION_SECONDS}s`)
    .sign(getPartnerJwtSecret(env));
}

export function setPartnerCookie(token: string, headers: Headers, secure = !import.meta.env?.DEV): void {
  headers.append(
    'Set-Cookie',
    serializeCookie(PARTNER_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: 'lax',
      secure,
      maxAge: PARTNER_SESSION_SECONDS,
      path: '/',
    })
  );
}

export function clearPartnerCookie(headers: Headers, secure = !import.meta.env?.DEV): void {
  headers.append(
    'Set-Cookie',
    serializeCookie(PARTNER_COOKIE_NAME, '', {
      httpOnly: true,
      sameSite: 'lax',
      secure,
      maxAge: 0,
      path: '/',
    })
  );
}

export function readCookie(request: Request, name: string): string | null {
  const cookieHeader = request.headers.get('cookie');
  if (!cookieHeader) return null;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const k = part.slice(0, idx).trim();
    if (k === name) return decodeURIComponent(part.slice(idx + 1).trim());
  }
  return null;
}

export async function getPartnerFromRequest(
  request: Request,
  env?: { SESSION_SECRET?: string }
): Promise<PartnerSession | null> {
  const token = readCookie(request, PARTNER_COOKIE_NAME);
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, getPartnerJwtSecret(env));
    if (typeof payload.shopId !== 'string' || typeof payload.slug !== 'string') return null;
    return {
      shopId: payload.shopId,
      slug: payload.slug,
      name: typeof payload.name === 'string' ? payload.name : payload.slug,
    };
  } catch {
    return null;
  }
}

function hydrateShop(row: any): ShopWithSecrets | null {
  if (!row) return null;
  return {
    id: String(row.id),
    slug: String(row.slug),
    name: String(row.name),
    owner_name: String(row.owner_name),
    phone: String(row.phone),
    address: String(row.address),
    area: String(row.area || 'Vapi'),
    pin: String(row.pin || '396191'),
    upi_id: row.upi_id ?? null,
    bw_price: Number(row.bw_price ?? 2),
    color_price: Number(row.color_price ?? 5),
    duplex_discount: Number(row.duplex_discount ?? 0),
    id_card_price: Number(row.id_card_price ?? 15),
    passport_sheet_price: Number(row.passport_sheet_price ?? 40),
    addons: parseShopAddons(row.addons_json),
    allow_pay_at_counter: Boolean(row.allow_pay_at_counter),
    auto_print: Boolean(row.auto_print),
    active: Boolean(row.active),
    pin_hash: String(row.pin_hash || ''),
    agent_token_hash: String(row.agent_token_hash || ''),
    agent_last_seen_at: row.agent_last_seen_at ?? null,
    agent_printer_name: row.agent_printer_name ?? null,
    created_at: String(row.created_at),
    updated_at: String(row.updated_at),
  };
}

export function stripShopSecrets(shop: ShopWithSecrets): Shop {
  const { pin_hash: _p, agent_token_hash: _a, ...pub } = shop;
  return pub;
}

export async function getShopBySlug(env: DbEnv, slug: string): Promise<Shop | null> {
  const clean = normalizeShopSlug(slug);
  if (!clean) return null;
  const row = await env.DB.prepare('SELECT * FROM shops WHERE slug = ? LIMIT 1').bind(clean).first();
  const full = hydrateShop(row);
  return full ? stripShopSecrets(full) : null;
}

export async function getShopWithSecretsBySlug(env: DbEnv, slug: string): Promise<ShopWithSecrets | null> {
  const clean = normalizeShopSlug(slug);
  if (!clean) return null;
  const row = await env.DB.prepare('SELECT * FROM shops WHERE slug = ? LIMIT 1').bind(clean).first();
  return hydrateShop(row);
}

export async function getShopById(env: DbEnv, id: string): Promise<Shop | null> {
  const row = await env.DB.prepare('SELECT * FROM shops WHERE id = ? LIMIT 1').bind(id).first();
  const full = hydrateShop(row);
  return full ? stripShopSecrets(full) : null;
}

export async function listShops(env: DbEnv, limit = 100): Promise<Shop[]> {
  const res = await env.DB.prepare('SELECT * FROM shops ORDER BY created_at DESC LIMIT ?').bind(limit).all();
  return (res.results || [])
    .map((r) => hydrateShop(r))
    .filter((s): s is ShopWithSecrets => Boolean(s))
    .map(stripShopSecrets);
}

export async function getShopByAgentToken(env: DbEnv, rawToken: string): Promise<Shop | null> {
  const clean = String(rawToken || '').trim();
  if (!clean || clean.length < 12) return null;
  const hash = await sha256Hex(clean);
  const row = await env.DB.prepare('SELECT * FROM shops WHERE agent_token_hash = ? AND active = 1 LIMIT 1')
    .bind(hash)
    .first();
  const full = hydrateShop(row);
  return full ? stripShopSecrets(full) : null;
}

export async function verifyShopLogin(env: DbEnv, slug: string, pin: string): Promise<Shop | null> {
  const full = await getShopWithSecretsBySlug(env, slug);
  if (!full || !full.active) return null;
  const ok = await verifyPassword(pin, full.pin_hash);
  return ok ? stripShopSecrets(full) : null;
}

export interface CreateShopInput {
  slug: string;
  name: string;
  owner_name: string;
  phone: string;
  address: string;
  area?: string;
  pin?: string;
  upi_id?: string | null;
  bw_price?: number;
  color_price?: number;
  duplex_discount?: number;
  allow_pay_at_counter?: boolean;
  auto_print?: boolean;
  login_pin: string;
}

export async function createShop(
  env: DbEnv,
  input: CreateShopInput
): Promise<{ shop: Shop; agentToken: string }> {
  const slug = normalizeShopSlug(input.slug);
  if (!isValidShopSlug(slug)) {
    throw new Error('Shop slug must be 3-40 lowercase letters, numbers, or hyphens.');
  }
  const loginPin = String(input.login_pin || '').trim();
  if (loginPin.length < 4 || loginPin.length > 32) {
    throw new Error('Partner PIN/password must be 4-32 characters.');
  }

  const id = `SHP-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
  const now = new Date().toISOString();
  const pinHash = await hashPassword(loginPin);
  const agentToken = generateSecretToken('pka');
  const agentTokenHash = await sha256Hex(agentToken);

  const bwPrice = Math.max(0.25, Math.min(500, Number(input.bw_price ?? 2)));
  const colorPrice = Math.max(0.25, Math.min(500, Number(input.color_price ?? 5)));
  const duplexDiscount = Math.max(0, Math.min(bwPrice, Number(input.duplex_discount ?? 0)));

  await env.DB.prepare(
    `INSERT INTO shops (
      id, slug, name, owner_name, phone, address, area, pin, upi_id,
      bw_price, color_price, duplex_discount, allow_pay_at_counter,
      auto_print, active, pin_hash, agent_token_hash, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?, ?, ?)`
  )
    .bind(
      id,
      slug,
      input.name.trim().slice(0, 100),
      input.owner_name.trim().slice(0, 80),
      input.phone.trim().slice(0, 20),
      input.address.trim().slice(0, 220),
      (input.area || 'Vapi').trim().slice(0, 80),
      (input.pin || '396191').trim().slice(0, 6),
      input.upi_id?.trim().slice(0, 80) || null,
      bwPrice,
      colorPrice,
      duplexDiscount,
      input.allow_pay_at_counter === false ? 0 : 1,
      input.auto_print === false ? 0 : 1,
      pinHash,
      agentTokenHash,
      now,
      now
    )
    .run();

  const shop = await getShopById(env, id);
  if (!shop) throw new Error('Shop created but could not be loaded.');
  return { shop, agentToken };
}

export async function rotateShopAgentToken(env: DbEnv, shopId: string): Promise<string> {
  const agentToken = generateSecretToken('pka');
  const hash = await sha256Hex(agentToken);
  await env.DB.prepare('UPDATE shops SET agent_token_hash = ?, updated_at = ? WHERE id = ?')
    .bind(hash, new Date().toISOString(), shopId)
    .run();
  return agentToken;
}

export async function updateShopSettings(
  env: DbEnv,
  shopId: string,
  updates: Partial<{
    name: string;
    phone: string;
    address: string;
    upi_id: string | null;
    bw_price: number;
    color_price: number;
    duplex_discount: number;
    id_card_price: number;
    passport_sheet_price: number;
    addons_json: string;
    allow_pay_at_counter: boolean;
    auto_print: boolean;
    active: boolean;
  }>
): Promise<void> {
  const allowed = new Set([
    'name',
    'phone',
    'address',
    'upi_id',
    'bw_price',
    'color_price',
    'duplex_discount',
    'id_card_price',
    'passport_sheet_price',
    'addons_json',
    'allow_pay_at_counter',
    'auto_print',
    'active',
  ]);
  const fields = Object.keys(updates).filter((k) => allowed.has(k));
  if (!fields.length) return;
  const setClause = fields.map((f) => `${f} = ?`).join(', ');
  const values: unknown[] = fields.map((f) => {
    const v = (updates as any)[f];
    return typeof v === 'boolean' ? (v ? 1 : 0) : v;
  });
  values.push(new Date().toISOString(), shopId);
  await env.DB.prepare(`UPDATE shops SET ${setClause}, updated_at = ? WHERE id = ?`).bind(...values).run();
}

export async function touchShopAgentHeartbeat(env: DbEnv, shopId: string, printerName?: string | null): Promise<void> {
  const now = new Date().toISOString();
  if (printerName) {
    await env.DB.prepare('UPDATE shops SET agent_last_seen_at = ?, agent_printer_name = ? WHERE id = ?')
      .bind(now, printerName.slice(0, 120), shopId)
      .run();
  } else {
    await env.DB.prepare('UPDATE shops SET agent_last_seen_at = ? WHERE id = ?').bind(now, shopId).run();
  }
}

export interface ShopQuote {
  perPageRate: number;
  printSubtotal: number;
  bindingFee: number;
  addonsFee: number;
  selectedAddons: Array<{ id: string; label: string; price: number }>;
  isUrgent: boolean;
  total: number;
  totalPaise: number;
}

export function calculateShopQuote(input: {
  pages: number;
  copies: number;
  printType: 'bw' | 'color';
  sides: 'single' | 'double';
  binding: string;
  jobMode?: 'document' | 'id_card' | 'passport';
  passportCount?: number;
  selectedAddonIds?: string[];
  shop: Pick<Shop, 'bw_price' | 'color_price' | 'duplex_discount'> &
    Partial<Pick<Shop, 'id_card_price' | 'passport_sheet_price' | 'addons'>>;
}): ShopQuote {
  const pages = Math.max(1, Math.min(1000, Math.floor(Number(input.pages) || 1)));
  const copies = Math.max(1, Math.min(200, Math.floor(Number(input.copies) || 1)));
  const jobMode = input.jobMode || 'document';

  let effectiveRatePaise = 0;
  let printSubtotalPaise = 0;

  if (jobMode === 'id_card') {
    effectiveRatePaise = toPaise(Math.max(1, Number(input.shop.id_card_price ?? 15)));
    printSubtotalPaise = copies * effectiveRatePaise;
  } else if (jobMode === 'passport') {
    const baseEight = Math.max(8, Number(input.shop.passport_sheet_price ?? 40));
    const count = Math.max(1, Math.min(20, Math.floor(Number(input.passportCount) || 8)));
    const sheetPrice = Math.max(10, Math.round((baseEight / 8) * count));
    effectiveRatePaise = toPaise(sheetPrice);
    printSubtotalPaise = copies * effectiveRatePaise;
  } else {
    const baseRate = input.printType === 'color' ? Number(input.shop.color_price) : Number(input.shop.bw_price);
    const duplexOff = input.sides === 'double' ? Math.max(0, Number(input.shop.duplex_discount || 0)) : 0;
    effectiveRatePaise = Math.max(25, toPaise(baseRate) - toPaise(duplexOff));
    printSubtotalPaise = pages * copies * effectiveRatePaise;
  }

  const bindingPerCopy =
    jobMode === 'document' && Object.prototype.hasOwnProperty.call(SHOP_BINDING_FEES, input.binding)
      ? SHOP_BINDING_FEES[input.binding]
      : 0;
  const bindingFeePaise = toPaise(bindingPerCopy) * copies;

  const catalog = input.shop.addons || DEFAULT_SHOP_ADDONS;
  const wantedIds = new Set((input.selectedAddonIds || []).map((id) => String(id).trim().toLowerCase()));
  const selectedAddons: Array<{ id: string; label: string; price: number }> = [];
  let addonsFeePaise = 0;
  let isUrgent = false;

  for (const item of catalog) {
    if (item.enabled && wantedIds.has(item.id)) {
      selectedAddons.push({ id: item.id, label: item.label, price: item.price });
      addonsFeePaise += toPaise(item.price);
      if (item.priority || item.id === 'urgent') isUrgent = true;
    }
  }

  const totalPaise = printSubtotalPaise + bindingFeePaise + addonsFeePaise;

  return {
    perPageRate: fromPaise(effectiveRatePaise),
    printSubtotal: fromPaise(printSubtotalPaise),
    bindingFee: fromPaise(bindingFeePaise),
    addonsFee: fromPaise(addonsFeePaise),
    selectedAddons,
    isUrgent,
    total: fromPaise(totalPaise),
    totalPaise,
  };
}

export async function getShopPassByPhone(env: DbEnv, shopId: string, normalizedPhone: string): Promise<ShopPass | null> {
  const row = await env.DB.prepare('SELECT * FROM shop_passes WHERE shop_id = ? AND phone = ? LIMIT 1')
    .bind(shopId, normalizedPhone)
    .first<any>();
  if (!row) return null;
  return {
    id: String(row.id),
    shop_id: String(row.shop_id),
    phone: String(row.phone),
    customer_name: String(row.customer_name),
    bw_credits: Number(row.bw_credits || 0),
    color_credits: Number(row.color_credits || 0),
    total_paid: Number(row.total_paid || 0),
    created_at: String(row.created_at),
    updated_at: String(row.updated_at),
  };
}

export async function listShopPasses(env: DbEnv, shopId: string, limit = 80): Promise<ShopPass[]> {
  const res = await env.DB.prepare(
    'SELECT * FROM shop_passes WHERE shop_id = ? ORDER BY updated_at DESC LIMIT ?'
  )
    .bind(shopId, limit)
    .all();
  return (res.results || []).map((row: any) => ({
    id: String(row.id),
    shop_id: String(row.shop_id),
    phone: String(row.phone),
    customer_name: String(row.customer_name),
    bw_credits: Number(row.bw_credits || 0),
    color_credits: Number(row.color_credits || 0),
    total_paid: Number(row.total_paid || 0),
    created_at: String(row.created_at),
    updated_at: String(row.updated_at),
  }));
}

export async function topUpShopPass(
  env: DbEnv,
  input: {
    shopId: string;
    phone: string;
    customerName: string;
    bwCredits: number;
    colorCredits: number;
    amountPaid: number;
  }
): Promise<ShopPass> {
  const now = new Date().toISOString();
  const bw = Math.max(0, Math.min(10000, Math.floor(Number(input.bwCredits) || 0)));
  const color = Math.max(0, Math.min(10000, Math.floor(Number(input.colorCredits) || 0)));
  const amount = Math.max(0, Math.min(100000, Number(input.amountPaid) || 0));

  const existing = await getShopPassByPhone(env, input.shopId, input.phone);
  let passId: string;

  if (existing) {
    passId = existing.id;
    await env.DB.prepare(
      `UPDATE shop_passes
       SET customer_name = ?, bw_credits = bw_credits + ?, color_credits = color_credits + ?,
           total_paid = total_paid + ?, updated_at = ?
       WHERE id = ? AND shop_id = ?`
    )
      .bind(input.customerName.trim().slice(0, 80), bw, color, amount, now, passId, input.shopId)
      .run();
  } else {
    passId = `PAS-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
    await env.DB.prepare(
      `INSERT INTO shop_passes (id, shop_id, phone, customer_name, bw_credits, color_credits, total_paid, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
      .bind(passId, input.shopId, input.phone, input.customerName.trim().slice(0, 80), bw, color, amount, now, now)
      .run();
  }

  const txnId = `PTX-${crypto.randomUUID().slice(0, 10).toUpperCase()}`;
  await env.DB.prepare(
    `INSERT INTO shop_pass_txns (id, shop_id, pass_id, type, bw_delta, color_delta, amount, created_at)
     VALUES (?, ?, ?, 'topup', ?, ?, ?, ?)`
  )
    .bind(txnId, input.shopId, passId, bw, color, amount, now)
    .run();

  const updated = await getShopPassByPhone(env, input.shopId, input.phone);
  if (!updated) throw new Error('Pass created but could not be loaded.');
  return updated;
}

export async function deductShopPassCredits(
  env: DbEnv,
  input: {
    shopId: string;
    passId: string;
    printType: 'bw' | 'color';
    pagesNeeded: number;
    orderId: string;
  }
): Promise<boolean> {
  const pages = Math.max(1, Math.floor(input.pagesNeeded));
  const now = new Date().toISOString();
  const col = input.printType === 'color' ? 'color_credits' : 'bw_credits';

  const res = await env.DB.prepare(
    `UPDATE shop_passes
     SET ${col} = ${col} - ?, updated_at = ?
     WHERE id = ? AND shop_id = ? AND ${col} >= ?`
  )
    .bind(pages, now, input.passId, input.shopId, pages)
    .run();

  if (!res.meta?.changes) return false;

  const txnId = `PTX-${crypto.randomUUID().slice(0, 10).toUpperCase()}`;
  await env.DB.prepare(
    `INSERT INTO shop_pass_txns (id, shop_id, pass_id, type, bw_delta, color_delta, amount, order_id, created_at)
     VALUES (?, ?, ?, 'use', ?, ?, 0, ?, ?)`
  )
    .bind(
      txnId,
      input.shopId,
      input.passId,
      input.printType === 'bw' ? -pages : 0,
      input.printType === 'color' ? -pages : 0,
      input.orderId,
      now
    )
    .run();

  return true;
}

// ponytail: daily counter token uses COUNT(*) for today's IST date; sufficient for a single shop's walk-in volume (<500/day).
// Upgrade path if a shop runs parallel counters at high RPS: dedicated daily sequence table with atomic UPDATE RETURNING.
export async function nextShopTokenNumber(env: DbEnv, shopId: string): Promise<string> {
  const istDay = todayInIST();
  const row = await env.DB.prepare(
    `SELECT COUNT(*) AS c FROM orders WHERE shop_id = ? AND substr(created_at, 1, 10) >= ?`
  )
    .bind(shopId, istDay)
    .first<{ c?: number }>();
  const seq = Number(row?.c || 0) + 1;
  return `T-${String(seq).padStart(2, '0')}`;
}

export function isAgentOnline(lastSeenAt?: string | null, nowMs = Date.now()): boolean {
  if (!lastSeenAt) return false;
  const parsed = Date.parse(lastSeenAt);
  if (!Number.isFinite(parsed)) return false;
  return nowMs - parsed < 20_000; // Agent polls every ~1.2s; 20s window tolerates brief hiccups
}

// Immediately wipes customer's uploaded PDF/image from Cloudflare R2 after printing or completion.
export async function deleteOrderFile(
  env: { UPLOADS?: R2Bucket },
  storedFilename?: string | null
): Promise<boolean> {
  if (!env?.UPLOADS || !storedFilename) return false;
  try {
    await env.UPLOADS.delete(storedFilename);
    return true;
  } catch (err) {
    console.error('R2 auto-delete failed:', storedFilename, err);
    return false;
  }
}

// Maps a D1 order row into the exact camelCase shape expected by agent/print-agent.mjs & agent/cover.js.
export function buildAgentOrderPayload(order: Order, shop?: Pick<Shop, 'name' | 'slug'> | null) {
  const pages = Math.max(1, Number(order.pages || 1));
  const copies = Math.max(1, Number(order.copies || 1));
  return {
    id: order.id,
    document: order.document,
    fileExt: order.file_ext || 'pdf',
    pages,
    filePages: pages,
    copies,
    printType: order.print_type,
    sides: order.sides,
    bwPages: Number(order.bw_pages || (order.print_type === 'bw' ? pages * copies : 0)),
    colorPages: Number(order.color_pages || (order.print_type === 'color' ? pages * copies : 0)),
    paper: order.paper_gsm === '100gsm' ? 'A4 100gsm' : 'A4',
    splitMixed: false,
    skipCover: order.delivery_mode === 'pickup',
    tokenNumber: order.token_number || undefined,
    shopName: shop?.name || undefined,
  };
}
