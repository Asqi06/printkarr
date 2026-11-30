import type { APIRoute } from 'astro';
import { env as cfEnv } from 'cloudflare:workers';
import { getUserFromRequest } from '../../../lib/auth/session';
import {
  createAddress,
  createOrder,
  getDraftById,
  getPricing,
  recordConsentAudit,
  updateOrder,
  type DbEnv,
} from '../../../lib/db';
import {
  calculateCouponDiscount,
  calculatePrintPrice,
  calculateDynamicDeliveryFee,
  CHALA_HUB,
} from '../../../lib/pricing';
import { POLICY_VERSION, fromPaise, toPaise, todayInIST } from '../../../lib/compliance';

export const prerender = false;

const JSON_HEADERS = { 'Content-Type': 'application/json' };
const BINDING_FEE_PER_COPY: Record<string, number> = {
  none: 0,
  staple: 5,
  spiral: 30,
  wiro: 45,
  hardcover: 120,
};

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: JSON_HEADERS });
}

function str(v: unknown, maxLen = 200): string {
  return typeof v === 'string' ? v.trim().slice(0, maxLen) : '';
}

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

export const POST: APIRoute = async ({ request, cookies }) => {
  const runtime = cfEnv as unknown as DbEnv & Record<string, string | undefined>;
  if (!runtime?.DB) {
    return json({ error: 'Database unavailable' }, 503);
  }

  let body: Record<string, any> = {};
  try {
    body = await request.json();
  } catch {
    return json({ error: 'Invalid JSON request' }, 400);
  }

  // Handle Razorpay payment verification callback
  if (body.action === 'verify') {
    const orderId = str(body.orderId, 40);
    const rzOrderId = str(body.razorpay_order_id, 80);
    const rzPaymentId = str(body.razorpay_payment_id, 80);
    const rzSignature = str(body.razorpay_signature, 160);
    const keySecret = String(runtime.RAZORPAY_KEY_SECRET || import.meta.env.RAZORPAY_KEY_SECRET || '').trim();

    if (!orderId || !rzOrderId || !rzPaymentId || !rzSignature || !keySecret) {
      return json({ error: 'Incomplete payment verification data.' }, 400);
    }

    const ok = await verifyRazorpaySignature(rzOrderId, rzPaymentId, rzSignature, keySecret);
    if (!ok) {
      await updateOrder(runtime, orderId, { status: 'PAYMENT_FAILED', payment_status: 'failed' });
      return json({ error: 'Payment signature verification failed.' }, 400);
    }

    await updateOrder(runtime, orderId, {
      status: 'CONFIRMED',
      payment_status: 'paid',
      payment_method: 'razorpay',
    });

    const row = await runtime.DB.prepare('SELECT total, gstin FROM orders WHERE id = ?').bind(orderId).first<any>();
    const total = Number(row?.total || 0);
    const gstinParam = row?.gstin ? `&gstin=${encodeURIComponent(row.gstin)}` : '';
    return json({
      ok: true,
      redirectUrl: `/order/success?order=${encodeURIComponent(orderId)}&total=${encodeURIComponent(total.toFixed(2))}${gstinParam}`,
    });
  }

  try {
    const draftId = str(body.draftId, 40);
    if (!draftId) return json({ error: 'Missing draft ID.' }, 400);

    const draft = await getDraftById(runtime, draftId);
    if (!draft) return json({ error: 'Upload draft not found or expired.' }, 404);

    // Ownership check (prevents IDOR across users/guests)
    const sessionUser = await getUserFromRequest(request, runtime);
    const guestCookie = cookies.get('pk_guest')?.value;
    const ownsAsUser = Boolean(draft.customer_id && sessionUser?.id === draft.customer_id);
    const ownsAsGuest = Boolean(!draft.customer_id && draft.guest && guestCookie === draft.guest);
    if (!ownsAsUser && !ownsAsGuest && sessionUser?.role !== 'admin') {
      return json({ error: 'Upload session expired. Please upload your file again.' }, 403);
    }

    // Validate print options
    const printType = body.print_type === 'color' ? 'color' : 'bw';
    const sides = body.sides === 'double' ? 'double' : 'single';
    const paperGsm = body.paper_gsm === '100gsm' ? '100gsm' : '75gsm';
    const orientation = body.orientation === 'landscape' ? 'landscape' : 'portrait';
    const binding = Object.prototype.hasOwnProperty.call(BINDING_FEE_PER_COPY, body.binding)
      ? String(body.binding)
      : 'none';
    const copies = Math.min(500, Math.max(1, Math.floor(Number(body.copies) || 1)));
    const notes = str(body.notes, 300);

    // Validate delivery contact details
    const name = str(body.name, 80);
    const phone = str(body.phone, 20);
    const deliveryMode = ['address', 'pickup', 'express'].includes(body.delivery_mode) ? body.delivery_mode : 'address';
    const deliveryZone = ['vapi', 'daman', 'pickup'].includes(body.delivery_zone) ? body.delivery_zone : 'vapi';
    const locality = str(body.locality, 40) || (deliveryZone === 'daman' ? 'other_daman' : 'other_vapi');
    const userLat = typeof body.lat === 'number' && !isNaN(body.lat) ? body.lat : undefined;
    const userLng = typeof body.lng === 'number' && !isNaN(body.lng) ? body.lng : undefined;

    const addressLine = deliveryMode === 'pickup' ? CHALA_HUB.address : str(body.address, 220);
    const area = deliveryMode === 'pickup' ? 'Chala, Vapi' : (str(body.area, 80) || (deliveryZone === 'daman' ? 'Daman' : 'Vapi'));
    const pin = deliveryMode === 'pickup' ? '396191' : str(body.pin, 6);

    if (!name || phone.replace(/\D/g, '').length < 10) {
      return json({ error: 'Enter your full name and a valid 10-digit mobile number.' }, 400);
    }
    if (deliveryMode !== 'pickup' && (!addressLine || !/^\d{6}$/.test(pin))) {
      return json({ error: 'Enter your complete delivery address and 6-digit pincode.' }, 400);
    }

    // Server-side authoritative pricing calculation
    const pricing = await getPricing(runtime);
    const bwPages = printType === 'bw' ? draft.pages : 0;
    const colorPages = printType === 'color' ? draft.pages : 0;
    const quote = calculatePrintPrice(bwPages, colorPages, copies, pricing, Boolean(sessionUser?.student));

    const paperAddPaise = paperGsm === '100gsm' ? Math.round(draft.pages * copies * 50) : 0; // +₹0.50/side for 100 GSM
    const bindingFeePaise = toPaise(BINDING_FEE_PER_COPY[binding]) * copies;
    const subtotalPaise = toPaise(quote.subtotal) + paperAddPaise + bindingFeePaise;

    // Optional coupon validation against D1
    let couponDiscountPaise = 0;
    const couponCode = str(body.coupon_code, 24).toUpperCase();
    if (couponCode) {
      const c = await runtime.DB.prepare('SELECT * FROM coupons WHERE code = ? AND active = 1').bind(couponCode).first<any>();
      if (!c) {
        return json({ error: `Coupon "${couponCode}" is invalid or inactive.` }, 400);
      }
      if (String(c.expiry).slice(0, 10) < todayInIST()) {
        return json({ error: `Coupon "${couponCode}" has expired.` }, 400);
      }
      const disc = calculateCouponDiscount(fromPaise(subtotalPaise), 0, 0, {
        type: c.type,
        value: Number(c.value),
        min_order: Number(c.min_order || 0),
      });
      if (disc <= 0) {
        return json({ error: `Coupon "${couponCode}" requires a minimum order of ₹${c.min_order}.` }, 400);
      }
      couponDiscountPaise = toPaise(disc);
    }

    // Dynamic distance-based delivery calculation from Sarjan Residency, Chala, Vapi hub
    const deliveryCalc = calculateDynamicDeliveryFee({
      deliveryMode: deliveryMode as any,
      localityKey: locality,
      userLat,
      userLng,
    });

    const deliveryFeePaise = toPaise(deliveryCalc.baseDeliveryFee + deliveryCalc.expressFee);
    const lateNightFeePaise = toPaise(deliveryCalc.lateNightFee);
    const surgeFeePaise = toPaise(deliveryCalc.surgeFee);

    const totalPaise = Math.max(0, subtotalPaise - couponDiscountPaise + deliveryFeePaise + lateNightFeePaise + surgeFeePaise);
    const total = fromPaise(totalPaise);

    const paymentMethod = ['wallet', 'razorpay', 'cod'].includes(body.payment_method) ? body.payment_method : 'cod';
    if (paymentMethod === 'cod' && body.cod_confirmed !== true) {
      return json({ error: 'Please tick the Cash / Pay on Delivery confirmation checkbox.' }, 400);
    }

    let currentWalletBalance = 0;
    if (paymentMethod === 'wallet') {
      if (!sessionUser) {
        return json({ error: 'Please sign in to your customer account to pay using wallet balance.' }, 401);
      }
      const walletRow = await runtime.DB.prepare('SELECT balance FROM wallets WHERE customer_id = ?')
        .bind(sessionUser.id).first<any>();
      currentWalletBalance = Number(walletRow?.balance || 0);
      if (currentWalletBalance < total) {
        return json({
          error: `Insufficient wallet balance (₹${currentWalletBalance.toFixed(2)} available, order total is ₹${total.toFixed(2)}). Please top up your wallet or choose UPI/Razorpay.`
        }, 400);
      }
    }

    // Resolve customer ID (signed-in user or guest user record)
    const now = new Date().toISOString();
    let customerId = sessionUser?.id;
    if (!customerId) {
      customerId = `USR-G-${(draft.guest || crypto.randomUUID().slice(0, 12)).slice(0, 12)}`;
      await runtime.DB.prepare(
        `INSERT OR IGNORE INTO users (id, email, name, phone, role, student, created_at, updated_at)
         VALUES (?, ?, ?, ?, 'customer', 0, ?, ?)`
      ).bind(customerId, `${customerId.toLowerCase()}@guest.printkarr.in`, name, phone, now, now).run();
    }

    const addressId = `ADR-${crypto.randomUUID().slice(0, 10)}`;
    await createAddress(runtime, {
      id: addressId,
      customer_id: customerId,
      label: deliveryMode === 'pickup' ? 'Desk Pickup' : 'Delivery',
      name,
      phone,
      address: addressLine,
      area,
      pin,
      is_default: false,
    });

    const orderId = `PK-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
    const gstin = draft.form?.gstin || undefined;
    const companyName = draft.form?.company_name || undefined;

    await createOrder(runtime, {
      id: orderId,
      customer_id: customerId,
      draft_id: draft.id,
      document: draft.document,
      file_ext: draft.file_ext,
      stored_filename: draft.stored,
      pages: draft.pages,
      eff_pages: draft.pages * copies,
      bw_pages: bwPages * copies,
      color_pages: colorPages * copies,
      copies,
      print_type: printType,
      sides,
      paper_gsm: paperGsm,
      orientation,
      binding: binding as any,
      notes: notes || undefined,
      address_id: addressId,
      delivery_zone: deliveryMode === 'pickup' ? 'Vapi Desk Pickup' : deliveryZone === 'daman' ? 'Daman' : 'Vapi',
      delivery_mode: deliveryMode as any,
      delivery_fee: fromPaise(deliveryFeePaise),
      subtotal: fromPaise(subtotalPaise),
      bulk_discount: quote.bulkDiscount,
      first_print_discount: 0,
      pack_discount: 0,
      coupon_discount: fromPaise(couponDiscountPaise),
      referral_discount: 0,
      processing_fee: 0,
      late_night_fee: fromPaise(lateNightFeePaise),
      surge_fee: fromPaise(surgeFeePaise),
      total,
      status: paymentMethod === 'razorpay' ? 'PAYMENT_PENDING' : 'CONFIRMED',
      payment_status: paymentMethod === 'wallet' ? 'paid' : 'pending',
      payment_method: paymentMethod,
      pack_restored: false,
      print_awaiting_verification: false,
      print_agent_active: false,
      print_stop_requested: false,
    });

    if (gstin || companyName || paymentMethod === 'cod') {
      await runtime.DB.prepare(
        'UPDATE orders SET gstin = ?, company_name = ?, cod_confirmed = ? WHERE id = ?'
      ).bind(gstin || null, companyName || null, paymentMethod === 'cod' ? 1 : 0, orderId).run();
    }

    if (paymentMethod === 'wallet') {
      const newBalance = Math.round((currentWalletBalance - total) * 100) / 100;
      await runtime.DB.prepare('UPDATE wallets SET balance = ?, updated_at = ? WHERE customer_id = ?')
        .bind(newBalance, now, sessionUser!.id).run();

      const txId = `WTX-${crypto.randomUUID().slice(0, 10)}`;
      await runtime.DB.prepare(
        `INSERT INTO wallet_transactions (id, customer_id, type, amount, balance_after, order_id, description, created_at)
         VALUES (?, ?, 'payment', ?, ?, ?, ?, ?)`
      ).bind(txId, sessionUser!.id, total, newBalance, orderId, `Payment for print order #${orderId}`, now).run();

      const gstinParam = gstin ? `&gstin=${encodeURIComponent(gstin)}` : '';
      return json({
        ok: true,
        mode: 'wallet',
        orderId,
        redirectUrl: `/order/success?order=${encodeURIComponent(orderId)}&total=${encodeURIComponent(total.toFixed(2))}${gstinParam}`,
      });
    }

    if (paymentMethod === 'cod') {
      await recordConsentAudit(runtime, {
        user_id: sessionUser?.id || null,
        guest_id: draft.guest || null,
        consent_type: 'cod_confirmation',
        policy_version: POLICY_VERSION,
        accepted: true,
        ip_address: request.headers.get('CF-Connecting-IP') || null,
        user_agent: request.headers.get('User-Agent') || null,
        metadata: { orderId, total },
      });

      const gstinParam = gstin ? `&gstin=${encodeURIComponent(gstin)}` : '';
      return json({
        ok: true,
        mode: 'cod',
        orderId,
        redirectUrl: `/order/success?order=${encodeURIComponent(orderId)}&total=${encodeURIComponent(total.toFixed(2))}${gstinParam}`,
      });
    }

    // Razorpay online payment flow
    const keyId = String(runtime.RAZORPAY_KEY_ID || import.meta.env.RAZORPAY_KEY_ID || '').trim();
    const keySecret = String(runtime.RAZORPAY_KEY_SECRET || import.meta.env.RAZORPAY_KEY_SECRET || '').trim();
    if (!keyId || !keySecret) {
      return json({ error: 'Online UPI/Card payment is not enabled yet. Please choose Pay on Delivery / Desk Pickup.' }, 400);
    }

    const rzRes = await fetch('https://api.razorpay.com/v1/orders', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Basic ${btoa(`${keyId}:${keySecret}`)}`,
      },
      body: JSON.stringify({
        amount: Math.max(100, totalPaise), // Razorpay min ₹1 (100 paise)
        currency: 'INR',
        receipt: orderId,
        notes: { draft_id: draft.id, document: draft.document },
      }),
    });
    const rzData = await rzRes.json() as any;
    if (!rzRes.ok || !rzData.id) {
      return json({ error: rzData?.error?.description || 'Could not initiate Razorpay payment. Try Pay on Delivery instead.' }, 502);
    }

    return json({
      ok: true,
      mode: 'razorpay',
      orderId,
      razorpayOrderId: rzData.id,
      keyId,
      amountPaise: rzData.amount,
      total,
      customer: { name, contact: phone },
    });
  } catch (err) {
    console.error('Order create error:', err);
    return json({ error: 'Could not place order. Please try again.' }, 500);
  }
};
