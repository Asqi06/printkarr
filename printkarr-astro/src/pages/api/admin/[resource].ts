import type { APIRoute } from 'astro';
import { env as cfEnv } from 'cloudflare:workers';
import {
  createOrder,
  createUser,
  createWallet,
  createWalletTransaction,
  getOrderById,
  getPricing,
  getSettings,
  getUserByEmail,
  getWallet,
  updateOrder,
  updatePricing,
  updateSettings,
  updateUser,
  updateWalletBalance,
  type DbEnv,
  type OrderStatus,
  type PaymentStatus,
  type PrintOffer,
  type WalletOffer,
} from '../../../lib/db';
import { canTransitionOrderStatus } from '../../../lib/compliance';
import { hashPassword, validatePassword } from '../../../lib/auth/password';
import { getAllowedAdminEmail, isAllowedAdminEmail } from '../../../lib/auth/admin';
import { isLocalDevOrigin } from '../../../lib/auth/session';
import { purgeOrderFilesAfterPrint, PURGE_TRIGGER_STATUSES } from '../../../lib/privacy/purge-files';

export const prerender = false;

const JSON_HEADERS = { 'Content-Type': 'application/json' };
const ALLOWED_ORDER_STATUSES = new Set([
  'CREATED', 'PAYMENT_PENDING', 'CONFIRMED', 'PRINT_QUEUE', 'PRINTING',
  'PRINTED', 'READY_FOR_PICKUP', 'RIDER_ASSIGNED', 'OUT_FOR_DELIVERY',
  'DELIVERED', 'CANCELLED', 'PAYMENT_FAILED', 'PRINT_FAILED',
  'DELIVERY_FAILED', 'REFUNDED',
]);
const ALLOWED_PAYMENT_STATUSES = new Set(['pending', 'paid', 'demo', 'refunded', 'failed']);
const ALLOWED_ROLES = new Set(['customer', 'admin', 'rider']);
const ALLOWED_PRINT_TYPES = new Set(['bw', 'color', 'mixed']);
const ALLOWED_SIDES = new Set(['single', 'double']);
const ALLOWED_GSM = new Set(['75gsm', '100gsm', 'glossy']);
const ALLOWED_BINDING = new Set(['none', 'staple', 'spiral', 'wiro', 'hardcover']);

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: JSON_HEADERS });
}

function num(v: unknown, min: number, max: number): number | null {
  const n = typeof v === 'number' ? v : Number(v);
  if (!Number.isFinite(n) || n < min || n > max) return null;
  return n;
}

function str(v: unknown, maxLen = 200): string {
  return typeof v === 'string' ? v.trim().slice(0, maxLen) : '';
}

function sanitizePromoHref(raw: unknown): string {
  const s = typeof raw === 'string' ? raw.trim() : '';
  if (!s.startsWith('/') || s.startsWith('//')) return '/order';
  return s.slice(0, 140);
}

async function ensureWalkInEntities(env: DbEnv): Promise<{ customerId: string; addressId: string }> {
  const now = new Date().toISOString();
  const customerId = 'USR-WALKIN';
  const addressId = 'ADR-WALKIN';
  await env.DB.prepare(
    `INSERT OR IGNORE INTO users (id, email, name, role, student, created_at, updated_at)
     VALUES (?, 'walkin@printkarr.in', 'Walk-in Desk Customer', 'customer', 0, ?, ?)`
  ).bind(customerId, now, now).run();
  await env.DB.prepare(
    `INSERT OR IGNORE INTO addresses (id, customer_id, label, name, phone, address, area, pin, is_default, created_at, updated_at)
     VALUES (?, ?, 'Counter Pickup', 'Walk-in Desk', '+919016703180', 'PrintKarr Vapi Print Desk', 'Vapi', '396191', 1, ?, ?)`
  ).bind(addressId, customerId, now, now).run();
  return { customerId, addressId };
}

