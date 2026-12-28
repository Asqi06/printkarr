import type { APIRoute } from 'astro';
import { env as cfEnv } from 'cloudflare:workers';
import { verifyRazorpayWebhookSignature } from '../../../lib/razorpay';
import {
  createWallet,
  createWalletTransaction,
  getWallet,
  updateOrder,
  updateWalletBalance,
  type DbEnv,
} from '../../../lib/db';
import { toPaise } from '../../../lib/compliance';
import { notifyOrderCreated } from '../../../lib/mobile';
import { sendCustomerOrderConfirmationEmail } from '../../../lib/email';
import { processReferralOnWalletTopup } from '../../../lib/referrals';

export const prerender = false;

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

/**
 * Razorpay Webhook Reconciliation Endpoint:
 * Reconciles payment.captured / order.paid / payment.failed for orders AND wallet top-ups
 * even if the user closed the browser or APK before the client callback completed.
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
  const notes = paymentEntity?.notes || orderEntity?.notes || {};

  if (!runtime?.DB) {
    return json({ ok: false, error: 'db_unbound' }, 503);
  }

  // Reconcile wallet top-ups
  if ((eventType === 'payment.captured' || eventType === 'order.paid') && notes?.purpose === 'wallet_topup') {
    const paymentId = String(paymentEntity?.id || '').trim();
    const rzOrderId = String(paymentEntity?.order_id || orderEntity?.id || '').trim();
    const customerId = String(notes?.customer_id || '').trim();
    const paidPaise = Number(paymentEntity?.amount || orderEntity?.amount_paid || 0);
    if (!paymentId || !customerId || !Number.isFinite(paidPaise) || paidPaise < 1000) {
      return json({ ok: true, ignored: true, reason: 'invalid_wallet_payload' });
    }
    const existingTx = await runtime.DB.prepare(
      'SELECT id FROM wallet_transactions WHERE order_id = ? LIMIT 1'
    ).bind(paymentId).first<any>();
    if (existingTx) {
      return json({ ok: true, alreadyReconciled: true, paymentId });
    }
    await createWallet(runtime, customerId);
    const paidAmount = Math.round(paidPaise) / 100;
    const bonusAmount = Math.max(0, Math.round(Number(notes?.bonus_amount || 0) * 100) / 100);
    const totalCredit = Math.round((paidAmount + bonusAmount) * 100) / 100;
    await updateWalletBalance(runtime, customerId, totalCredit);
    const updatedWallet = await getWallet(runtime, customerId);
    const finalBalance = Math.round(Number(updatedWallet?.balance || 0) * 100) / 100;
    await createWalletTransaction(runtime, {
      customer_id: customerId,
      type: 'topup',
      amount: paidAmount,
      balance_after: Math.round((finalBalance - bonusAmount) * 100) / 100,
      order_id: paymentId,
      description: `Razorpay wallet top-up (${rzOrderId || paymentId})`,
    });
    if (bonusAmount > 0) {
      await createWalletTransaction(runtime, {
        customer_id: customerId,
        type: 'bonus',
        amount: bonusAmount,
        balance_after: finalBalance,
        order_id: rzOrderId || paymentId,
        description: `Prepaid bonus credit on ₹${paidAmount} recharge`,
      });
    }
    await processReferralOnWalletTopup(runtime as unknown as DbEnv, customerId, paidAmount, paymentId).catch(() => null);
    return json({ ok: true, reconciled: true, purpose: 'wallet_topup', paymentId });
  }

  const orderId = String(
    notes?.orderId ||
      orderEntity?.receipt ||
      paymentEntity?.receipt ||
      ''
  ).trim();

  if (!orderId) {
    return json({ ok: true, ignored: true, reason: 'missing_order_id' });
  }

  const now = new Date().toISOString();

  if (eventType === 'payment.captured' || eventType === 'order.paid') {
    const existing = await runtime.DB.prepare(
      `SELECT o.id, o.purchase_id, o.status, o.payment_status, o.total, o.document, o.pages,
              COALESCE(a.name, u.name, 'Customer') AS customer_name, u.email AS customer_email
       FROM orders o
       LEFT JOIN addresses a ON a.id = o.address_id
       LEFT JOIN users u ON u.id = o.customer_id
       WHERE o.id = ? LIMIT 1`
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

    let expectedTotal = Number(existing.total || 0);
    if (existing.purchase_id) {
      const sumRow = await runtime.DB.prepare('SELECT SUM(total) AS total FROM orders WHERE purchase_id = ?')
        .bind(existing.purchase_id).first<{ total: number }>();
      if (sumRow?.total != null) expectedTotal = Number(sumRow.total);
    }
    const paidPaise = Number(paymentEntity?.amount || orderEntity?.amount_paid || 0);
    if (paidPaise > 0 && paidPaise < Math.max(100, toPaise(expectedTotal))) {
      return json({ ok: false, error: 'amount_mismatch', orderId }, 400);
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

    await Promise.allSettled([
      notifyOrderCreated(runtime, {
        orderId,
        customerName: String(existing.customer_name || 'Customer'),
        document: String(existing.document || 'PrintKarr Order'),
        pages: Number(existing.pages || 1),
        total: expectedTotal,
        paymentMethod: method,
      }),
      sendCustomerOrderConfirmationEmail(runtime, existing.customer_email, {
        orderId,
        customerName: existing.customer_name,
        document: existing.document,
        total: expectedTotal,
        paymentMethod: method,
      }),
    ]);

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
