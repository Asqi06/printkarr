import {
  createWallet,
  createWalletTransaction,
  getSettings,
  getWallet,
  resolveMobileCustomer,
  updateWalletBalance,
  type DbEnv,
  type WalletOffer,
} from './db';
import { processReferralOnWalletTopup } from './referrals';

export const WALLET_DEFAULT_OFFERS: WalletOffer[] = [
  { id: 'w1', name: 'Starter', amount: 49, bonus: 10, validity_days: 90, free_files: 0, enabled: true },
  { id: 'w2', name: 'Regular', amount: 99, bonus: 11, validity_days: 90, free_files: 0, enabled: true },
  { id: 'w3', name: 'Popular', amount: 199, bonus: 26, validity_days: 90, free_files: 0, enabled: true },
  { id: 'w4', name: 'Pro', amount: 499, bonus: 76, validity_days: 90, free_files: 2, enabled: true },
  { id: 'w5', name: 'Max', amount: 799, bonus: 151, validity_days: 90, free_files: 5, enabled: true },
];

export function getRazorpayCreds(runtime: Record<string, any>) {
  const keyId = String(runtime?.RAZORPAY_KEY_ID || import.meta.env.RAZORPAY_KEY_ID || '').trim();
  const keySecret = String(runtime?.RAZORPAY_KEY_SECRET || import.meta.env.RAZORPAY_KEY_SECRET || '').trim();
  return { keyId, keySecret, ready: Boolean(keyId && keySecret) };
}