const handle: APIRoute = async ({ params, request, locals, url }) => {
  const env = cfEnv as unknown as DbEnv & Record<string, any>;
  if (!locals.user || locals.user.role !== 'admin' || (!isLocalDevOrigin(url) && !isAllowedAdminEmail(locals.user.email, env))) {
    return json({ error: 'Forbidden' }, 403);
  }
  if (!env?.DB) {
    return json({ error: 'Database not bound' }, 503);
  }

  const resource = params.resource;
  const method = request.method.toUpperCase();
  let body: Record<string, any> = {};
  try {
    body = await request.json();
  } catch {
    return json({ error: 'Invalid JSON body' }, 400);
  }

  try {
    // 0. SHOP OPEN / BUSY / CLOSED SWITCH (PRD §12 & §15)
    if (resource === 'shop-status' && method === 'PUT') {
      const status = ['open', 'busy', 'closed'].includes(String(body.status)) ? String(body.status) : 'open';
      await env.DB.prepare(
        `INSERT INTO settings (key, value, updated_at) VALUES ('shop_status', ?, ?)
         ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`
      )
        .bind(JSON.stringify(status), new Date().toISOString())
        .run();
      return json({ ok: true, status });
    }

    // 1. LIVE PRICING & PRINT OFFERS (PUT)
    if (resource === 'pricing' && method === 'PUT') {
      const current = await getPricing(env);
      const bw = body.bw !== undefined ? num(body.bw, 0.25, 500) : current.bw;
      const color = body.color !== undefined ? num(body.color, 0.25, 500) : current.color;
      const student_bw = body.student_bw !== undefined ? num(body.student_bw, 0.25, 500) : current.student_bw;
      const student_color = body.student_color !== undefined ? num(body.student_color, 0.25, 500) : current.student_color;
      if (bw === null || color === null || student_bw === null || student_color === null) {
        return json({ error: 'All rates must be valid numbers between ₹0.25 and ₹500.' }, 400);
      }

      let print_offers: PrintOffer[] = current.print_offers || [];
      if (Array.isArray(body.print_offers)) {
        print_offers = body.print_offers
          .slice(0, 30)
          .map((o: any, idx: number): PrintOffer | null => {
            const sides = Math.round(Number(o?.sides || 0));
            const price = Number(o?.price || 0);
            const title = str(o?.title || o?.name, 80);
            if (!title || sides < 1 || price <= 0) return null;
            return {
              id: str(o?.id, 32) || `po-${idx + 1}`,
              name: title,
              title,
              type: o?.type === 'bw' || o?.type === 'color' ? o.type : 'both',
              mode: o?.mode === 'bogo' || o?.mode === 'bundle' || o?.mode === 'rate' ? o.mode : undefined,
              sides,
              price,
              repeat: o?.repeat !== undefined ? Boolean(o.repeat) : o?.mode === 'bogo',
              enabled: o?.enabled !== false,
              starts_on: str(o?.starts_on, 20) || undefined,
              ends_on: str(o?.ends_on, 20) || undefined,
              note: str(o?.note, 160) || undefined,
            };
          })
          .filter(Boolean) as PrintOffer[];
      }

      await updatePricing(env, { bw, color, student_bw, student_color, print_offers });
      return json({ ok: true, pricing: { bw, color, student_bw, student_color, print_offers } });
    }

    // 2. STORE SETTINGS & FESTIVAL THEME (PUT)
    if (resource === 'settings' && method === 'PUT') {
      const current = await getSettings(env);
      const business_name = body.business_name !== undefined ? str(body.business_name, 100) : current.business_name;
      const business_phone = body.business_phone !== undefined ? str(body.business_phone, 32) : current.business_phone;
      const business_email = body.business_email !== undefined ? str(body.business_email, 120) : current.business_email;
      const business_address = body.business_address !== undefined ? str(body.business_address, 240) : current.business_address;
      const hours = body.hours !== undefined ? str(body.hours, 100) : current.hours;
      const order_max_file_mb = body.order_max_file_mb !== undefined ? num(body.order_max_file_mb, 1, 200) : current.order_max_file_mb;
      const order_max_pages = body.order_max_pages !== undefined ? num(body.order_max_pages, 1, 5000) : current.order_max_pages;
      const order_min_total = body.order_min_total !== undefined ? num(body.order_min_total, 0, 10000) : current.order_min_total;
      const festival_theme = body.festival_theme !== undefined ? (str(body.festival_theme, 160) || undefined) : current.festival_theme;
      if (!business_name || order_max_file_mb === null || order_max_pages === null || order_min_total === null) {
        return json({ error: 'Invalid store settings values.' }, 400);
      }
      await updateSettings(env, {
        business_name,
        business_phone,
        business_email,
        business_address,
        hours,
        order_max_file_mb: Math.round(order_max_file_mb),
        order_max_pages: Math.round(order_max_pages),
        order_min_total,
        festival_theme,
      });
      return json({ ok: true });
    }

    // 2B. CAMPAIGN CONFIG: WALLET PACKS, FIRST PRINT & DELIVERY SLOTS/ZONES/CAMPUSES (PUT)
    if (resource === 'campaign' && method === 'PUT') {
      const current = await getSettings(env);
      const nextCampaign = { ...current.campaign };

      if (Array.isArray(body.wallets)) {
        nextCampaign.wallets = body.wallets
          .slice(0, 20)
          .map((w: any, idx: number): WalletOffer | null => {
            const name = str(w?.name, 40);
            const amount = Number(w?.amount || 0);
            const bonus = Math.max(0, Number(w?.bonus || 0));
            const validity_days = Math.max(1, Math.round(Number(w?.validity_days || 90)));
            const free_files = Math.max(0, Math.round(Number(w?.free_files || 0)));
            if (!name || !Number.isFinite(amount) || amount < 10 || amount > 50000) return null;
            return {
              id: str(w?.id, 24) || `w${idx + 1}`,
              name,
              amount,
              bonus,
              enabled: w?.enabled !== false,
              first_only: Boolean(w?.first_only),
              free_first_batch: Boolean(w?.free_first_batch),
              free_batch: Boolean(w?.free_batch),
              member_days: Math.max(1, Math.round(Number(w?.member_days || validity_days))),
              free_files,
              validity_days,
            };
          })
          .filter(Boolean) as WalletOffer[];
      }

      if (body.bonus_validity_days !== undefined) {
        const d = num(body.bonus_validity_days, 1, 730);
        if (d !== null) nextCampaign.bonus_validity_days = Math.round(d);
      }
      if (body.show_pages !== undefined) {
        nextCampaign.show_pages = Boolean(body.show_pages);
      }
      if (body.first_print && typeof body.first_print === 'object') {
        const fpPages = num(body.first_print.pages ?? nextCampaign.first_print?.pages ?? 50, 0, 5000);
        nextCampaign.first_print = {
          enabled: Boolean(body.first_print.enabled),
          pages: fpPages !== null ? Math.round(fpPages) : 50,
        };
      }
      if (Array.isArray(body.promo_updates)) {
        nextCampaign.promo_updates = body.promo_updates
          .slice(0, 8)
          .map((u: any, idx: number) => {
            const text = str(u?.text, 140);
            if (!text) return null;
            return {
              id: str(u?.id, 32) || `promo-${idx + 1}`,
              badge: str(u?.badge, 24) || undefined,
              text,
              cta: str(u?.cta, 24) || undefined,
              href: sanitizePromoHref(u?.href),
              tone: u?.tone === 'mint' || u?.tone === 'dark' ? u.tone : 'accent',
              enabled: u?.enabled !== false,
            };
          })
          .filter(Boolean) as any[];
      }

      if (body.delivery && typeof body.delivery === 'object') {
        const d = body.delivery;
        const curDel = nextCampaign.delivery;
        const localNext: Record<string, { enabled: boolean; fee: number; radius_km: number }> = { ...(curDel.local || {}) };
        if (d.local && typeof d.local === 'object') {
          for (const [k, v] of Object.entries<any>(d.local)) {
            const zoneKey = str(k, 32).toLowerCase();
            if (!zoneKey) continue;
            localNext[zoneKey] = {
              enabled: v?.enabled !== false,
              fee: Math.max(0, Number(v?.fee || 0)),
              radius_km: Math.max(1, Number(v?.radius_km || 15)),
            };
          }
        }
        nextCampaign.delivery = {
          enabled: d.enabled !== undefined ? Boolean(d.enabled) : curDel.enabled,
          guarantee_enabled: d.guarantee_enabled !== undefined ? Boolean(d.guarantee_enabled) : curDel.guarantee_enabled,
          late_credit: d.late_credit !== undefined ? Math.max(0, Number(d.late_credit || 0)) : curDel.late_credit,
          cutoff: str(d.cutoff, 16) || curDel.cutoff,
          local: localNext,
          slots: Array.isArray(d.slots)
            ? d.slots
                .slice(0, 20)
                .map((s: any, i: number) => ({
                  id: str(s?.id, 32) || `slot-${i + 1}`,
                  name: str(s?.name, 60) || `Slot ${i + 1}`,
                  start: str(s?.start, 16) || '09:00',
                  end: str(s?.end, 16) || '11:00',
                  cutoff: str(s?.cutoff, 16) || '08:00',
                  enabled: s?.enabled !== false,
                  guaranteed: Boolean(s?.guaranteed),
                }))
            : curDel.slots,
          campuses: Array.isArray(d.campuses)
            ? d.campuses
                .slice(0, 40)
                .map((c: any, i: number) => ({
                  id: str(c?.id, 32) || `cmp-${i + 1}`,
                  name: str(c?.name, 80) || `Campus ${i + 1}`,
                  zone: str(c?.zone, 32) || 'vapi',
                  address: str(c?.address, 200),
                  pin: str(c?.pin, 10) || '396191',
                  lat: Number(c?.lat || 20.3872),
                  lng: Number(c?.lng || 72.8885),
                  enabled: c?.enabled !== false,
                }))
            : curDel.campuses,
        };
      }

      await updateSettings(env, { campaign: nextCampaign });
      return json({ ok: true, campaign: nextCampaign });
    }

    // 3. COUPONS (POST / PUT / DELETE)
    if (resource === 'coupons') {
      const code = str(body.code, 24).toUpperCase();
      if (!/^[A-Z0-9_-]{3,24}$/.test(code)) {
        return json({ error: 'Coupon code must be 3-24 uppercase letters, numbers, - or _.' }, 400);
      }
      if (method === 'DELETE') {
        await env.DB.prepare('DELETE FROM coupons WHERE code = ?').bind(code).run();
        return json({ ok: true, deleted: code });
      }
      const type = body.type === 'fixed' ? 'fixed' : body.type === 'percent' ? 'percent' : null;
      const value = num(body.value, 1, type === 'percent' ? 100 : 10000);
      const min_order = num(body.min_order ?? 0, 0, 100000);
      const expiry = str(body.expiry, 32);
      const influencer = str(body.influencer, 60) || null;
      const active = body.active === false ? 0 : 1;
      if (!type || value === null || min_order === null || !/^\d{4}-\d{2}-\d{2}/.test(expiry)) {
        return json({ error: 'Valid type, value, min order, and YYYY-MM-DD expiry are required.' }, 400);
      }
      if (method === 'POST') {
        await env.DB.prepare(
          `INSERT INTO coupons (code, type, value, min_order, influencer, expiry, active, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
        ).bind(code, type, value, min_order, influencer, expiry, active, new Date().toISOString()).run();
        return json({ ok: true, code }, 201);
      }
      if (method === 'PUT') {
        await env.DB.prepare(
          `UPDATE coupons SET type = ?, value = ?, min_order = ?, influencer = ?, expiry = ?, active = ? WHERE code = ?`
        ).bind(type, value, min_order, influencer, expiry, active, code).run();
        return json({ ok: true, code });
      }
    }

    // 4. PRINT PACKS (POST / PUT / DELETE)
    if (resource === 'packs') {
      if (method === 'DELETE') {
        const id = str(body.id, 40);
        if (!id) return json({ error: 'Pack id required.' }, 400);
        const subs = await env.DB.prepare('SELECT COUNT(*) as c FROM pack_subscriptions WHERE pack_id = ?').bind(id).first();
        if (Number((subs as any)?.c || 0) > 0) {
          await env.DB.prepare('UPDATE packs SET active = 0 WHERE id = ?').bind(id).run();
          return json({ ok: true, deactivated: id, note: 'Pack has subscriptions so it was archived instead of deleted.' });
        }
        await env.DB.prepare('DELETE FROM packs WHERE id = ?').bind(id).run();
        return json({ ok: true, deleted: id });
      }
      const name = str(body.name, 80);
      const blurb = str(body.blurb, 200);
      const bw = num(body.bw ?? 0, 0, 50000);
      const color = num(body.color ?? 0, 0, 50000);
      const files = num(body.files ?? 10, 0, 1000);
      const price = num(body.price, 1, 100000);
      const save = num(body.save ?? 0, 0, 100000);
      const active = body.active === false ? 0 : 1;
      if (!name || bw === null || color === null || files === null || price === null || save === null) {
        return json({ error: 'Valid pack name, page counts, and price are required.' }, 400);
      }
      if (method === 'POST') {
        const id = `PCK-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
        await env.DB.prepare(
          `INSERT INTO packs (id, name, blurb, bw, color, files, price, save, active, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        ).bind(id, name, blurb, Math.round(bw), Math.round(color), Math.round(files), price, save, active, new Date().toISOString()).run();
        return json({ ok: true, id }, 201);
      }
      if (method === 'PUT') {
        const id = str(body.id, 40);
        if (!id) return json({ error: 'Pack id required.' }, 400);
        await env.DB.prepare(
          `UPDATE packs SET name = ?, blurb = ?, bw = ?, color = ?, files = ?, price = ?, save = ?, active = ? WHERE id = ?`
        ).bind(name, blurb, Math.round(bw), Math.round(color), Math.round(files), price, save, active, id).run();
        return json({ ok: true, id });
      }
    }

    // 5. ORDERS (POST manual walk-in / PUT edit / DELETE soft-delete)
    if (resource === 'orders') {
      if (method === 'POST') {
        const document = str(body.document, 120);
        const pages = num(body.pages, 1, 5000);
        const copies = num(body.copies ?? 1, 1, 500);
        const total = num(body.total, 0, 500000);
        const print_type = ALLOWED_PRINT_TYPES.has(body.print_type) ? body.print_type : 'bw';
        const sides = ALLOWED_SIDES.has(body.sides) ? body.sides : 'single';
        const paper_gsm = ALLOWED_GSM.has(body.paper_gsm) ? body.paper_gsm : '75gsm';
        const binding = ALLOWED_BINDING.has(body.binding) ? body.binding : 'none';
        const delivery_zone = str(body.delivery_zone, 60) || 'Vapi Desk Pickup';
        const status = ALLOWED_ORDER_STATUSES.has(body.status) ? (body.status as OrderStatus) : 'PRINT_QUEUE';
        const payment_status = ALLOWED_PAYMENT_STATUSES.has(body.payment_status) ? (body.payment_status as PaymentStatus) : 'paid';
        const notes = str(body.notes, 300) || undefined;
        if (!document || pages === null || copies === null || total === null) {
          return json({ error: 'Document name, pages, copies, and total are required.' }, 400);
        }
        const { customerId, addressId } = await ensureWalkInEntities(env);
        const id = `ORD-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
        const effPages = Math.round(pages) * Math.round(copies);
        await createOrder(env, {
          id,
          customer_id: customerId,
          document,
          file_ext: 'pdf',
          stored_filename: 'walkin-desk.pdf',
          pages: Math.round(pages),
          eff_pages: effPages,
          bw_pages: print_type === 'color' ? 0 : effPages,
          color_pages: print_type === 'color' ? effPages : 0,
          copies: Math.round(copies),
          print_type,
          sides,
          paper_gsm,
          orientation: 'portrait',
          binding,
          notes,
          address_id: addressId,
          delivery_zone,
          delivery_mode: 'pickup',
          delivery_fee: 0,
          subtotal: total,
          bulk_discount: 0,
          first_print_discount: 0,
          pack_discount: 0,
          coupon_discount: 0,
          referral_discount: 0,
          processing_fee: 0,
          late_night_fee: 0,
          surge_fee: 0,
          total,
          status,
          payment_status,
          payment_method: 'desk',
          pack_restored: false,
          print_awaiting_verification: false,
          print_agent_active: false,
          print_stop_requested: false,
        });
        return json({ ok: true, id }, 201);
      }

      if (method === 'PUT') {
        const id = str(body.id, 40);
        if (!id) return json({ error: 'Order id required.' }, 400);
        const existing = await getOrderById(env, id);
        if (!existing) return json({ error: 'Order not found.' }, 404);

        const updates: Record<string, any> = {};
        if (body.status !== undefined) {
          const nextStatus = str(body.status, 32);
          if (!ALLOWED_ORDER_STATUSES.has(nextStatus)) {
            return json({ error: 'Invalid order status.' }, 400);
          }
          if (!canTransitionOrderStatus(existing.status, nextStatus, Boolean(body.confirmOverride))) {
            return json({ error: `Cannot move order from ${existing.status} to ${nextStatus} without override.` }, 409);
          }
          updates.status = nextStatus;
        }
        if (body.payment_status !== undefined) {
          const ps = str(body.payment_status, 20);
          if (!ALLOWED_PAYMENT_STATUSES.has(ps)) return json({ error: 'Invalid payment status.' }, 400);
          updates.payment_status = ps;
        }
        if (body.notes !== undefined) updates.notes = str(body.notes, 300);
        if (Object.keys(updates).length > 0) {
          await updateOrder(env, id, updates);
          if (updates.status && PURGE_TRIGGER_STATUSES.has(String(updates.status))) {
            await purgeOrderFilesAfterPrint(env, id);
          }
        }
        // Admin-only order fields outside customer-facing ORDER_UPDATABLE_COLS
        const extraSets: string[] = [];
        const extraVals: any[] = [];
        if (body.delivery_zone !== undefined) {
          extraSets.push('delivery_zone = ?');
          extraVals.push(str(body.delivery_zone, 60));
        }
        if (body.document !== undefined && str(body.document, 120)) {
          extraSets.push('document = ?');
          extraVals.push(str(body.document, 120));
        }
        if (body.total !== undefined) {
          const t = num(body.total, 0, 500000);
          if (t === null) return json({ error: 'Invalid total.' }, 400);
          extraSets.push('total = ?');
          extraVals.push(t);
        }
        if (extraSets.length > 0) {
          extraVals.push(new Date().toISOString(), id);
          await env.DB.prepare(`UPDATE orders SET ${extraSets.join(', ')}, updated_at = ? WHERE id = ?`)
            .bind(...extraVals).run();
        }
        return json({ ok: true, id });
      }

      if (method === 'DELETE') {
        const id = str(body.id, 40);
        if (!id) return json({ error: 'Order id required.' }, 400);
        await purgeOrderFilesAfterPrint(env, id);
        await env.DB.prepare('UPDATE orders SET is_deleted = 1, updated_at = ? WHERE id = ?')
          .bind(new Date().toISOString(), id).run();
        return json({ ok: true, deleted: id });
      }
    }

    // 6. USERS & STAFF (POST create / PUT edit & wallet adjust / DELETE soft-delete)
    if (resource === 'users') {
      if (method === 'POST') {
        const email = str(body.email, 120).toLowerCase();
        const name = str(body.name, 80);
        const phone = str(body.phone, 20);
        const role = ALLOWED_ROLES.has(body.role) ? body.role : 'customer';
        if (role === 'admin' && !isAllowedAdminEmail(email, env)) {
          return json(
            { error: `Admin role is locked exclusively to ${getAllowedAdminEmail(env)} via Google SSO.` },
            403
          );
        }
        const student = Boolean(body.student);
        const password = typeof body.password === 'string' ? body.password : '';
        if (!email || !email.includes('@') || !name) {
          return json({ error: 'Valid email and name are required.' }, 400);
        }
        const check = validatePassword(password);
        if (!check.valid) {
          return json({ error: check.errors[0] || 'Password too weak.' }, 400);
        }
        const existing = await getUserByEmail(env, email);
        if (existing) return json({ error: 'A user with this email already exists.' }, 409);

        const id = `USR-${crypto.randomUUID().slice(0, 12)}`;
        const passwordHash = await hashPassword(password);
        const referralCode = `REF${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
        await createUser(env, {
          id,
          email,
          name,
          password_hash: passwordHash,
          phone,
          role,
          student,
          referral_code: referralCode,
        });
        if (role === 'customer') {
          await createWallet(env, id);
        }
        return json({ ok: true, id }, 201);
      }

      if (method === 'PUT') {
        const id = str(body.id, 40);
        if (!id) return json({ error: 'User id required.' }, 400);
        const updates: Record<string, any> = {};
        if (body.name !== undefined) updates.name = str(body.name, 80);
        if (body.phone !== undefined) updates.phone = str(body.phone, 20);
        if (body.student !== undefined) updates.student = Boolean(body.student);
        if (body.role !== undefined) {
          if (!ALLOWED_ROLES.has(body.role)) return json({ error: 'Invalid role.' }, 400);
          if (id === locals.user.id && body.role !== 'admin') {
            return json({ error: 'You cannot remove your own admin role.' }, 400);
          }
          if (body.role === 'admin') {
            const target = await env.DB.prepare('SELECT email FROM users WHERE id = ?').bind(id).first<{ email: string }>();
            if (!isAllowedAdminEmail(target?.email, env)) {
              return json(
                { error: `Only ${getAllowedAdminEmail(env)} can hold the admin role.` },
                403
              );
            }
          }
          updates.role = body.role;
        }
        if (Object.keys(updates).length > 0) {
          await updateUser(env, id, updates);
        }
        // Admin-only role change (deliberately excluded from USER_UPDATABLE_COLS)
        if (body.role !== undefined) {
          await env.DB.prepare('UPDATE users SET role = ?, updated_at = ? WHERE id = ? AND is_deleted = 0')
            .bind(body.role, new Date().toISOString(), id).run();
        }

        if (body.wallet_delta !== undefined && Number(body.wallet_delta) !== 0) {
          const delta = num(body.wallet_delta, -50000, 50000);
          if (delta === null) return json({ error: 'Wallet adjustment must be between -50000 and 50000.' }, 400);
          let wallet = await getWallet(env, id);
          if (!wallet) wallet = await createWallet(env, id);
          const ok = await updateWalletBalance(env, id, delta);
          if (!ok) return json({ error: 'Insufficient wallet balance for debit.' }, 409);
          const after = await getWallet(env, id);
          await createWalletTransaction(env, {
            customer_id: id,
            type: delta > 0 ? 'wallet_credit' : 'payment',
            amount: delta,
            balance_after: after?.balance ?? 0,
            description: str(body.wallet_note, 140) || `Admin adjustment by ${locals.user.email}`,
          });
        }
        return json({ ok: true, id });
      }

      if (method === 'DELETE') {
        const id = str(body.id, 40);
        if (!id) return json({ error: 'User id required.' }, 400);
        if (id === locals.user.id) return json({ error: 'You cannot delete your own active admin account.' }, 400);
        const now = new Date().toISOString();
        await env.DB.prepare('UPDATE users SET is_deleted = 1, deleted_at = ?, updated_at = ? WHERE id = ?')
          .bind(now, now, id).run();
        return json({ ok: true, deleted: id });
      }
    }

    // 7. ENQUIRIES (DELETE resolved)
    if (resource === 'enquiries' && method === 'DELETE') {
      const id = str(body.id, 40);
      if (!id) return json({ error: 'Enquiry id required.' }, 400);
      await env.DB.prepare('DELETE FROM contact_enquiries WHERE id = ?').bind(id).run();
      return json({ ok: true, deleted: id });
    }

    // 8. REVIEWS MODERATION (PUT verified / DELETE spam)
    if (resource === 'reviews') {
      const id = str(body.id, 40);
      if (!id) return json({ error: 'Review id required.' }, 400);
      if (method === 'DELETE') {
        await env.DB.prepare('DELETE FROM reviews WHERE id = ?').bind(id).run();
        return json({ ok: true, deleted: id });
      }
      if (method === 'PUT') {
        const verified = body.verified ? 1 : 0;
        await env.DB.prepare('UPDATE reviews SET verified = ? WHERE id = ?').bind(verified, id).run();
        return json({ ok: true, id, verified: Boolean(verified) });
      }
    }

    // 9. ADMIN SECURITY AUDIT (POST revoke stale admins)
    if (resource === 'security' && method === 'POST' && body.action === 'revoke_legacy_admins') {
      const allowed = getAllowedAdminEmail(env);
      const res = await env.DB.prepare(
        `UPDATE users SET role = 'customer', updated_at = ?
         WHERE role = 'admin' AND LOWER(email) != ? AND is_deleted = 0`
      )
        .bind(new Date().toISOString(), allowed)
        .run();
      return json({ ok: true, allowedAdminEmail: allowed, revokedCount: res.meta?.changes ?? 0 });
    }

    return json({ error: `Unsupported action ${method} /api/admin/${resource}` }, 404);
  } catch (err: any) {
    const msg = String(err?.message || '');
    if (msg.includes('UNIQUE constraint failed')) {
      return json({ error: 'A record with that unique key/code already exists.' }, 409);
    }
    console.error('Admin API error:', err);
    return json({ error: 'Operation failed.' }, 500);
  }
};

export const POST = handle;
export const PUT = handle;
export const DELETE = handle;
