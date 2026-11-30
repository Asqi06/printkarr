import type { APIRoute } from 'astro';
import { env as cfEnv } from 'cloudflare:workers';
import type { DbEnv } from '../../../lib/db';
import { toPaise } from '../../../lib/compliance';
import {
  SHOP_PLANS,
  activateShopPlan,
  getPartnerFromRequest,
  getShopById,
  type PaidShopPlanKey,
} from '../../../lib/shops';

export const prerender = false;

const JSON_HEADERS = { 'Content-Type': 'application/json' };
const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: JSON_HEADERS });

async function verifyRazorpaySignature(
  razorpayOrderId: string,
  razorpayPaymentId: string,
  signature: string,
  secret: string
): Promise<boolean> {
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const mac = await crypto.subtle.sign(
    'HMAC',
    key,
    new TextEncoder().encode(`${razorpayOrderId}|${razorpayPaymentId}`)
  );
  const expected = Array.from(new Uint8Array(mac), (b) => b.toString(16).padStart(2, '0')).join('');
  if (expected.length !== signature.length) return false;
  let diff = 0;
  for (let i = 0; i < expected.length; i++) diff |= expected.charCodeAt(i) ^ signature.charCodeAt(i);
  return diff === 0;
}

export const POST: APIRoute = async ({ request }) => {
  const env = cfEnv as unknown as DbEnv & Record<string, string | undefined>;
  if (!env?.DB) return json({ error: 'Database unavailable' }, 503);

  const session = await getPartnerFromRequest(request, env);
  if (!session) return json({ error: 'Please sign in to your Partner Counter first.' }, 401);

  const shop = await getShopById(env, session.shopId);
  if (!shop) return json({ error: 'Shop not found.' }, 404);

  let body: Record<string, any> = {};
  try {
    body = await request.json();
  } catch {
    return json({ error: 'Invalid JSON request' }, 400);
  }

  const keyId = String(env.RAZORPAY_KEY_ID || import.meta.env.RAZORPAY_KEY_ID || '').trim();
  const keySecret = String(env.RAZORPAY_KEY_SECRET || import.meta.env.RAZORPAY_KEY_SECRET || '').trim();

  // Verify completed Razorpay payment & activate 30-day plan
  if (body.action === 'verify') {
    const paymentRowId = String(body.paymentRowId || '').trim();
    const rzOrderId = String(body.razorpay_order_id || '').trim();
    const rzPaymentId = String(body.razorpay_payment_id || '').trim();
    const rzSignature = String(body.razorpay_signature || '').trim();
    if (!paymentRowId || !rzOrderId || !rzPaymentId || !rzSignature || !keySecret) {
      return json({ error: 'Incomplete payment verification data.' }, 400);
    }

    const ok = await verifyRazorpaySignature(rzOrderId, rzPaymentId, rzSignature, keySecret);
    if (!ok) {
      await env.DB.prepare(`UPDATE shop_subscription_payments SET status = 'failed' WHERE id = ? AND shop_id = ?`)
        .bind(paymentRowId, shop.id)
        .run();
      return json({ error: 'Payment signature verification failed.' }, 400);
    }

    const row = await env.DB.prepare(
      `SELECT id, plan, amount FROM shop_subscription_payments WHERE id = ? AND shop_id = ? AND razorpay_order_id = ? LIMIT 1`
    )
      .bind(paymentRowId, shop.id, rzOrderId)
      .first<{ id: string; plan: PaidShopPlanKey; amount: number }>();

    if (!row) return json({ error: 'Subscription order record not found.' }, 404);

    const { periodStartsAt, periodEndsAt } = await activateShopPlan(env, shop.id, row.plan, 30);
    await env.DB.prepare(
      `UPDATE shop_subscription_payments
       SET status = 'paid', razorpay_payment_id = ?, period_starts_at = ?, period_ends_at = ?
       WHERE id = ?`
    )
      .bind(rzPaymentId, periodStartsAt, periodEndsAt, row.id)
      .run();

    return json({
      ok: true,
      plan: row.plan,
      periodEndsAt,
      message: `${SHOP_PLANS[row.plan].name} plan activated for 30 days!`,
    });
  }

  // Initiate monthly Razorpay order for Basic / Premium / Advanced
  const planKey = String(body.plan || '').trim().toLowerCase() as PaidShopPlanKey;
  if (!Object.prototype.hasOwnProperty.call(SHOP_PLANS, planKey)) {
    return json({ error: 'Invalid plan selected. Choose basic, premium, or advanced.' }, 400);
  }

  if (!keyId || !keySecret) {
    return json({ error: 'Online billing is not configured yet. Contact PrintKarr support on +91 90167 03180.' }, 503);
  }

  const plan = SHOP_PLANS[planKey];
  const amountPaise = toPaise(plan.monthlyPrice);
  const paymentRowId = `SUB-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;

  const rzRes = await fetch('https://api.razorpay.com/v1/orders', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Basic ${btoa(`${keyId}:${keySecret}`)}`,
    },
    body: JSON.stringify({
      amount: amountPaise,
      currency: 'INR',
      receipt: paymentRowId,
      notes: { shop_id: shop.id, shop_slug: shop.slug, plan: planKey },
    }),
  });
  const rzData = (await rzRes.json()) as any;
  if (!rzRes.ok || !rzData?.id) {
    return json({ error: rzData?.error?.description || 'Could not initiate Razorpay checkout.' }, 502);
  }

  await env.DB.prepare(
    `INSERT INTO shop_subscription_payments (id, shop_id, plan, amount, razorpay_order_id, status, created_at)
     VALUES (?, ?, ?, ?, ?, 'pending', ?)`
  )
    .bind(paymentRowId, shop.id, planKey, plan.monthlyPrice, rzData.id, new Date().toISOString())
    .run();

  return json({
    ok: true,
    paymentRowId,
    plan: planKey,
    planName: plan.name,
    amount: plan.monthlyPrice,
    amountPaise: rzData.amount,
    razorpayOrderId: rzData.id,
    keyId,
    customer: { name: shop.owner_name, contact: shop.phone },
  });
};