export async function createRazorpayOrder(
  runtime: Record<string, any>,
  opts: { amountPaise: number; receipt: string; notes?: Record<string, string> }
): Promise<{ ok: true; order: { id: string; amount: number; currency: string } } | { ok: false; error: string }> {
  const { keyId, keySecret, ready } = getRazorpayCreds(runtime);
  if (!ready) return { ok: false, error: 'Razorpay credentials not configured' };
  try {
    const auth = btoa(`${keyId}:${keySecret}`);
    const res = await fetch('https://api.razorpay.com/v1/orders', {
      method: 'POST',
      headers: {
        Authorization: `Basic ${auth}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        amount: Math.max(100, Math.round(opts.amountPaise)),
        currency: 'INR',
        receipt: opts.receipt.slice(0, 40),
        notes: opts.notes || {},
      }),
    });
    const data = (await res.json()) as any;
    if (!res.ok || !data?.id) {
      return { ok: false, error: data?.error?.description || 'Failed to create Razorpay order' };
    }
    return { ok: true, order: { id: data.id, amount: Number(data.amount), currency: data.currency || 'INR' } };
  } catch (err) {
    return { ok: false, error: String((err as Error)?.message || 'Razorpay network error') };
  }
}

export async function verifyRazorpaySignature(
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
  const expected = Array.from(new Uint8Array(mac))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
  if (expected.length !== signature.length) return false;
  let diff = 0;
  for (let i = 0; i < expected.length; i++) {
    diff |= expected.charCodeAt(i) ^ signature.charCodeAt(i);
  }
  return diff === 0;
}

export async function verifyRazorpayWebhookSignature(
  rawBody: string,
  signature: string,
  webhookSecret: string
): Promise<boolean> {
  if (!rawBody || !signature || !webhookSecret) return false;
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(webhookSecret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const mac = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(rawBody));
  const expected = Array.from(new Uint8Array(mac))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
  if (expected.length !== signature.length) return false;
  let diff = 0;
  for (let i = 0; i < expected.length; i++) {
    diff |= expected.charCodeAt(i) ^ signature.charCodeAt(i);
  }
  return diff === 0;
}

export async function getActiveWalletOffers(runtime: DbEnv): Promise<WalletOffer[]> {
  const settings = await getSettings(runtime).catch(() => null);
  const configured = settings?.campaign?.wallets?.filter((w) => w.enabled);
  return configured && configured.length > 0 ? configured : WALLET_DEFAULT_OFFERS;
}

export async function createWalletTopupRazorpayOrder(
  runtime: DbEnv & Record<string, any>,
  opts: {
    customerId: string;
    amount: number;
    offerId?: string;
    phone?: string;
  }
) {
  const { keyId, keySecret, ready } = getRazorpayCreds(runtime);
  if (!ready) {
    return { ok: false as const, status: 503, error: 'Razorpay payment gateway is not configured on the server.' };
  }

  const reqAmount = Math.round(Number(opts.amount || 0) * 100) / 100;
  if (!Number.isFinite(reqAmount) || reqAmount < 10 || reqAmount > 25000) {
    return { ok: false as const, status: 400, error: 'Wallet recharge amount must be between ₹10 and ₹25,000.' };
  }

  const offers = await getActiveWalletOffers(runtime);
  const matchingOffer = offers.find(
    (w) => (opts.offerId && w.id === opts.offerId) || Math.abs(w.amount - reqAmount) < 0.01
  );
  const bonusAmount =
    matchingOffer && Math.abs(matchingOffer.amount - reqAmount) < 0.01
      ? Math.max(0, Number(matchingOffer.bonus || 0))
      : 0;

  const topupId = `WLT-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
  const amountPaise = Math.max(1000, Math.round(reqAmount * 100));

  const rzRes = await fetch('https://api.razorpay.com/v1/orders', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Basic ${btoa(`${keyId}:${keySecret}`)}`,
    },
    body: JSON.stringify({
      amount: amountPaise,
      currency: 'INR',
      receipt: topupId,
      notes: {
        purpose: 'wallet_topup',
        customer_id: opts.customerId,
        phone: opts.phone || '',
        topup_amount: String(reqAmount),
        bonus_amount: String(bonusAmount),
      },
    }),
  });
  const rzData = (await rzRes.json()) as any;
  if (!rzRes.ok || !rzData?.id) {
    return {
      ok: false as const,
      status: 502,
      error: rzData?.error?.description || 'Could not start Razorpay wallet checkout.',
    };
  }

  return {
    ok: true as const,
    topupId,
    razorpayOrderId: String(rzData.id),
    keyId,
    amountPaise: Number(rzData.amount || amountPaise),
    topupAmount: reqAmount,
    bonusAmount,
    totalCredit: Math.round((reqAmount + bonusAmount) * 100) / 100,
  };
}

export async function verifyAndCreditWalletTopup(
  runtime: DbEnv & Record<string, any>,
  opts: {
    razorpayOrderId: string;
    razorpayPaymentId: string;
    razorpaySignature: string;
    expectedCustomerId?: string;
    normalizePhoneFn?: (raw: string) => string | null;
  }
) {
  const { keyId, keySecret, ready } = getRazorpayCreds(runtime);
  if (!ready) {
    return { ok: false as const, status: 503, error: 'Razorpay payment gateway is not configured on the server.' };
  }

  const rzOrderId = String(opts.razorpayOrderId || '').trim();
  const rzPaymentId = String(opts.razorpayPaymentId || '').trim();
  const rzSignature = String(opts.razorpaySignature || '').trim();
  if (!rzOrderId || !rzPaymentId || !rzSignature) {
    return { ok: false as const, status: 400, error: 'Incomplete Razorpay verification payload.' };
  }

  const sigOk = await verifyRazorpaySignature(rzOrderId, rzPaymentId, rzSignature, keySecret);
  if (!sigOk) {
    return { ok: false as const, status: 400, error: 'Razorpay payment signature verification failed.' };
  }

  // Idempotent guard against duplicate credits for the same Razorpay payment ID
  const existingTx = await runtime.DB.prepare(
    'SELECT customer_id, balance_after FROM wallet_transactions WHERE order_id = ? LIMIT 1'
  )
    .bind(rzPaymentId)
    .first<{ customer_id: string; balance_after: number }>();

  if (existingTx) {
    if (opts.expectedCustomerId && existingTx.customer_id !== opts.expectedCustomerId) {
      return { ok: false as const, status: 403, error: 'Payment does not belong to this customer account.' };
    }
    const latestWallet = await getWallet(runtime, existingTx.customer_id);
    return {
      ok: true as const,
      alreadyCredited: true,
      customerId: existingTx.customer_id,
      balance: Math.round(Number(latestWallet?.balance ?? existingTx.balance_after) * 100) / 100,
    };
  }

  // Fetch authoritative Razorpay order details (ignores any client-submitted amount/bonus)
  const orderRes = await fetch(`https://api.razorpay.com/v1/orders/${encodeURIComponent(rzOrderId)}`, {
    headers: { Authorization: `Basic ${btoa(`${keyId}:${keySecret}`)}` },
  });
  const orderData = (await orderRes.json()) as any;
  if (!orderRes.ok || !orderData?.id) {
    return { ok: false as const, status: 502, error: 'Could not verify Razorpay wallet order status.' };
  }

  // Verify the payment actually belongs to this order & succeeded/captured/authorized via Payments API
  const payRes = await fetch(`https://api.razorpay.com/v1/payments/${encodeURIComponent(rzPaymentId)}`, {
    headers: { Authorization: `Basic ${btoa(`${keyId}:${keySecret}`)}` },
  }).catch(() => null);
  if (payRes && payRes.ok) {
    const payData = (await payRes.json().catch(() => null)) as any;
    if (payData && payData.order_id && payData.order_id !== rzOrderId) {
      return { ok: false as const, status: 400, error: 'Razorpay payment does not match order.' };
    }
    if (payData && !['captured', 'authorized'].includes(String(payData.status || ''))) {
      return { ok: false as const, status: 400, error: `Payment status is ${payData.status || 'incomplete'}.` };
    }
  }

  const notes = orderData.notes || {};
  let customerId = String(notes.customer_id || '').trim();
  if (!customerId && opts.normalizePhoneFn) {
    const phoneFromNotes = opts.normalizePhoneFn(String(notes.phone || ''));
    if (phoneFromNotes) {
      const u = await resolveMobileCustomer(runtime, phoneFromNotes, undefined, true);
      if (u) customerId = u.id;
    }
  }
  if (!customerId && opts.expectedCustomerId) {
    customerId = opts.expectedCustomerId;
  }
  if (!customerId) {
    return { ok: false as const, status: 400, error: 'Could not resolve customer wallet account for this payment.' };
  }
  if (opts.expectedCustomerId && customerId !== opts.expectedCustomerId) {
    return { ok: false as const, status: 403, error: 'Payment account mismatch.' };
  }

  await createWallet(runtime, customerId);
  const paidAmount = Math.round(Number(orderData.amount || 0)) / 100;
  const bonusAmount = Math.max(0, Math.round(Number(notes.bonus_amount || 0) * 100) / 100);
  const totalCredit = Math.round((paidAmount + bonusAmount) * 100) / 100;

  await updateWalletBalance(runtime, customerId, totalCredit);
  const updatedWallet = await getWallet(runtime, customerId);
  const finalBalance = Math.round(Number(updatedWallet?.balance || 0) * 100) / 100;

  await createWalletTransaction(runtime, {
    customer_id: customerId,
    type: 'topup',
    amount: paidAmount,
    balance_after: Math.round((finalBalance - bonusAmount) * 100) / 100,
    order_id: rzPaymentId,
    description: `Razorpay wallet top-up (${rzOrderId})`,
  });

  if (bonusAmount > 0) {
    await createWalletTransaction(runtime, {
      customer_id: customerId,
      type: 'bonus',
      amount: bonusAmount,
      balance_after: finalBalance,
      order_id: rzOrderId,
      description: `Prepaid bonus credit on ₹${paidAmount} recharge`,
    });
  }

  let referralBonus = 0;
  let postBalance = finalBalance;
  try {
    const refOutcome = await processReferralOnWalletTopup(runtime as unknown as DbEnv, customerId, paidAmount, rzPaymentId);
    if (refOutcome.rewarded && refOutcome.bonus > 0) {
      referralBonus = refOutcome.bonus;
      const latest = await getWallet(runtime as unknown as DbEnv, customerId);
      postBalance = Math.round(Number(latest?.balance ?? (finalBalance + referralBonus)) * 100) / 100;
    }
  } catch {
    // Referral credit failure must never block verified wallet top-up response
  }

  return {
    ok: true as const,
    customerId,
    credited: Math.round((totalCredit + referralBonus) * 100) / 100,
    paidAmount,
    bonusAmount,
    referralBonus,
    balance: postBalance,
  };
}

export async function verifyRazorpayOrderPayment(
  runtime: Record<string, any>,
  opts: {
    razorpayOrderId: string;
    razorpayPaymentId: string;
    razorpaySignature: string;
    expectedReceipt?: string;
    minAmountPaise: number;
  }
): Promise<{ ok: true; paidPaise: number } | { ok: false; status: number; error: string }> {
  const { keyId, keySecret, ready } = getRazorpayCreds(runtime);
  if (!ready) {
    return { ok: false, status: 503, error: 'Razorpay payment gateway is not configured on the server.' };
  }

  const rzOrderId = String(opts.razorpayOrderId || '').trim();
  const rzPaymentId = String(opts.razorpayPaymentId || '').trim();
  const rzSignature = String(opts.razorpaySignature || '').trim();
  if (!rzOrderId || !rzPaymentId || !rzSignature) {
    return { ok: false, status: 400, error: 'Incomplete Razorpay verification payload.' };
  }

  const sigOk = await verifyRazorpaySignature(rzOrderId, rzPaymentId, rzSignature, keySecret);
  if (!sigOk) {
    return { ok: false, status: 400, error: 'Payment signature verification failed.' };
  }

  const authHeader = `Basic ${btoa(`${keyId}:${keySecret}`)}`;
  const [orderRes, payRes] = await Promise.all([
    fetch(`https://api.razorpay.com/v1/orders/${encodeURIComponent(rzOrderId)}`, {
      headers: { Authorization: authHeader },
    }),
    fetch(`https://api.razorpay.com/v1/payments/${encodeURIComponent(rzPaymentId)}`, {
      headers: { Authorization: authHeader },
    }),
  ]);

  if (!orderRes.ok || !payRes.ok) {
    return { ok: false, status: 502, error: 'Could not verify payment status with Razorpay. Please retry.' };
  }

  const [orderData, payData] = (await Promise.all([orderRes.json(), payRes.json()])) as [any, any];
  if (!orderData?.id || orderData.id !== rzOrderId) {
    return { ok: false, status: 400, error: 'Razorpay order record mismatch.' };
  }

  if (opts.expectedReceipt && String(orderData.receipt || '').trim() !== opts.expectedReceipt) {
    return { ok: false, status: 400, error: 'Razorpay payment does not belong to this order.' };
  }

  if (!payData?.id || payData.order_id !== rzOrderId) {
    return { ok: false, status: 400, error: 'Razorpay payment does not match this checkout order.' };
  }

  if (!['captured', 'authorized'].includes(String(payData.status || '').toLowerCase())) {
    return { ok: false, status: 400, error: `Payment status is ${payData.status || 'incomplete'}.` };
  }

  const paidPaise = Number(payData.amount || orderData.amount_paid || 0);
  if (!Number.isFinite(paidPaise) || paidPaise < Math.max(100, Math.floor(opts.minAmountPaise))) {
    return { ok: false, status: 400, error: 'Paid amount is less than the order total.' };
  }

  return { ok: true, paidPaise };
}
