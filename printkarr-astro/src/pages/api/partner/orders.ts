import type { APIRoute } from 'astro';
import { env as cfEnv } from 'cloudflare:workers';
import { updateOrder, type DbEnv, type Order } from '../../../lib/db';
import { todayInIST, validateIndianPhone } from '../../../lib/compliance';
import {
  SHOP_PLANS,
  deleteOrderFile,
  getPartnerFromRequest,
  getShopById,
  getShopEntitlements,
  isAgentOnline,
  listShopPasses,
  parseShopAddons,
  rotateShopAgentToken,
  topUpShopPass,
  updateShopSettings,
} from '../../../lib/shops';

export const prerender = false;

const JSON_HEADERS = { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' };

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: JSON_HEADERS });
}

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

  const session = await getPartnerFromRequest(request, env);
  if (!session) return json({ error: 'Unauthorized' }, 401);

  const shop = await getShopById(env, session.shopId);
  if (!shop) return json({ error: 'Shop not found' }, 404);

  const today = todayInIST();
  const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

  const [ordersRes, passTxnsRes, passes] = await Promise.all([
    env.DB.prepare(
      `SELECT o.*, u.phone AS customer_phone, u.name AS customer_name
       FROM orders o
       LEFT JOIN users u ON u.id = o.customer_id
       WHERE o.shop_id = ? AND o.is_deleted = 0
       ORDER BY o.priority DESC, o.created_at DESC
       LIMIT 120`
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

    return {
      orders: list.length,
      bwPages,
      colorPages,
      totalRevenue,
      cashPaid,
      upiPaid,
      unpaidCash,
      addonsRevenue,
      passSales,
    };
  };

  const todayHisaab = summarize(todayOrders, todayPassSales);
  const weekHisaab = summarize(weekOrders, weekPassSales);

  const activeQueue = rows.filter((o) => ['CONFIRMED', 'PRINT_QUEUE', 'PRINTING'].includes(o.status)).length;
  const readyCount = rows.filter((o) => ['PRINTED', 'READY_FOR_PICKUP'].includes(o.status)).length;
  const unverifiedOrder = rows.find(
    (o) => Boolean(o.print_awaiting_verification) && !['DELIVERED', 'CANCELLED', 'REFUNDED'].includes(o.status)
  );

  // Display newest first for partner visibility (urgent active items stay easy to spot via badge)
  const displayOrders = [...rows]
    .sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)))
    .slice(0, 60);

  const entitlements = getShopEntitlements(shop);

  return json({
    ok: true,
    shop,
    entitlements,
    plans: Object.values(SHOP_PLANS),
    agentOnline: isAgentOnline(shop.agent_last_seen_at),
    pausedOrderId: unverifiedOrder?.id || null,
    pausedReason: unverifiedOrder
      ? `Printer queue paused until output for ${unverifiedOrder.token_number || unverifiedOrder.id} is confirmed.`
      : null,
    stats: {
      todayOrders: todayHisaab.orders,
      todayRevenue: todayHisaab.totalRevenue + todayHisaab.passSales,
      activeQueue,
      readyCount,
    },
    hisaab: {
      todayDate: today,
      today: todayHisaab,
      last7Days: weekHisaab,
    },
    passes,
    orders: displayOrders.map((o) => ({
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
      printedAt: o.printed_at || null,
    })),
  });
};

