import type { APIRoute } from 'astro';
import { env as cfEnv } from 'cloudflare:workers';
import { getUserFromRequest } from '../../../lib/auth/session';
import { createWallet, getWallet, type DbEnv } from '../../../lib/db';
import {
  createWalletTopupRazorpayOrder,
  getActiveWalletOffers,
  verifyAndCreditWalletTopup,
} from '../../../lib/razorpay';

export const prerender = false;

const JSON_HEADERS = { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' };
const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: JSON_HEADERS });

export const GET: APIRoute = async ({ request }) => {
  const runtime = cfEnv as unknown as DbEnv & Record<string, string | undefined>;
  if (!runtime?.DB) return json({ error: 'Database unavailable' }, 503);

  const user = await getUserFromRequest(request, runtime);
  if (!user || user.role !== 'customer') {
    return json({ error: 'Please sign in to access your wallet.' }, 401);
  }

  const [wallet, offers, txRes] = await Promise.all([
    createWallet(runtime, user.id),
    getActiveWalletOffers(runtime),
    runtime.DB.prepare(
      `SELECT id, type, amount, balance_after, order_id, description, created_at
       FROM wallet_transactions WHERE customer_id = ? ORDER BY created_at DESC LIMIT 25`
    )
      .bind(user.id)
      .all(),
  ]);

  const latest = wallet || (await getWallet(runtime, user.id));
  return json({
    ok: true,
    balance: Math.round(Number(latest?.balance || 0) * 100) / 100,
    offers: offers.map((w) => ({ id: w.id, name: w.name, amount: w.amount, bonus: w.bonus, free_files: w.free_files })),
    transactions: (txRes.results || []).map((t: any) => ({
      id: t.id,
      type: t.type,
      amount: Number(t.amount),
      balance_after: Number(t.balance_after),
      order_id: t.order_id || null,
      description: t.description,
      created_at: t.created_at,
    })),
  });
};

export const POST: APIRoute = async ({ request }) => {
  const runtime = cfEnv as unknown as DbEnv & Record<string, string | undefined>;
  if (!runtime?.DB) return json({ error: 'Database unavailable' }, 503);

  const user = await getUserFromRequest(request, runtime);
  if (!user || user.role !== 'customer') {
    return json({ error: 'Please sign in to add wallet balance.' }, 401);
  }

  let body: Record<string, any> = {};
  try {
    body = await request.json();
  } catch {
    return json({ error: 'Invalid JSON request' }, 400);
  }

  if (body.action === 'verify_topup') {
    const result = await verifyAndCreditWalletTopup(runtime, {
      razorpayOrderId: String(body.razorpay_order_id || ''),
      razorpayPaymentId: String(body.razorpay_payment_id || ''),
      razorpaySignature: String(body.razorpay_signature || ''),
      expectedCustomerId: user.id,
    });
    if (!result.ok) {
      return json({ error: result.error }, result.status);
    }
    return json(result);
  }

  const orderRes = await createWalletTopupRazorpayOrder(runtime, {
    customerId: user.id,
    amount: Number(body.amount || 0),
    offerId: typeof body.offerId === 'string' ? body.offerId : undefined,
    phone: user.phone || undefined,
  });
  if (!orderRes.ok) {
    return json({ error: orderRes.error }, orderRes.status);
  }

  return json({
    ...orderRes,
    prefill: {
      name: user.name || '',
      email: user.email || '',
      contact: user.phone ? `+91${String(user.phone).replace(/\D/g, '').slice(-10)}` : '',
    },
  });
};
