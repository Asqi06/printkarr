import type { APIRoute } from 'astro';
import { env as cfEnv } from 'cloudflare:workers';
import { verifyRazorpayWebhookSignature } from '../../../lib/razorpay';
import { updateOrder, type DbEnv } from '../../../lib/db';

export const prerender = false;

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

/**
 * Razorpay Webhook Reconciliation Endpoint (Master Prompt §5 Edge Case):
 * Reconciles payment.captured / order.paid / payment.failed even if user closed browser or APK before callback.
 */
export const POST: APIRoute = async ({ request }) => {
  const runtime = cfEnv as unknown as DbEnv & Record<string, string | undefined>;
  const webhookSecret = String(
    runtime?.RAZORPAY_WEBHOOK_SECRET || import.meta.env.RAZORPAY_WEBHOOK_SECRET || ''
  ).trim();

  if (!webhookSecret) {
    return json({ error: 'Razorpay webhook secret not configured' }, 503);
  }

  const rawBody = await request.text();
  const signature = request.headers.get('X-Razorpay-Signature') || request.headers.get('x-razorpay-signature') || '';

  const valid = await verifyRazorpayWebhookSignature(rawBody, signature, webhookSecret);
  if (!valid) {
    return json({ error: 'Invalid webhook signature' }, 401);
  }

  let event: any = null;
  try {
    event = JSON.parse(rawBody);
  } catch {
    return json({ error: 'Invalid JSON payload' }, 400);
  }

  const eventType = String(event?.event || '');
  const paymentEntity = event?.payload?.payment?.entity || {};
  const orderEntity = event?.payload?.order?.entity || {};
  const orderId = String(
    paymentEntity?.notes?.orderId ||
      orderEntity?.receipt ||
      paymentEntity?.receipt ||
      ''
  ).trim();

  if (!orderId || !runtime?.DB) {
    return json({ ok: true, ignored: true, reason: !orderId ? 'missing_order_id' : 'db_unbound' });
  }

  const now = new Date().toISOString();

  if (eventType === 'payment.captured' || eventType === 'order.paid') {
    const existing = await runtime.DB.prepare(
      'SELECT id, purchase_id, status, payment_status FROM orders WHERE id = ? LIMIT 1'
    )
      .bind(orderId)
      .first<any>();

    if (!existing) {
      return json({ ok: true, reconciled: false, reason: 'order_not_found' });
    }

    // Idempotent: already confirmed/paid
    if (existing.payment_status === 'paid' && !['CREATED', 'PAYMENT_PENDING'].includes(String(existing.status))) {
      return json({ ok: true, alreadyReconciled: true, orderId });
    }

    const method = paymentEntity?.method === 'upi' ? 'upi' : 'razorpay';
    if (existing.purchase_id) {
      await runtime.DB.prepare(
        `UPDATE orders SET status = 'CONFIRMED', payment_status = 'paid', payment_method = ?, updated_at = ? WHERE purchase_id = ?`
      )
        .bind(method, now, existing.purchase_id)
        .run();
      await runtime.DB.prepare(
        `UPDATE purchases SET status = 'CONFIRMED', payment_status = 'paid', payment_method = ?, updated_at = ? WHERE id = ?`
      )
        .bind(method, now, existing.purchase_id)
        .run();
    } else {
      await updateOrder(runtime, orderId, {
        status: 'CONFIRMED',
        payment_status: 'paid',
        payment_method: method,
      });
    }

    return json({ ok: true, reconciled: true, orderId, eventType });
  }

  if (eventType === 'payment.failed') {
    const existing = await runtime.DB.prepare(
      'SELECT id, status, payment_status FROM orders WHERE id = ? LIMIT 1'
    )
      .bind(orderId)
      .first<any>();

    if (existing && ['CREATED', 'PAYMENT_PENDING'].includes(String(existing.status))) {
      await updateOrder(runtime, orderId, {
        status: 'PAYMENT_FAILED',
        payment_status: 'failed',
      });
      return json({ ok: true, markedFailed: true, orderId });
    }
  }

  return json({ ok: true, ignored: true, eventType });
};
