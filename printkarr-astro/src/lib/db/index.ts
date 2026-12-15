import type { D1Database } from '@cloudflare/workers-types';

export interface DbEnv {
  DB: D1Database;
}

// User types
export interface User {
  id: string;
  email: string;
  name: string;
  password_hash?: string;
  phone?: string;
  role: 'customer' | 'admin' | 'rider';
  student: boolean;
  google_id?: string;
  referral_code?: string;
  created_at: string;
  updated_at: string;
}

export interface Address {
  id: string;
  customer_id: string;
  label: string;
  name: string;
  phone: string;
  address: string;
  area: string;
  landmark?: string;
  pin: string;
  lat?: number;
  lng?: number;
  is_default: boolean;
  campus_id?: string;
  institution_name?: string;
  created_at: string;
  updated_at: string;
}

export interface Order {
  id: string;
  customer_id: string;
  draft_id?: string;
  purchase_id?: string;
  document: string;
  file_ext: string;
  stored_filename: string;
  pages: number;
  eff_pages: number;
  bw_pages: number;
  color_pages: number;
  copies: number;
  print_type: 'bw' | 'color' | 'mixed';
  sides: 'single' | 'double';
  paper_gsm: '75gsm' | '100gsm' | 'glossy';
  orientation: 'portrait' | 'landscape' | 'auto';
  binding: 'none' | 'staple' | 'spiral' | 'wiro' | 'hardcover';
  notes?: string;
  address_id: string;
  delivery_zone: string;
  delivery_mode: 'address' | 'campus' | 'pickup' | 'express';
  campus_id?: string;
  slot_id?: string;
  delivery_fee: number;
  subtotal: number;
  bulk_discount: number;
  first_print_discount: number;
  pack_discount: number;
  coupon_discount: number;
  referral_discount: number;
  processing_fee: number;
  late_night_fee: number;
  surge_fee: number;
  total: number;
  status: OrderStatus;
  payment_status: PaymentStatus;
  payment_method?: string;
  pack_sub_id?: string;
  pack_restored: boolean;
  print_awaiting_verification: boolean;
  print_agent_active: boolean;
  print_owner?: string;
  print_progress?: number;
  print_stop_requested: boolean;
  shop_id?: string | null;
  token_number?: string | null;
  print_error?: string | null;
  addons_json?: string | null;
  addons_fee?: number;
  priority?: number;
  job_mode?: 'document' | 'id_card' | 'passport' | 'brochures';
  created_at: string;
  updated_at: string;
  printed_at?: string;
}

export type OrderStatus =
  | 'CREATED'
  | 'PAYMENT_PENDING'
  | 'CONFIRMED'
  | 'PRINT_QUEUE'
  | 'PRINTING'
  | 'PRINTED'
  | 'READY_FOR_PICKUP'
  | 'RIDER_ASSIGNED'
  | 'OUT_FOR_DELIVERY'
  | 'DELIVERED'
  | 'CANCELLED'
  | 'PAYMENT_FAILED'
  | 'PRINT_FAILED'
  | 'DELIVERY_FAILED'
  | 'REFUNDED';

export type PaymentStatus = 'pending' | 'paid' | 'demo' | 'refunded' | 'failed';

export interface Purchase {
  id: string;
  customer_id: string;
  status: 'CREATED' | 'CONFIRMED' | 'CANCELLED' | 'REFUNDED';
  payment_status: PaymentStatus;
  payment_method?: string;
  gateway_order_id?: string;
  subtotal: number;
  bulk_discount: number;
  delivery_fee: number;
  total: number;
  address_id: string;
  delivery_slot: string;
  created_at: string;
  updated_at: string;
}

export interface Wallet {
  customer_id: string;
  balance: number;
  updated_at: string;
}

export interface WalletTransaction {
  id: string;
  customer_id: string;
  type: 'topup' | 'payment' | 'refund' | 'bonus' | 'referral' | 'wallet_credit' | 'free_files';
  amount: number;
  balance_after: number;
  order_id?: string;
  purchase_id?: string;
  coupon_code?: string;
  referral_code?: string;
  description: string;
  free_files?: { color: boolean; quantity: number; fulfilled_at?: string };
  created_at: string;
}

export interface Coupon {
  code: string;
  type: 'percent' | 'fixed';
  value: number;
  min_order: number;
  influencer?: string;
  expiry: string;
  active: boolean;
  created_at: string;
}

