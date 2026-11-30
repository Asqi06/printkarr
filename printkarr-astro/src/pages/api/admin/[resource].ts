import type { APIRoute } from 'astro';
import { env as cfEnv } from 'cloudflare:workers';
import {
  createOrder,
  createUser,
  createWallet,
  createWalletTransaction,
  getOrderById,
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
} from '../../../lib/db';
import { canTransitionOrderStatus } from '../../../lib/compliance';
import { hashPassword, validatePassword } from '../../../lib/auth/password';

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
const ALLOWED_GSM = new Set(['75gsm', '100gsm']);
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

const handle: APIRoute = async ({ params, request, locals }) => {
  if (!locals.user || locals.user.role !== 'admin') {
    return json({ error: 'Forbidden' }, 403);
  }

  const env = cfEnv as unknown as DbEnv;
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
    // 1. LIVE PRICING (PUT)
    if (resource === 'pricing' && method === 'PUT') {
      const bw = num(body.bw, 0.25, 500);
      const color = num(body.color, 0.25, 500);
      const student_bw = num(body.student_bw, 0.25, 500);
      const student_color = num(body.student_color, 0.25, 500);
      if (bw === null || color === null || student_bw === null || student_color === null) {
        return json({ error: 'All rates must be valid numbers between ₹0.25 and ₹500.' }, 400);
      }
      await updatePricing(env, { bw, color, student_bw, student_color });
      return json({ ok: true, pricing: { bw, color, student_bw, student_color } });
    }

    // 2. STORE SETTINGS (PUT)
    if (resource === 'settings' && method === 'PUT') {
      const business_name = str(body.business_name, 100);
      const business_phone = str(body.business_phone, 32);
      const business_email = str(body.business_email, 120);
      const business_address = str(body.business_address, 240);
      const hours = str(body.hours, 100);
      const order_max_file_mb = num(body.order_max_file_mb, 1, 200);
      const order_max_pages = num(body.order_max_pages, 1, 5000);
      const order_min_total = num(body.order_min_total, 0, 10000);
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
      });
      return json({ ok: true });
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