export const POST: APIRoute = async ({ request }) => {
  const env = cfEnv as unknown as DbEnv & { SESSION_SECRET?: string; UPLOADS?: R2Bucket };
  if (!env?.DB) return json({ error: 'Database unavailable' }, 503);

  const session = await getPartnerFromRequest(request, env);
  if (!session) return json({ error: 'Unauthorized' }, 401);

  let body: Record<string, any> = {};
  try {
    body = await request.json();
  } catch {
    return json({ error: 'Invalid JSON request' }, 400);
  }

  const action = String(body.action || '').trim();

  if (action === 'update_settings') {
    const updates: Record<string, any> = {};
    if (typeof body.auto_print === 'boolean') updates.auto_print = body.auto_print;
    if (typeof body.allow_pay_at_counter === 'boolean') updates.allow_pay_at_counter = body.allow_pay_at_counter;
    if (typeof body.bw_price === 'number' && Number.isFinite(body.bw_price) && body.bw_price >= 0.25 && body.bw_price <= 500) {
      updates.bw_price = body.bw_price;
    }
    if (typeof body.color_price === 'number' && Number.isFinite(body.color_price) && body.color_price >= 0.25 && body.color_price <= 500) {
      updates.color_price = body.color_price;
    }
    if (typeof body.id_card_price === 'number' && Number.isFinite(body.id_card_price) && body.id_card_price >= 1 && body.id_card_price <= 500) {
      updates.id_card_price = body.id_card_price;
    }
    if (typeof body.passport_sheet_price === 'number' && Number.isFinite(body.passport_sheet_price) && body.passport_sheet_price >= 1 && body.passport_sheet_price <= 1000) {
      updates.passport_sheet_price = body.passport_sheet_price;
    }
    if (typeof body.upi_id === 'string') {
      updates.upi_id = body.upi_id.trim().slice(0, 80) || null;
    }
    if (Array.isArray(body.addons)) {
      const cleaned = parseShopAddons(JSON.stringify(body.addons));
      updates.addons_json = JSON.stringify(cleaned);
    }
    await updateShopSettings(env, session.shopId, updates);
    const updatedShop = await getShopById(env, session.shopId);
    return json({ ok: true, shop: updatedShop });
  }

  if (action === 'topup_pass') {
    const currentShop = await getShopById(env, session.shopId);
    const ent = currentShop ? getShopEntitlements(currentShop) : null;
    if (!ent?.canPrintPasses) {
      return json({ error: 'Prepaid Print Passes require the Advanced plan (or active 15-day trial).' }, 403);
    }
    const phoneCheck = validateIndianPhone(String(body.phone || ''));
    const customerName = String(body.customerName || '').trim().slice(0, 80);
    const bwCredits = Math.max(0, Math.min(10000, Math.floor(Number(body.bwCredits) || 0)));
    const colorCredits = Math.max(0, Math.min(10000, Math.floor(Number(body.colorCredits) || 0)));
    const amountPaid = Math.max(0, Math.min(100000, Number(body.amountPaid) || 0));

    if (!phoneCheck.valid || !phoneCheck.normalized) {
      return json({ error: 'Enter a valid 10-digit Indian mobile number.' }, 400);
    }
    if (!customerName || customerName.length < 2) {
      return json({ error: 'Enter customer name.' }, 400);
    }
    if (bwCredits + colorCredits <= 0) {
      return json({ error: 'Add at least 1 B&W or Color page credit.' }, 400);
    }

    const pass = await topUpShopPass(env, {
      shopId: session.shopId,
      phone: phoneCheck.normalized,
      customerName,
      bwCredits,
      colorCredits,
      amountPaid,
    });
    return json({ ok: true, pass });
  }

  if (action === 'rotate_token') {
    const agentToken = await rotateShopAgentToken(env, session.shopId);
    return json({ ok: true, agentToken });
  }

  // Order-level partner actions (strictly scoped to session.shopId)
  const orderId = String(body.orderId || '').trim();
  if (!orderId) return json({ error: 'Missing orderId' }, 400);

  const order = await env.DB.prepare('SELECT * FROM orders WHERE id = ? AND shop_id = ? AND is_deleted = 0 LIMIT 1')
    .bind(orderId, session.shopId)
    .first<Order>();
  if (!order) return json({ error: 'Order not found for your shop' }, 404);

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
    return json({ ok: true, orderId: order.id, status: 'READY_FOR_PICKUP' });
  }

  if (action === 'mark_collected') {
    await updateOrder(env, order.id, { status: 'DELIVERED', payment_status: 'paid', print_awaiting_verification: false });
    await deleteOrderFile(env, order.stored_filename);
    return json({ ok: true, orderId: order.id, status: 'DELIVERED', paymentStatus: 'paid' });
  }

  if (action === 'stop_print') {
    await updateOrder(env, order.id, { print_stop_requested: true });
    return json({ ok: true, orderId: order.id, stopRequested: true });
  }

  if (action === 'cancel') {
    await updateOrder(env, order.id, { status: 'CANCELLED', print_stop_requested: true, print_awaiting_verification: false });
    await deleteOrderFile(env, order.stored_filename);
    return json({ ok: true, orderId: order.id, status: 'CANCELLED' });
  }

  return json({ error: 'Unsupported partner action' }, 400);
};