export interface Pack {
  id: string;
  name: string;
  blurb: string;
  bw: number;
  color: number;
  files: number;
  price: number;
  save: number;
  active: boolean;
  created_at: string;
}

export interface PackSubscription {
  id: string;
  customer_id: string;
  pack_id: string;
  bw_used: number;
  color_used: number;
  files_used: number;
  status: 'active' | 'expired' | 'cancelled';
  starts_at: string;
  ends_at: string;
  created_at: string;
  updated_at: string;
}

export interface Draft {
  id: string;
  customer_id?: string;
  guest?: string;
  document: string;
  stored: string;
  pages: number;
  file_type: 'pdf' | 'image';
  file_ext: string;
  selections?: OrderSelections;
  form?: Record<string, string>;
  contact_form?: ContactForm;
  created_at: string;
  updated_at: string;
}

export interface OrderSelections {
  print_type: 'bw' | 'color' | 'mixed';
  mixed_page_type?: string;
  copies: number;
  sides: 'single' | 'double';
  paper_gsm: '75gsm' | '100gsm' | 'glossy';
  orientation: 'portrait' | 'landscape' | 'auto';
  binding: 'none' | 'staple' | 'spiral' | 'wiro' | 'hardcover';
  notes?: string;
  address_id: string;
  zone: string;
  delivery_point?: { lat: number; lng: number };
  zone_label: string;
  institution_delivery?: boolean;
  institution_name?: string;
  campus_id?: string;
  campus_zone?: string;
  campus_point?: { lat: number; lng: number };
  slot_id?: string;
  delivery_mode?: string;
}

export interface ContactForm {
  name: string;
  email: string;
  phone: string;
  address?: string;
  pin?: string;
  landmark?: string;
  locality_id?: string;
  delivery_lat?: number;
  delivery_lng?: number;
  referral?: string;
}

export interface Review {
  id: string;
  customer_id: string;
  order_id?: string;
  rating: number;
  text: string;
  verified: boolean;
  created_at: string;
}

export interface Settings {
  business_name: string;
  business_phone: string;
  business_email: string;
  business_address: string;
  hours: string;
  order_max_file_mb: number;
  order_max_pages: number;
  order_min_total: number;
  festival_theme?: string;
  campaign: CampaignConfig;
}

export interface PromoUpdateItem {
  id: string;
  badge?: string;
  text: string;
  cta?: string;
  href: string;
  tone?: 'accent' | 'mint' | 'dark';
  enabled: boolean;
}

export interface CampaignConfig {
  wallets: WalletOffer[];
  delivery: DeliveryConfig;
  bonus_validity_days: number;
  show_pages: boolean;
  first_print: { enabled: boolean; pages: number };
  promo_updates?: PromoUpdateItem[];
}

export interface WalletOffer {
  id: string;
  name: string;
  amount: number;
  bonus: number;
  enabled: boolean;
  first_only: boolean;
  free_first_batch: boolean;
  free_batch: boolean;
  member_days: number;
  free_files: number;
  validity_days: number;
  starts_on?: string;
  ends_on?: string;
}

export interface DeliveryConfig {
  enabled: boolean;
  guarantee_enabled: boolean;
  late_credit: number;
  cutoff: string;
  local: Record<string, { enabled: boolean; fee: number; radius_km: number }>;
  slots: DeliverySlot[];
  campuses: Campus[];
}

export interface DeliverySlot {
  id: string;
  name: string;
  start: string;
  end: string;
  cutoff: string;
  enabled: boolean;
  guaranteed: boolean;
}

export interface Campus {
  id: string;
  name: string;
  zone: string;
  address: string;
  pin: string;
  lat: number;
  lng: number;
  enabled: boolean;
}

export interface Pricing {
  bw: number;
  color: number;
  student_bw: number;
  student_color: number;
  print_offers: PrintOffer[];
}

export interface PrintOffer {
  id: string;
  name: string;
  title?: string;
  enabled: boolean;
  type: 'bw' | 'color' | 'both';
  mode?: 'bundle' | 'bogo' | 'rate';
  sides: number;
  price: number;
  repeat: boolean;
  starts_on?: string;
  ends_on?: string;
  note?: string;
}

