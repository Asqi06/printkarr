import type { APIRoute } from 'astro';
import { env as cfEnv } from 'cloudflare:workers';
import { updateOrder, type DbEnv, type Order, type OrderStatus } from '../../../lib/db';
import { todayInIST, validateIndianPhone } from '../../../lib/compliance';
import { getMobileAuth, sendFcmPushToTokens } from '../../../lib/mobile';
import {
  activateShopPlan,
  getShopById,
  getShopEntitlements,
  isAgentOnline,
  listShopLeads,
  listShopPasses,
  listShops,
  topUpShopPass,
  updateShopSettings,
  type PaidShopPlanKey,
} from '../../../lib/shops';
import { purgeOrderFilesAfterPrint, PURGE_TRIGGER_STATUSES } from '../../../lib/privacy/purge-files';

export const prerender = false;

const JSON_HEADERS = { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' };
const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: JSON_HEADERS });

const VALID_STATUSES = new Set<OrderStatus>([
  'CREATED',
  'PAYMENT_PENDING',
  'CONFIRMED',
  'PRINT_QUEUE',
  'PRINTING',
  'PRINTED',
  'READY_FOR_PICKUP',
  'RIDER_ASSIGNED',
  'OUT_FOR_DELIVERY',
  'DELIVERED',
  'CANCELLED',
  'PAYMENT_FAILED',
  'REFUNDED',
]);

