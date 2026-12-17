import { afterEach, describe, expect, it, vi } from 'vitest';
import { verifyRazorpayOrderPayment, verifyRazorpayWebhookSignature } from './razorpay';

afterEach(() => {
  vi.restoreAllMocks();
});

async function signRazorpay(orderId: string, paymentId: string, secret: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const mac = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(`${orderId}|${paymentId}`));
  return Array.from(new Uint8Array(mac), (b) => b.toString(16).padStart(2, '0')).join('');
}

describe('verifyRazorpayOrderPayment', () => {
  const runtime = {
    RAZORPAY_KEY_ID: 'rzp_test_key',
    RAZORPAY_KEY_SECRET: 'rzp_test_secret_12345',
  };

  it('rejects valid Razorpay signature when receipt belongs to another order or amount is underpaid', async () => {
    const sig = await signRazorpay('order_cheap', 'pay_cheap', runtime.RAZORPAY_KEY_SECRET);

    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string) => {
        if (url.includes('/v1/orders/')) {
          return new Response(
            JSON.stringify({ id: 'order_cheap', receipt: 'PK-CHEAP1', amount: 200, amount_paid: 200 }),
            { status: 200 }
          );
        }
        return new Response(
          JSON.stringify({ id: 'pay_cheap', order_id: 'order_cheap', status: 'captured', amount: 200 }),
          { status: 200 }
        );
      })
    );

    // Replay against expensive order PK-EXP999 must fail receipt check
    const replayRes = await verifyRazorpayOrderPayment(runtime, {
      razorpayOrderId: 'order_cheap',
      razorpayPaymentId: 'pay_cheap',
      razorpaySignature: sig,
      expectedReceipt: 'PK-EXP999',
      minAmountPaise: 50000,
    });
    expect(replayRes.ok).toBe(false);

    // Same receipt but underpaid amount must fail amount check
    const underpaidRes = await verifyRazorpayOrderPayment(runtime, {
      razorpayOrderId: 'order_cheap',
      razorpayPaymentId: 'pay_cheap',
      razorpaySignature: sig,
      expectedReceipt: 'PK-CHEAP1',
      minAmountPaise: 50000,
    });
    expect(underpaidRes.ok).toBe(false);
  });

  it('accepts captured Razorpay payment matching receipt and full amount', async () => {
    const sig = await signRazorpay('order_ok', 'pay_ok', runtime.RAZORPAY_KEY_SECRET);

    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string) => {
        if (url.includes('/v1/orders/')) {
          return new Response(
            JSON.stringify({ id: 'order_ok', receipt: 'PK-GOOD01', amount: 14500, amount_paid: 14500 }),
            { status: 200 }
          );
        }
        return new Response(
          JSON.stringify({ id: 'pay_ok', order_id: 'order_ok', status: 'captured', amount: 14500 }),
          { status: 200 }
        );
      })
    );

    const okRes = await verifyRazorpayOrderPayment(runtime, {
      razorpayOrderId: 'order_ok',
      razorpayPaymentId: 'pay_ok',
      razorpaySignature: sig,
      expectedReceipt: 'PK-GOOD01',
      minAmountPaise: 14500,
    });
    expect(okRes).toEqual({ ok: true, paidPaise: 14500 });
  });
});

describe('verifyRazorpayWebhookSignature', () => {
  it('verifies valid webhook HMAC-SHA256 signature and rejects tampered payload', async () => {
    const secret = 'whsec_test_987654321';
    const rawBody = JSON.stringify({ event: 'payment.captured', payload: { payment: { entity: { id: 'pay_1', notes: { orderId: 'PK-123' } } } } });
    const key = await crypto.subtle.importKey(
      'raw',
      new TextEncoder().encode(secret),
      { name: 'HMAC', hash: 'SHA-256' },
      false,
      ['sign']
    );
    const mac = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(rawBody));
    const sig = Array.from(new Uint8Array(mac), (b) => b.toString(16).padStart(2, '0')).join('');

    expect(await verifyRazorpayWebhookSignature(rawBody, sig, secret)).toBe(true);
    expect(await verifyRazorpayWebhookSignature(rawBody + ' ', sig, secret)).toBe(false);
    expect(await verifyRazorpayWebhookSignature(rawBody, 'bad_sig', secret)).toBe(false);
  });
});