export interface Notification {
  id: string;
  user_id: string;
  type: string;
  title: string;
  message: string;
  read: boolean;
  data?: Record<string, unknown>;
  created_at: string;
}

// Database helper functions
export async function getUserById(env: DbEnv, id: string): Promise<User | null> {
  const result = await env.DB.prepare('SELECT * FROM users WHERE id = ?').bind(id).first();
  return result as User | null;
}

export async function getUserByEmail(env: DbEnv, email: string): Promise<User | null> {
  const result = await env.DB.prepare('SELECT * FROM users WHERE email = ?').bind(email.toLowerCase()).first();
  return result as User | null;
}

export async function getUserByGoogleId(env: DbEnv, googleId: string): Promise<User | null> {
  const result = await env.DB.prepare('SELECT * FROM users WHERE google_id = ?').bind(googleId).first();
  return result as User | null;
}

export async function getUserByReferralCode(env: DbEnv, code: string): Promise<User | null> {
  const result = await env.DB.prepare('SELECT * FROM users WHERE referral_code = ?').bind(code.toUpperCase()).first();
  return result as User | null;
}

export async function createUser(env: DbEnv, user: Omit<User, 'created_at' | 'updated_at'>): Promise<User> {
  const now = new Date().toISOString();
  await env.DB.prepare(
    `INSERT INTO users (id, email, name, password_hash, phone, role, student, google_id, referral_code, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).bind(
    user.id, user.email, user.name, user.password_hash || null,
    user.phone || null, user.role, user.student ? 1 : 0,
    user.google_id || null, user.referral_code || null,
    now, now
  ).run();

  return { ...user, created_at: now, updated_at: now };
}

const USER_UPDATABLE_COLS = new Set(['name', 'phone', 'google_id', 'student', 'marketing_opt_in']);
const ADDRESS_UPDATABLE_COLS = new Set(['label', 'name', 'phone', 'address', 'area', 'landmark', 'pin', 'lat', 'lng', 'is_default', 'campus_id', 'institution_name']);
const ORDER_UPDATABLE_COLS = new Set(['status', 'payment_status', 'payment_method', 'notes', 'pack_restored', 'print_awaiting_verification', 'print_agent_active', 'print_owner', 'print_progress', 'print_stop_requested', 'printed_at', 'shop_id', 'token_number', 'print_error']);
const DRAFT_UPDATABLE_COLS = new Set(['customer_id', 'document', 'stored', 'pages', 'file_type', 'file_ext', 'selections', 'form', 'contact_form']);
const SETTINGS_UPDATABLE_COLS = new Set(['business_name', 'business_phone', 'business_email', 'business_address', 'hours', 'order_max_file_mb', 'order_max_pages', 'order_min_total', 'festival_theme', 'campaign']);
const PRICING_UPDATABLE_COLS = new Set(['bw', 'color', 'student_bw', 'student_color', 'print_offers']);

export async function updateUser(env: DbEnv, id: string, updates: Partial<User>): Promise<void> {
  const fields = Object.keys(updates).filter(k => USER_UPDATABLE_COLS.has(k));
  if (fields.length === 0) return;

  const setClause = fields.map(f => `${f} = ?`).join(', ');
  const values = fields.map(f => {
    const val = (updates as any)[f];
    return typeof val === 'boolean' ? (val ? 1 : 0) : val;
  });
  values.push(new Date().toISOString());
  values.push(id);

  await env.DB.prepare(`UPDATE users SET ${setClause}, updated_at = ? WHERE id = ? AND is_deleted = 0`).bind(...values).run();
}

export async function softDeleteUser(env: DbEnv, id: string): Promise<void> {
  const now = new Date().toISOString();
  await env.DB.prepare(
    `UPDATE users SET is_deleted = 1, deleted_at = ?, marketing_opt_in = 0, updated_at = ? WHERE id = ?`
  ).bind(now, now, id).run();
}

export async function recordConsentAudit(
  env: DbEnv,
  entry: {
    user_id?: string | null;
    guest_id?: string | null;
    consent_type: 'checkout_terms' | 'signup_dpdp' | 'marketing_opt_in' | 'marketing_opt_out' | 'cookie_preferences' | 'cod_confirmation' | 'account_erasure_request';
    policy_version: string;
    accepted: boolean;
    ip_address?: string | null;
    user_agent?: string | null;
    metadata?: Record<string, unknown>;
  }
): Promise<string> {
  const id = `CNS-${crypto.randomUUID().slice(0, 12)}`;
  const now = new Date().toISOString();
  await env.DB.prepare(
    `INSERT INTO consent_audit_log (id, user_id, guest_id, consent_type, policy_version, accepted, ip_address, user_agent, metadata, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).bind(
    id,
    entry.user_id || null,
    entry.guest_id || null,
    entry.consent_type,
    entry.policy_version,
    entry.accepted ? 1 : 0,
    entry.ip_address || null,
    entry.user_agent?.slice(0, 250) || null,
    entry.metadata ? JSON.stringify(entry.metadata) : null,
    now
  ).run();
  return id;
}

export async function getAddressesByCustomer(env: DbEnv, customerId: string): Promise<Address[]> {
  const result = await env.DB.prepare('SELECT * FROM addresses WHERE customer_id = ? ORDER BY is_default DESC, created_at DESC').bind(customerId).all();
  return (result.results || []) as Address[];
}

export async function getDefaultAddress(env: DbEnv, customerId: string): Promise<Address | null> {
  const result = await env.DB.prepare('SELECT * FROM addresses WHERE customer_id = ? AND is_default = 1 LIMIT 1').bind(customerId).first();
  return result as Address | null;
}

export async function createAddress(env: DbEnv, address: Omit<Address, 'created_at' | 'updated_at'>): Promise<Address> {
  const now = new Date().toISOString();
  await env.DB.prepare(
    `INSERT INTO addresses (id, customer_id, label, name, phone, address, area, landmark, pin, lat, lng, is_default, campus_id, institution_name, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).bind(
    address.id, address.customer_id, address.label, address.name, address.phone,
    address.address, address.area, address.landmark || null, address.pin,
    address.lat || null, address.lng || null, address.is_default ? 1 : 0,
    address.campus_id || null, address.institution_name || null,
    now, now
  ).run();

  return { ...address, created_at: now, updated_at: now };
}

export async function updateAddress(env: DbEnv, id: string, customerId: string, updates: Partial<Address>): Promise<void> {
  const fields = Object.keys(updates).filter(k => ADDRESS_UPDATABLE_COLS.has(k));
  if (fields.length === 0) return;

  const setClause = fields.map(f => `${f} = ?`).join(', ');
  const values = fields.map(f => {
    const val = (updates as any)[f];
    return typeof val === 'boolean' ? (val ? 1 : 0) : val;
  });
  values.push(new Date().toISOString());
  values.push(id);
  values.push(customerId);

  await env.DB.prepare(`UPDATE addresses SET ${setClause}, updated_at = ? WHERE id = ? AND customer_id = ?`).bind(...values).run();
}

export async function setDefaultAddress(env: DbEnv, customerId: string, addressId: string): Promise<void> {
  await env.DB.prepare('UPDATE addresses SET is_default = 0 WHERE customer_id = ?').bind(customerId).run();
  await env.DB.prepare('UPDATE addresses SET is_default = 1, updated_at = ? WHERE id = ? AND customer_id = ?')
    .bind(new Date().toISOString(), addressId, customerId).run();
}

export async function getOrdersByCustomer(env: DbEnv, customerId: string, limit = 50): Promise<Order[]> {
  const result = await env.DB.prepare(
    'SELECT * FROM orders WHERE customer_id = ? ORDER BY created_at DESC LIMIT ?'
  ).bind(customerId, limit).all();
  return (result.results || []) as Order[];
}

export async function getOrderById(env: DbEnv, id: string): Promise<Order | null> {
  const result = await env.DB.prepare('SELECT * FROM orders WHERE id = ?').bind(id).first();
  return result as Order | null;
}

export async function getOrderByIdempotencyKey(env: DbEnv, key: string): Promise<Order | null> {
  const result = await env.DB.prepare('SELECT * FROM orders WHERE idempotency_key = ? LIMIT 1').bind(key).first();
  return result as Order | null;
}

export async function createOrder(env: DbEnv, order: Omit<Order, 'created_at' | 'updated_at'>): Promise<Order> {
  const now = new Date().toISOString();
  await env.DB.prepare(
    `INSERT INTO orders (
      id, customer_id, draft_id, purchase_id, document, file_ext, stored_filename,
      pages, eff_pages, bw_pages, color_pages, copies, print_type, sides,
      paper_gsm, orientation, binding, notes, address_id, delivery_zone,
      delivery_mode, campus_id, slot_id, delivery_fee, subtotal, bulk_discount,
      first_print_discount, pack_discount, coupon_discount, referral_discount,
      processing_fee, late_night_fee, surge_fee, total, status, payment_status,
      payment_method, pack_sub_id, pack_restored, print_awaiting_verification,
      print_agent_active, print_owner, print_progress, print_stop_requested,
      shop_id, token_number, print_error,
      addons_json, addons_fee, priority, job_mode,
      created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).bind(
    order.id, order.customer_id, order.draft_id || null, order.purchase_id || null,
    order.document, order.file_ext, order.stored_filename,
    order.pages, order.eff_pages, order.bw_pages, order.color_pages,
    order.copies, order.print_type, order.sides, order.paper_gsm,
    order.orientation, order.binding, order.notes || null, order.address_id,
    order.delivery_zone, order.delivery_mode, order.campus_id || null,
    order.slot_id || null, order.delivery_fee, order.subtotal, order.bulk_discount,
    order.first_print_discount, order.pack_discount, order.coupon_discount,
    order.referral_discount, order.processing_fee, order.late_night_fee,
    order.surge_fee, order.total, order.status, order.payment_status,
    order.payment_method || null, order.pack_sub_id || null, order.pack_restored ? 1 : 0,
    order.print_awaiting_verification ? 1 : 0, order.print_agent_active ? 1 : 0,
    order.print_owner || null, order.print_progress || null,
    order.print_stop_requested ? 1 : 0,
    order.shop_id || null, order.token_number || null, order.print_error || null,
    order.addons_json || null, Number(order.addons_fee || 0), Number(order.priority || 0), order.job_mode || 'document',
    now, now
  ).run();

  return { ...order, created_at: now, updated_at: now };
}

export async function updateOrder(env: DbEnv, id: string, updates: Partial<Order>): Promise<void> {
  const fields = Object.keys(updates).filter(k => ORDER_UPDATABLE_COLS.has(k));
  if (fields.length === 0) return;

  const setClause = fields.map(f => `${f} = ?`).join(', ');
  const values = fields.map(f => {
    const val = (updates as any)[f];
    return typeof val === 'boolean' ? (val ? 1 : 0) : val;
  });
  values.push(new Date().toISOString());
  values.push(id);

  await env.DB.prepare(`UPDATE orders SET ${setClause}, updated_at = ? WHERE id = ?`).bind(...values).run();

  if (updates.status === 'DELIVERED') {
    const { processReferralOnOrderDelivered } = await import('../referrals');
    await processReferralOnOrderDelivered(env, id).catch(() => null);
  }
}

export async function getDraftById(env: DbEnv, id: string): Promise<Draft | null> {
  const result = await env.DB.prepare('SELECT * FROM drafts WHERE id = ?').bind(id).first();
  if (!result) return null;

  const draft = result as any;
  return {
    ...draft,
    selections: draft.selections ? JSON.parse(draft.selections) : undefined,
    form: draft.form ? JSON.parse(draft.form) : undefined,
    contact_form: draft.contact_form ? JSON.parse(draft.contact_form) : undefined,
  };
}

export async function createDraft(env: DbEnv, draft: Omit<Draft, 'created_at' | 'updated_at'>): Promise<Draft> {
  const now = new Date().toISOString();
  await env.DB.prepare(
    `INSERT INTO drafts (id, customer_id, guest, document, stored, pages, file_type, file_ext, selections, form, contact_form, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).bind(
    draft.id, draft.customer_id || null, draft.guest || null,
    draft.document, draft.stored, draft.pages, draft.file_type, draft.file_ext,
    draft.selections ? JSON.stringify(draft.selections) : null,
    draft.form ? JSON.stringify(draft.form) : null,
    draft.contact_form ? JSON.stringify(draft.contact_form) : null,
    now, now
  ).run();

  return { ...draft, created_at: now, updated_at: now };
}

export async function updateDraft(env: DbEnv, id: string, updates: Partial<Draft>): Promise<void> {
  const fields = Object.keys(updates).filter(k => DRAFT_UPDATABLE_COLS.has(k));
  if (fields.length === 0) return;

  const setClause = fields.map(f => `${f} = ?`).join(', ');
  const values = fields.map(f => {
    const val = (updates as any)[f];
    if (['selections', 'form', 'contact_form'].includes(f)) {
      return val ? JSON.stringify(val) : null;
    }
    return val;
  });
  values.push(new Date().toISOString());
  values.push(id);

  await env.DB.prepare(`UPDATE drafts SET ${setClause}, updated_at = ? WHERE id = ?`).bind(...values).run();
}

export async function deleteDraft(env: DbEnv, id: string): Promise<void> {
  await env.DB.prepare('DELETE FROM drafts WHERE id = ?').bind(id).run();
}

export function getDefaultPromoUpdates(): PromoUpdateItem[] {
  return [
    {
      id: 'promo-bogo-dec20',
      badge: 'Till 20 Dec',
      text: 'B&W Print 1 Get 1 Free — 2 B&W sides for ₹3 (no wallet recharge needed)',
      cta: 'Print now',
      href: '/order',
      tone: 'accent',
      enabled: true,
    },
    {
      id: 'promo-refer-earn',
      badge: 'Refer & Earn',
      text: 'Invite friends: they get ₹15 on ₹99+ top-up & you unlock up to ₹60 over delivered orders',
      cta: 'Invite & track',
      href: '/refer-and-earn',
      tone: 'mint',
      enabled: true,
    },
    {
      id: 'promo-same-day',
      badge: '24x7 Delivery',
      text: 'Same-Day Delivery from ₹15 Vapi / ₹25 Daman · 15-45 min express available',
      cta: 'View rates',
      href: '/printing-prices',
      tone: 'dark',
      enabled: true,
    },
  ];
}

export async function getSettings(env: DbEnv): Promise<Settings> {
  const result = await env.DB.prepare('SELECT * FROM settings WHERE id = 1').bind().first();
  if (!result) {
    return getDefaultSettings();
  }
  const settings = result as any;
  const parsedCampaign = settings.campaign ? JSON.parse(settings.campaign) : getDefaultCampaign();
  if (!Array.isArray(parsedCampaign.promo_updates)) {
    parsedCampaign.promo_updates = getDefaultPromoUpdates();
  }
  return {
    ...settings,
    campaign: parsedCampaign,
  };
}

export async function updateSettings(env: DbEnv, settings: Partial<Settings>): Promise<void> {
  const current = await getSettings(env);
  const merged = { ...current, ...settings };
  const now = new Date().toISOString();

  await env.DB.prepare(
    `INSERT INTO settings (
      id, business_name, business_phone, business_email, business_address,
      hours, order_max_file_mb, order_max_pages, order_min_total,
      festival_theme, campaign, created_at, updated_at
    ) VALUES (1, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      business_name = excluded.business_name,
      business_phone = excluded.business_phone,
      business_email = excluded.business_email,
      business_address = excluded.business_address,
      hours = excluded.hours,
      order_max_file_mb = excluded.order_max_file_mb,
      order_max_pages = excluded.order_max_pages,
      order_min_total = excluded.order_min_total,
      festival_theme = excluded.festival_theme,
      campaign = excluded.campaign,
      updated_at = excluded.updated_at`
  ).bind(
    merged.business_name,
    merged.business_phone || '',
    merged.business_email || '',
    merged.business_address || '',
    merged.hours || '',
    merged.order_max_file_mb,
    merged.order_max_pages,
    merged.order_min_total,
    merged.festival_theme || null,
    JSON.stringify(merged.campaign || getDefaultCampaign()),
    now,
    now
  ).run();
}

function getDefaultSettings(): Settings {
  return {
    business_name: 'PrintKarr',
    business_phone: '+91 90167 03180',
    business_email: 'team@printkarr.in',
    business_address: 'Vapi, Gujarat, India - 396191',
    hours: 'Mon-Sat 9:00 AM - 9:00 PM',
    order_max_file_mb: 20,
    order_max_pages: 1000,
    order_min_total: 0,
    campaign: getDefaultCampaign(),
  };
}

function getDefaultCampaign(): CampaignConfig {
  return {
    wallets: [
      { id: 'w1', name: 'Starter', amount: 49, bonus: 10, enabled: true, first_only: true, free_first_batch: true, free_batch: false, member_days: 90, free_files: 0, validity_days: 90 },
      { id: 'w2', name: 'Regular', amount: 99, bonus: 11, enabled: true, first_only: false, free_first_batch: false, free_batch: false, member_days: 90, free_files: 0, validity_days: 90 },
      { id: 'w3', name: 'Popular', amount: 199, bonus: 26, enabled: true, first_only: false, free_first_batch: false, free_batch: false, member_days: 90, free_files: 0, validity_days: 90 },
      { id: 'w4', name: 'Pro', amount: 499, bonus: 76, enabled: true, first_only: false, free_first_batch: false, free_batch: true, member_days: 90, free_files: 2, validity_days: 90 },
      { id: 'w5', name: 'Max', amount: 799, bonus: 151, enabled: true, first_only: false, free_first_batch: false, free_batch: true, member_days: 90, free_files: 5, validity_days: 90 },
    ],
    delivery: {
      enabled: true,
      guarantee_enabled: true,
      late_credit: 20,
      cutoff: '01:00',
      local: {
        vapi: { enabled: true, fee: 0, radius_km: 15 },
        daman: { enabled: true, fee: 0, radius_km: 15 },
      },
      slots: [
        { id: 'morning', name: 'Morning', start: '09:00', end: '11:00', cutoff: '01:00', enabled: true, guaranteed: true },
        { id: 'afternoon', name: 'Afternoon', start: '13:00', end: '15:00', cutoff: '11:00', enabled: true, guaranteed: true },
      ],
      campuses: [],
    },
    bonus_validity_days: 90,
    show_pages: true,
    first_print: { enabled: true, pages: 50 },
    promo_updates: getDefaultPromoUpdates(),
  };
}

export async function getPricing(env: DbEnv): Promise<Pricing> {
  const result = await env.DB.prepare('SELECT * FROM pricing WHERE id = 1').bind().first();
  if (!result) {
    return { bw: 3, color: 6, student_bw: 2.0, student_color: 4.5, print_offers: [] };
  }
  const pricing = result as any;
  const rawOffers = pricing.print_offers ? JSON.parse(pricing.print_offers) : [];
  const print_offers = Array.isArray(rawOffers)
    ? rawOffers.map((o: any) => ({
        ...o,
        name: String(o?.name || o?.title || ''),
        title: String(o?.title || o?.name || ''),
        repeat: o?.repeat !== undefined ? Boolean(o.repeat) : o?.mode === 'bogo',
      }))
    : [];
  return {
    ...pricing,
    print_offers,
  };
}

export async function updatePricing(env: DbEnv, pricing: Partial<Pricing>): Promise<void> {
  const current = await getPricing(env);
  const merged = { ...current, ...pricing };
  const now = new Date().toISOString();

  await env.DB.prepare(
    `INSERT INTO pricing (id, bw, color, student_bw, student_color, print_offers, created_at, updated_at)
     VALUES (1, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET
       bw = excluded.bw,
       color = excluded.color,
       student_bw = excluded.student_bw,
       student_color = excluded.student_color,
       print_offers = excluded.print_offers,
       updated_at = excluded.updated_at`
  ).bind(
    merged.bw,
    merged.color,
    merged.student_bw,
    merged.student_color,
    JSON.stringify(merged.print_offers || []),
    now,
    now
  ).run();
}

// Wallet functions
export async function getWallet(env: DbEnv, customerId: string): Promise<Wallet | null> {
  const result = await env.DB.prepare('SELECT * FROM wallets WHERE customer_id = ?').bind(customerId).first();
  return result as Wallet | null;
}

export async function createWallet(env: DbEnv, customerId: string): Promise<Wallet> {
  const now = new Date().toISOString();
  await env.DB.prepare('INSERT OR IGNORE INTO wallets (customer_id, balance, updated_at) VALUES (?, 0, ?)').bind(customerId, now).run();
  return (await getWallet(env, customerId)) || { customer_id: customerId, balance: 0, updated_at: now };
}

/** Resolve or optionally provision a customer record + wallet from a 10-digit Indian mobile number. */
export async function resolveMobileCustomer(
  env: DbEnv,
  rawPhone: string,
  name?: string,
  createIfMissing = false,
  mobileProvisionedOnly = false
): Promise<User | null> {
  const digits = String(rawPhone || '').replace(/\D/g, '');
  if (digits.length < 10) return null;
  const phone10 = digits.slice(-10);
  if (!/^[6-9]\d{9}$/.test(phone10)) return null;

  const extraFilter = mobileProvisionedOnly
    ? ` AND password_hash IS NULL AND google_id IS NULL AND email LIKE 'mobile_%@printkarr.in'`
    : '';

  const existing = await env.DB.prepare(
    `SELECT * FROM users
     WHERE is_deleted = 0 AND role = 'customer'${extraFilter}
       AND REPLACE(REPLACE(REPLACE(COALESCE(phone, ''), ' ', ''), '-', ''), '+', '') LIKE ?
     ORDER BY created_at DESC LIMIT 1`
  )
    .bind(`%${phone10}`)
    .first<User>();

  if (existing) {
    await createWallet(env, existing.id);
    return existing;
  }

  if (!createIfMissing) return null;

  const now = new Date().toISOString();
  const id = `USR-M-${phone10}`;
  const cleanName = (name || 'PrintKarr Customer').trim().slice(0, 80) || 'PrintKarr Customer';
  await env.DB.prepare(
    `INSERT OR IGNORE INTO users (id, email, name, phone, role, student, created_at, updated_at)
     VALUES (?, ?, ?, ?, 'customer', 0, ?, ?)`
  )
    .bind(id, `mobile_${phone10}@printkarr.in`, cleanName, phone10, now, now)
    .run();

  await createWallet(env, id);
  return getUserById(env, id);
}

export async function updateWalletBalance(env: DbEnv, customerId: string, amount: number): Promise<boolean> {
  const now = new Date().toISOString();
  // Atomic balance check prevents negative wallet balance under concurrent debits
  const res = amount < 0
    ? await env.DB.prepare('UPDATE wallets SET balance = balance + ?, updated_at = ? WHERE customer_id = ? AND balance + ? >= 0')
        .bind(amount, now, customerId, amount).run()
    : await env.DB.prepare('UPDATE wallets SET balance = balance + ?, updated_at = ? WHERE customer_id = ?')
        .bind(amount, now, customerId).run();
  return (res.meta?.changes ?? 0) > 0;
}

export async function createWalletTransaction(env: DbEnv, tx: Omit<WalletTransaction, 'id' | 'created_at'>): Promise<WalletTransaction> {
  const now = new Date().toISOString();
  const id = 'WTX-' + crypto.randomUUID().slice(0, 12);
  await env.DB.prepare(
    `INSERT INTO wallet_transactions (id, customer_id, type, amount, balance_after, order_id, purchase_id, coupon_code, referral_code, description, free_files, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).bind(
    id, tx.customer_id, tx.type, tx.amount, tx.balance_after,
    tx.order_id || null, tx.purchase_id || null, tx.coupon_code || null,
    tx.referral_code || null, tx.description,
    tx.free_files ? JSON.stringify(tx.free_files) : null,
    now
  ).run();

  return { ...tx, id, created_at: now };
}

// Notification functions
export async function createNotification(env: DbEnv, notification: Omit<Notification, 'id' | 'created_at'>): Promise<Notification> {
  const now = new Date().toISOString();
  const id = 'NOT-' + crypto.randomUUID().slice(0, 12);
  await env.DB.prepare(
    `INSERT INTO notifications (id, user_id, type, title, message, read, data, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  ).bind(id, notification.user_id, notification.type, notification.title, notification.message, notification.read ? 1 : 0, notification.data ? JSON.stringify(notification.data) : null, now).run();

  return { ...notification, id, created_at: now };
}

export async function getNotifications(env: DbEnv, userId: string, limit = 50): Promise<Notification[]> {
  const result = await env.DB.prepare('SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT ?').bind(userId, limit).all();
  return (result.results || []).map(n => ({
    ...n,
    read: !!n.read,
    data: n.data ? JSON.parse(n.data as string) : undefined,
  })) as Notification[];
}

export async function markNotificationRead(env: DbEnv, id: string, userId: string): Promise<void> {
  await env.DB.prepare('UPDATE notifications SET read = 1 WHERE id = ? AND user_id = ?').bind(id, userId).run();
}

export async function markAllNotificationsRead(env: DbEnv, userId: string): Promise<void> {
  await env.DB.prepare('UPDATE notifications SET read = 1 WHERE user_id = ?').bind(userId).run();
}