function safeParseAddons(raw?: string | null): Array<{ id: string; label: string; price: number }> {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export const GET: APIRoute = async ({ request }) => {
  const env = cfEnv as unknown as DbEnv & { SESSION_SECRET?: string };
  if (!env?.DB) return json({ error: 'Database unavailable' }, 503);

  const auth = await getMobileAuth(request, env);
  if (!auth) return json({ error: 'Unauthorized' }, 401);

  const today = todayInIST();
  const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

  if (auth.role === 'admin') {
    const [ordersRes, leads, shops, ridersRes] = await Promise.all([
      env.DB.prepare(
        `SELECT o.*,
                COALESCE(a.name, u.name, 'Customer') AS customer_name,
                COALESCE(a.phone, u.phone, '') AS customer_phone,
                a.address AS customer_address,
                a.area AS customer_area,
                a.pin AS customer_pin,
                s.name AS shop_name
         FROM orders o
         LEFT JOIN addresses a ON a.id = o.address_id
         LEFT JOIN users u ON u.id = o.customer_id
         LEFT JOIN shops s ON s.id = o.shop_id
         WHERE o.is_deleted = 0
         ORDER BY o.created_at DESC
         LIMIT 80`
      ).all(),
      listShopLeads(env).catch(() => []),
      listShops(env).catch(() => []),
      env.DB.prepare(`SELECT id, name, phone, email, role FROM users WHERE role IN ('rider', 'admin') ORDER BY role DESC, name ASC`)
        .all()
        .catch(() => ({ results: [] })),
    ]);

    const rows = (ordersRes.results || []) as Array<any>;
    const todayRows = rows.filter((o) => String(o.created_at || '').slice(0, 10) >= today && o.status !== 'CANCELLED');
    const todayRevenue = todayRows.reduce((s, o) => s + Number(o.total || 0), 0);
    const storefrontPending = rows.filter(
      (o) => !o.shop_id && !['DELIVERED', 'CANCELLED', 'REFUNDED', 'PAYMENT_FAILED'].includes(o.status)
    ).length;
    const newLeads = leads.filter((l) => l.status === 'new').length;

    const enrichedShops = shops.map((s) => ({
      ...s,
      agentOnline: isAgentOnline(s.agent_last_seen_at),
      entitlements: getShopEntitlements(s),
    }));

    return json({
      ok: true,
      role: 'admin',
      serverTime: new Date().toISOString(),
      latestOrderId: rows[0]?.id || null,
      stats: {
        todayOrders: todayRows.length,
        todayRevenue,
        storefrontPending,
        newLeads,
        activeShops: enrichedShops.filter((s) => s.entitlements.isActive).length,
      },
      orders: rows.map((o) => ({
        id: o.id,
        shopId: o.shop_id || null,
        shopName: o.shop_name || 'PrintKarr Storefront',
        tokenNumber: o.token_number || null,
        document: o.document,
        fileExt: o.file_ext,
        pages: Number(o.pages),
        copies: Number(o.copies),
        printType: o.print_type,
        sides: o.sides,
        paperGsm: o.paper_gsm,
        binding: o.binding,
        deliveryMode: o.delivery_mode,
        deliveryZone: o.delivery_zone,
        customerName: o.customer_name || 'Customer',
        customerPhone: o.customer_phone || '',
        customerAddress: o.customer_address || '',
        customerArea: o.customer_area || '',
        customerPin: o.customer_pin || '',
        notes: o.notes || '',
        total: Number(o.total),
        status: o.status,
        paymentStatus: o.payment_status,
        paymentMethod: o.payment_method || 'cod',
        riderId: o.rider_id || null,
        riderLat: o.rider_lat ?? null,
        riderLng: o.rider_lng ?? null,
        riderUpdatedAt: o.rider_updated_at || null,
        createdAt: o.created_at,
      })),
      leads,
      shops: enrichedShops,
      riders: ridersRes.results || [],
    });
  }

  if (auth.role === 'shop_owner' && auth.shopId) {
    const shop = await getShopById(env, auth.shopId);
    if (!shop) return json({ error: 'Shop not found' }, 404);

    const [ordersRes, passTxnsRes, passes] = await Promise.all([
      env.DB.prepare(
        `SELECT o.*, u.phone AS customer_phone, u.name AS customer_name
         FROM orders o
         LEFT JOIN users u ON u.id = o.customer_id
         WHERE o.shop_id = ? AND o.is_deleted = 0
         ORDER BY o.created_at DESC
         LIMIT 80`
      )
        .bind(shop.id)
        .all(),
      env.DB.prepare(
        `SELECT type, amount, created_at FROM shop_pass_txns
         WHERE shop_id = ? AND type = 'topup' AND substr(created_at, 1, 10) >= ?`
      )
        .bind(shop.id, sevenDaysAgo)
        .all()
        .catch(() => ({ results: [] })),
      listShopPasses(env, shop.id).catch(() => []),
    ]);

    const rows = (ordersRes.results || []) as Array<Order & { customer_phone?: string; customer_name?: string }>;
    const nonCancelled = rows.filter((o) => o.status !== 'CANCELLED');
    const todayOrders = nonCancelled.filter((o) => String(o.created_at || '').slice(0, 10) >= today);
    const weekOrders = nonCancelled.filter((o) => String(o.created_at || '').slice(0, 10) >= sevenDaysAgo);
    const passTxns = (passTxnsRes.results || []) as Array<{ amount: number; created_at: string }>;
    const todayPassSales = passTxns
      .filter((t) => String(t.created_at || '').slice(0, 10) >= today)
      .reduce((s, t) => s + Number(t.amount || 0), 0);
    const weekPassSales = passTxns.reduce((s, t) => s + Number(t.amount || 0), 0);

    const summarize = (list: typeof rows, passSales: number) => {
      let bwPages = 0;
      let colorPages = 0;
      let totalRevenue = 0;
      let cashPaid = 0;
      let upiPaid = 0;
      let unpaidCash = 0;
      let addonsRevenue = 0;
      for (const o of list) {
        bwPages += Number(o.bw_pages || 0);
        colorPages += Number(o.color_pages || 0);
        const amt = Number(o.total || 0);
        totalRevenue += amt;
        addonsRevenue += Number(o.addons_fee || 0);
        if (o.payment_status === 'paid') {
          if (o.payment_method === 'shop_upi' || o.payment_method === 'razorpay' || o.payment_method === 'upi') upiPaid += amt;
          else if (o.payment_method !== 'shop_pass') cashPaid += amt;
        } else {
          unpaidCash += amt;
        }
      }
      return { orders: list.length, bwPages, colorPages, totalRevenue, cashPaid, upiPaid, unpaidCash, addonsRevenue, passSales };
    };

    const todayHisaab = summarize(todayOrders, todayPassSales);
    const weekHisaab = summarize(weekOrders, weekPassSales);
    const unverifiedOrder = rows.find(
      (o) => Boolean(o.print_awaiting_verification) && !['DELIVERED', 'CANCELLED', 'REFUNDED'].includes(o.status)
    );

    return json({
      ok: true,
      role: 'shop_owner',
      serverTime: new Date().toISOString(),
      latestOrderId: rows[0]?.id || null,
      shop,
      entitlements: getShopEntitlements(shop),
      agentOnline: isAgentOnline(shop.agent_last_seen_at),
      pausedOrderId: unverifiedOrder?.id || null,
      pausedReason: unverifiedOrder
        ? `Printer paused until ${unverifiedOrder.token_number || unverifiedOrder.id} output is verified.`
        : null,
      stats: {
        todayOrders: todayHisaab.orders,
        todayRevenue: todayHisaab.totalRevenue + todayHisaab.passSales,
        activeQueue: rows.filter((o) => ['CONFIRMED', 'PRINT_QUEUE', 'PRINTING'].includes(o.status)).length,
        readyCount: rows.filter((o) => ['PRINTED', 'READY_FOR_PICKUP'].includes(o.status)).length,
      },
      hisaab: { todayDate: today, today: todayHisaab, last7Days: weekHisaab },
      passes,
      orders: rows.slice(0, 60).map((o) => ({
        id: o.id,
        tokenNumber: o.token_number || o.id.slice(-4),
        document: o.document,
        fileExt: o.file_ext,
        pages: Number(o.pages),
        copies: Number(o.copies),
        printType: o.print_type,
        sides: o.sides,
        binding: o.binding,
        jobMode: o.job_mode || 'document',
        priority: Number(o.priority || 0),
        addons: safeParseAddons(o.addons_json),
        addonsFee: Number(o.addons_fee || 0),
        customerName: o.customer_name || '',
        customerPhone: o.customer_phone || '',
        notes: o.notes || '',
        total: Number(o.total),
        status: o.status,
        paymentStatus: o.payment_status,
        paymentMethod: o.payment_method || 'counter_cash',
        printError: o.print_error || null,
        awaitingVerification: Boolean(o.print_awaiting_verification),
        createdAt: o.created_at,
      })),
    });
  }

  if (auth.role === 'rider' && auth.userId) {
    const res = await env.DB.prepare(
      `SELECT o.*,
              COALESCE(a.name, u.name, 'Customer') AS customer_name,
              COALESCE(a.phone, u.phone, '') AS customer_phone,
              COALESCE(a.address, '') AS customer_address,
              COALESCE(a.area, o.delivery_zone) AS customer_area,
              COALESCE(a.pin, '') AS customer_pin
       FROM orders o
       LEFT JOIN addresses a ON a.id = o.address_id
       LEFT JOIN users u ON u.id = o.customer_id
       WHERE o.is_deleted = 0
         AND o.delivery_mode != 'pickup'
         AND (
           o.rider_id = ?
           OR (o.rider_id IS NULL AND o.status IN ('CONFIRMED', 'PRINTED', 'READY_FOR_PICKUP', 'RIDER_ASSIGNED', 'OUT_FOR_DELIVERY'))
         )
       ORDER BY
         CASE WHEN o.status = 'OUT_FOR_DELIVERY' THEN 0
              WHEN o.status = 'RIDER_ASSIGNED' THEN 1
              WHEN o.status = 'DELIVERED' THEN 3
              ELSE 2 END,
         o.created_at DESC
       LIMIT 50`
    )
      .bind(auth.userId)
      .all();

    const rows = (res.results || []) as Array<any>;
    const deliveredToday = rows.filter(
      (o) => o.status === 'DELIVERED' && String(o.updated_at || o.created_at || '').slice(0, 10) >= today
    );
    const codCollectedToday = deliveredToday
      .filter((o) => o.payment_method === 'cod' && o.payment_status === 'paid')
      .reduce((s, o) => s + Number(o.total || 0), 0);

    return json({
      ok: true,
      role: 'rider',
      serverTime: new Date().toISOString(),
      latestOrderId: rows[0]?.id || null,
      stats: {
        activeDeliveries: rows.filter((o) => !['DELIVERED', 'CANCELLED', 'REFUNDED'].includes(o.status)).length,
        deliveredToday: deliveredToday.length,
        codCollectedToday,
      },
      orders: rows.map((o) => ({
        id: o.id,
        document: o.document,
        pages: Number(o.pages),
        copies: Number(o.copies),
        printType: o.print_type,
        binding: o.binding,
        deliveryMode: o.delivery_mode,
        deliveryZone: o.delivery_zone,
        customerName: o.customer_name,
        customerPhone: o.customer_phone,
        customerAddress: o.customer_address,
        customerArea: o.customer_area,
        customerPin: o.customer_pin,
        notes: o.notes || '',
        total: Number(o.total),
        status: o.status,
        paymentStatus: o.payment_status,
        paymentMethod: o.payment_method || 'cod',
        riderId: o.rider_id || null,
        riderLat: o.rider_lat ?? null,
        riderLng: o.rider_lng ?? null,
        riderUpdatedAt: o.rider_updated_at || null,
        createdAt: o.created_at,
      })),
    });
  }

  return json({ error: 'Unsupported role' }, 403);
};

export const POST: APIRoute = async ({ request }) => {
  const env = cfEnv as unknown as DbEnv & {
    SESSION_SECRET?: string;
    UPLOADS?: R2Bucket;
    FCM_SERVICE_ACCOUNT_JSON?: string;
  };
  if (!env?.DB) return json({ error: 'Database unavailable' }, 503);

  const auth = await getMobileAuth(request, env);
  if (!auth) return json({ error: 'Unauthorized' }, 401);

  let body: Record<string, any> = {};
  try {
    body = await request.json();
  } catch {
    return json({ error: 'Invalid JSON request' }, 400);
  }

  const action = String(body.action || '').trim();
  const now = new Date().toISOString();

  // ---- ADMIN ACTIONS ----
  if (auth.role === 'admin') {
    if (action === 'update_status') {
      const orderId = String(body.orderId || '').trim();
      const status = String(body.status || '').trim() as OrderStatus;
      if (!orderId || !VALID_STATUSES.has(status)) return json({ error: 'Invalid order or status.' }, 400);
      const order = await env.DB.prepare('SELECT id, stored_filename FROM orders WHERE id = ?').bind(orderId).first<any>();
      if (!order) return json({ error: 'Order not found.' }, 404);
      const updates: Partial<Order> = { status };
      if (status === 'DELIVERED') updates.payment_status = 'paid';
      await updateOrder(env, orderId, updates);
      if (PURGE_TRIGGER_STATUSES.has(status)) {
        await purgeOrderFilesAfterPrint(env, orderId);
      }
      return json({ ok: true, orderId, status });
    }

    if (action === 'mark_paid') {
      const orderId = String(body.orderId || '').trim();
      if (!orderId) return json({ error: 'Missing orderId.' }, 400);
      await updateOrder(env, orderId, { payment_status: 'paid' });
      return json({ ok: true, orderId, paymentStatus: 'paid' });
    }

    if (action === 'send_to_pilot_printer') {
      const orderId = String(body.orderId || '').trim();
      if (!orderId) return json({ error: 'Missing orderId.' }, 400);
      const pilotShop = await env.DB.prepare(`SELECT id FROM shops WHERE id = 'SHP-PILOT' OR active = 1 ORDER BY CASE WHEN id = 'SHP-PILOT' THEN 0 ELSE 1 END LIMIT 1`).first<{ id: string }>();
      if (!pilotShop) return json({ error: 'No active print shop configured.' }, 404);
      await env.DB.prepare(
        `UPDATE orders SET shop_id = ?, status = 'PRINT_QUEUE', print_error = NULL, print_stop_requested = 0, print_agent_active = 0, updated_at = ? WHERE id = ?`
      )
        .bind(pilotShop.id, now, orderId)
        .run();
      return json({ ok: true, orderId, shopId: pilotShop.id, status: 'PRINT_QUEUE' });
    }

    if (action === 'assign_rider') {
      const orderId = String(body.orderId || '').trim();
      const riderId = String(body.riderId || '').trim();
      if (!orderId || !riderId) return json({ error: 'Select both order and rider.' }, 400);
      await env.DB.prepare(
        `UPDATE orders SET rider_id = ?, status = CASE WHEN status IN ('OUT_FOR_DELIVERY','DELIVERED') THEN status ELSE 'RIDER_ASSIGNED' END, updated_at = ? WHERE id = ?`
      )
        .bind(riderId, now, orderId)
        .run();

      const tokRes = await env.DB.prepare('SELECT fcm_token FROM device_push_tokens WHERE user_id = ?').bind(riderId).all();
      const tokens = ((tokRes.results || []) as Array<{ fcm_token: string }>).map((r) => r.fcm_token);
      if (tokens.length) {
        await sendFcmPushToTokens(env, tokens, {
          title: `Delivery Assigned · ${orderId}`,
          body: 'Open PrintKarr Partner to view customer address & start navigation.',
          data: { type: 'rider_assigned', orderId },
        });
      }
      return json({ ok: true, orderId, riderId });
    }

    if (action === 'update_lead') {
      const leadId = String(body.leadId || '').trim();
      const status = String(body.status || '').trim();
      if (!leadId || !['new', 'contacted', 'onboarded', 'closed'].includes(status)) {
        return json({ error: 'Invalid lead status.' }, 400);
      }
      await env.DB.prepare('UPDATE shop_leads SET status = ? WHERE id = ?').bind(status, leadId).run();
      return json({ ok: true, leadId, status });
    }

    if (action === 'set_plan') {
      const shopId = String(body.shopId || '').trim();
      const plan = String(body.plan || '').trim() as PaidShopPlanKey;
      const days = Math.max(1, Math.min(365, Math.floor(Number(body.days) || 30)));
      if (!shopId || !['basic', 'premium', 'advanced'].includes(plan)) {
        return json({ error: 'Invalid shop or plan.' }, 400);
      }
      const res = await activateShopPlan(env, shopId, plan, days);
      return json({ ok: true, shopId, plan, ...res });
    }

    if (action === 'extend_trial') {
      const shopId = String(body.shopId || '').trim();
      const days = Math.max(1, Math.min(90, Math.floor(Number(body.days) || 15)));
      if (!shopId) return json({ error: 'Missing shopId.' }, 400);
      const trialEndsAt = new Date(Date.now() + days * 86_400_000).toISOString();
      await env.DB.prepare(`UPDATE shops SET plan = 'trial', trial_ends_at = ?, active = 1, updated_at = ? WHERE id = ?`)
        .bind(trialEndsAt, now, shopId)
        .run();
      return json({ ok: true, shopId, trialEndsAt });
    }

    return json({ error: 'Unsupported admin action.' }, 400);
  }

  // ---- SHOP PARTNER ACTIONS ----
  if (auth.role === 'shop_owner' && auth.shopId) {
    if (action === 'toggle_auto_print') {
      const autoPrint = Boolean(body.auto_print);
      await updateShopSettings(env, auth.shopId, { auto_print: autoPrint });
      return json({ ok: true, autoPrint });
    }

    if (action === 'topup_pass') {
      const shop = await getShopById(env, auth.shopId);
      if (!shop || !getShopEntitlements(shop).canPrintPasses) {
        return json({ error: 'Prepaid Print Passes require Advanced plan or active 15-day trial.' }, 403);
      }
      const phoneCheck = validateIndianPhone(String(body.phone || ''));
      const customerName = String(body.customerName || '').trim().slice(0, 80);
      const bwCredits = Math.max(0, Math.min(10000, Math.floor(Number(body.bwCredits) || 0)));
      const colorCredits = Math.max(0, Math.min(10000, Math.floor(Number(body.colorCredits) || 0)));
      const amountPaid = Math.max(0, Math.min(100000, Number(body.amountPaid) || 0));
      if (!phoneCheck.valid || !phoneCheck.normalized) return json({ error: 'Enter a valid 10-digit mobile number.' }, 400);
      if (customerName.length < 2) return json({ error: 'Enter customer name.' }, 400);
      if (bwCredits + colorCredits <= 0) return json({ error: 'Add at least 1 B&W or Colour page.' }, 400);
      const pass = await topUpShopPass(env, {
        shopId: auth.shopId,
        phone: phoneCheck.normalized,
        customerName,
        bwCredits,
        colorCredits,
        amountPaid,
      });
      return json({ ok: true, pass });
    }

    const orderId = String(body.orderId || '').trim();
    if (!orderId) return json({ error: 'Missing orderId.' }, 400);
    const order = await env.DB.prepare('SELECT * FROM orders WHERE id = ? AND shop_id = ? AND is_deleted = 0 LIMIT 1')
      .bind(orderId, auth.shopId)
      .first<Order>();
    if (!order) return json({ error: 'Order not found for your shop.' }, 404);

    if (action === 'queue_print') {
      await updateOrder(env, order.id, {
        status: 'PRINT_QUEUE',
        print_error: null,
        print_stop_requested: false,
        print_agent_active: false,
        print_awaiting_verification: false,
      });
      return json({ ok: true, orderId: order.id, status: 'PRINT_QUEUE' });
    }
    if (action === 'verify_output') {
      await updateOrder(env, order.id, { print_awaiting_verification: false });
      return json({ ok: true, orderId: order.id, verified: true });
    }
    if (action === 'mark_paid') {
      await updateOrder(env, order.id, { payment_status: 'paid' });
      return json({ ok: true, orderId: order.id, paymentStatus: 'paid' });
    }
    if (action === 'mark_ready') {
      await updateOrder(env, order.id, { status: 'READY_FOR_PICKUP', print_awaiting_verification: false });
      await purgeOrderFilesAfterPrint(env, order.id);
      return json({ ok: true, orderId: order.id, status: 'READY_FOR_PICKUP' });
    }
    if (action === 'mark_collected') {
      await updateOrder(env, order.id, { status: 'DELIVERED', payment_status: 'paid', print_awaiting_verification: false });
      await purgeOrderFilesAfterPrint(env, order.id);
      const { processReferralOnOrderDelivered } = await import('../../../lib/referrals');
      await processReferralOnOrderDelivered(env, order.id).catch(() => null);
      return json({ ok: true, orderId: order.id, status: 'DELIVERED' });
    }
    if (action === 'stop_print') {
      await updateOrder(env, order.id, { print_stop_requested: true });
      return json({ ok: true, orderId: order.id, stopRequested: true });
    }
    if (action === 'cancel') {
      await updateOrder(env, order.id, { status: 'CANCELLED', print_stop_requested: true, print_awaiting_verification: false });
      await purgeOrderFilesAfterPrint(env, order.id);
      return json({ ok: true, orderId: order.id, status: 'CANCELLED' });
    }

    return json({ error: 'Unsupported shop action.' }, 400);
  }

  // ---- RIDER ACTIONS ----
  if (auth.role === 'rider' && auth.userId) {
    if (action === 'update_location') {
      const lat = Number(body.lat);
      const lng = Number(body.lng);
      if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) {
        return json({ error: 'Invalid GPS coordinates.' }, 400);
      }
      const orderId = typeof body.orderId === 'string' ? body.orderId.trim() : '';
      if (orderId) {
        await env.DB.prepare(
          `UPDATE orders SET rider_lat = ?, rider_lng = ?, rider_updated_at = ? WHERE id = ? AND (rider_id = ? OR rider_id IS NULL)`
        )
          .bind(lat, lng, now, orderId, auth.userId)
          .run();
      } else {
        await env.DB.prepare(
          `UPDATE orders SET rider_lat = ?, rider_lng = ?, rider_updated_at = ? WHERE rider_id = ? AND status = 'OUT_FOR_DELIVERY'`
        )
          .bind(lat, lng, now, auth.userId)
          .run();
      }
      return json({ ok: true, lat, lng, updatedAt: now });
    }

    const orderId = String(body.orderId || '').trim();
    if (!orderId) return json({ error: 'Missing orderId.' }, 400);
    const order = await env.DB.prepare(
      `SELECT * FROM orders WHERE id = ? AND is_deleted = 0 AND (rider_id = ? OR rider_id IS NULL) LIMIT 1`
    )
      .bind(orderId, auth.userId)
      .first<Order>();
    if (!order) return json({ error: 'Delivery order not found or assigned to another rider.' }, 404);

    if (action === 'pickup_order') {
      const lat = Number.isFinite(Number(body.lat)) ? Number(body.lat) : null;
      const lng = Number.isFinite(Number(body.lng)) ? Number(body.lng) : null;
      await env.DB.prepare(
        `UPDATE orders SET rider_id = ?, status = 'OUT_FOR_DELIVERY', rider_lat = COALESCE(?, rider_lat), rider_lng = COALESCE(?, rider_lng), rider_updated_at = ?, updated_at = ? WHERE id = ?`
      )
        .bind(auth.userId, lat, lng, now, now, order.id)
        .run();
      await purgeOrderFilesAfterPrint(env, order.id);
      return json({ ok: true, orderId: order.id, status: 'OUT_FOR_DELIVERY' });
    }

    if (action === 'deliver_order') {
      const codCollected = body.codCollected !== false;
      await env.DB.prepare(
        `UPDATE orders SET rider_id = ?, status = 'DELIVERED', payment_status = CASE WHEN ? = 1 THEN 'paid' ELSE payment_status END, updated_at = ? WHERE id = ?`
      )
        .bind(auth.userId, codCollected ? 1 : 0, now, order.id)
        .run();
      await purgeOrderFilesAfterPrint(env, order.id);
      const { processReferralOnOrderDelivered } = await import('../../../lib/referrals');
      await processReferralOnOrderDelivered(env, order.id).catch(() => null);
      return json({ ok: true, orderId: order.id, status: 'DELIVERED' });
    }

    return json({ error: 'Unsupported rider action.' }, 400);
  }

  return json({ error: 'Unauthorized action.' }, 403);
};
