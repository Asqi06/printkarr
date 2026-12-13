import type { APIRoute } from 'astro';
import { env as cfEnv } from 'cloudflare:workers';
import { resolveMobileCustomer, type DbEnv } from '../../../../lib/db';
import {
  createWalletTopupRazorpayOrder,
  verifyAndCreditWalletTopup,
} from '../../../../lib/razorpay';
import {
  fetchCustomerWalletSnapshot,
  mobileJsonResponse,
  mobileOptionsResponse,
  normalizeIndianPhone10,
} from '../../../../lib/mobile/customer-sync';

export const prerender = false;

export const OPTIONS: APIRoute = async () => mobileOptionsResponse();
const json = (data: unknown, status = 200) => mobileJsonResponse(data, status);

export const GET: APIRoute = async ({ url }) => {
  const runtime = cfEnv as unknown as DbEnv;
  if (!runtime?.DB) return json({ error: 'Database unavailable' }, 503);

  const snap = await fetchCustomerWalletSnapshot(runtime, url.searchParams.get('phone') || '');
  return json({
    ok: true,
    serverTime: new Date().toISOString(),
    ...snap,
  });
};

export const POST: APIRoute = async ({ request }) => {
  const runtime = cfEnv as unknown as DbEnv & Record<string, string | undefined>;
  if (!runtime?.DB) return json({ error: 'Database unavailable' }, 503);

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
      normalizePhoneFn: normalizeIndianPhone10,
    });
    if (!result.ok) {
      return json({ error: result.error }, result.status);
    }
    return json(result);
  }

  const phone = normalizeIndianPhone10(String(body.phone || ''));
  if (!phone) {
    return json({ error: 'Save your 10-digit Indian mobile number before adding wallet balance.' }, 400);
  }

  const user = await resolveMobileCustomer(runtime, phone, String(body.name || ''), true);
  if (!user) {
    return json({ error: 'Could not create customer wallet account.' }, 500);
  }

  const orderRes = await createWalletTopupRazorpayOrder(runtime, {
    customerId: user.id,
    amount: Number(body.amount || 0),
    offerId: typeof body.offerId === 'string' ? body.offerId : undefined,
    phone,
  });
  if (!orderRes.ok) {
    return json({ error: orderRes.error }, orderRes.status);
  }

  return json(orderRes);
};
