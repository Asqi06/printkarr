import type { APIRoute } from 'astro';
import { env as cfEnv } from 'cloudflare:workers';
import { getUserFromRequest } from '../../../lib/auth/session';
import { getProductById, getUnitPriceForQty } from '../../../lib/catalog';
import {
  calculateCouponDiscount,
  calculateDynamicDeliveryFee,
  calculatePaperSurchargePaise,
  calculatePrintPrice,
  FREE_DELIVERY_THRESHOLD,
} from '../../../lib/pricing';
import { fromPaise, toPaise } from '../../../lib/compliance';
import { createAddress, createOrder, getPricing, getWallet, updateOrder, updateWalletBalance, createWalletTransaction, type DbEnv } from '../../../lib/db';
import { createRazorpayOrder, getRazorpayCreds, verifyRazorpayOrderPayment } from '../../../lib/razorpay';
import { notifyOrderCreated } from '../../../lib/mobile';
import { sendCustomerOrderConfirmationEmail } from '../../../lib/email';

export const prerender = false;

const BINDING_FEES: Record<string, number> = {
  none: 0,
  staple: 5,
  spiral: 30,
  wiro: 45,
  hardcover: 120,
  lamination: 30,
};

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

interface IncomingFileItem {
  draftId: string;
  name?: string;
  pages: number;
  copies: number;
  printType: 'bw' | 'color' | 'mixed';
  colorPages?: number;
  sides: 'single' | 'double';
  paperGsm: '75gsm' | '100gsm' | 'glossy' | 'cardstock' | 'sticker';
  binding: string;
}

interface IncomingProductItem {
  id: string;
  qty: number;
  language?: string;
}

function serverCalculateCart(params: {
  files: IncomingFileItem[];
  products: IncomingProductItem[];
  pricing: any;
  isStudent: boolean;
  deliveryMode: 'address' | 'pickup';
  localityKey?: string;
  km?: number;
  couponCode?: string;
  couponRecord?: { type: 'percent' | 'fixed'; value: number; min_order: number } | null;
  useWallet?: boolean;
  walletBalance?: number;
}) {
  let printSubtotalPaise = 0;
  let bindingSubtotalPaise = 0;
  let readyPrintsSubtotalPaise = 0;
  let mrpSavingsPaise = 0;
  let totalPrintedSides = 0;

  // Combine sides across all uploaded files for fair progressive bulk tier calculation
  let totalBwSides = 0;
  let totalColorSides = 0;
  const specialtyFilesPaise: number[] = [];

  const verifiedFiles = params.files.map((f) => {
    const pages = Math.max(1, Math.min(1000, Math.floor(Number(f.pages || 1))));
    const copies = Math.max(1, Math.min(200, Math.floor(Number(f.copies || 1))));
    const sides = f.sides === 'single' ? 'single' : 'double';
    const binding = BINDING_FEES[f.binding] !== undefined ? f.binding : 'none';
    const bindingCost = BINDING_FEES[binding] * copies;
    bindingSubtotalPaise += toPaise(bindingCost);

    const paper = f.paperGsm || '75gsm';
    let filePrintPaise = 0;
    if (paper === 'glossy' || paper === 'cardstock' || paper === 'sticker') {
      const ratePaise = paper === 'glossy' ? 1700 : paper === 'cardstock' ? 2500 : 6900;
      filePrintPaise = pages * copies * ratePaise;
      specialtyFilesPaise.push(filePrintPaise);
    } else {
      const cPages =
        f.printType === 'color'
          ? pages
          : f.printType === 'mixed'
            ? Math.max(0, Math.min(pages, Math.floor(Number(f.colorPages || 0))))
            : 0;
      const bwPages = Math.max(0, pages - cPages);
      const gsmSurcharge = calculatePaperSurchargePaise(paper, pages * copies);
      totalBwSides += bwPages * copies;
      totalColorSides += cPages * copies;
      filePrintPaise = gsmSurcharge;
      specialtyFilesPaise.push(gsmSurcharge);
    }

    totalPrintedSides += pages * copies;
    return { ...f, pages, copies, sides, binding, bindingCost, paper };
  });

  let bulkDiscount = 0;
  if (totalBwSides > 0 || totalColorSides > 0) {
    const printQuote = calculatePrintPrice(totalBwSides, totalColorSides, 1, params.pricing, params.isStudent);
    printSubtotalPaise += toPaise(printQuote.subtotal);
    bulkDiscount = printQuote.bulkDiscount;
  }
  for (const extra of specialtyFilesPaise) {
    printSubtotalPaise += extra;
  }

  const verifiedProducts: Array<{
    id: string;
    name: string;
    qty: number;
    language: string;
    unitPrice: number;
    lineTotal: number;
  }> = [];

  for (const item of params.products) {
    const product = getProductById(String(item.id || ''));
    if (!product || !product.inStock) continue;
    const qty = Math.max(1, Math.min(200, Math.floor(Number(item.qty || 1))));
    const unitPrice = getUnitPriceForQty(product, qty);
    const linePaise = toPaise(unitPrice) * qty;
    readyPrintsSubtotalPaise += linePaise;
    if (product.mrp > unitPrice) {
      mrpSavingsPaise += (toPaise(product.mrp) - toPaise(unitPrice)) * qty;
    }
    verifiedProducts.push({
      id: product.id,
      name: product.name,
      qty,
      language: item.language || product.languages[0] || 'English',
      unitPrice,
      lineTotal: fromPaise(linePaise),
    });
  }

  const itemsSubtotal = fromPaise(printSubtotalPaise + bindingSubtotalPaise + readyPrintsSubtotalPaise);
  const couponDiscount =
    params.couponRecord && itemsSubtotal > 0
      ? calculateCouponDiscount(itemsSubtotal, 0, 0, params.couponRecord)
      : 0;
  const afterDiscountSubtotal = Math.max(0, fromPaise(toPaise(itemsSubtotal) - toPaise(couponDiscount)));

  const deliveryQuote = calculateDynamicDeliveryFee({
    deliveryMode: params.deliveryMode === 'pickup' ? 'pickup' : 'address',
    localityKey: params.localityKey || 'chala',
    km: params.km,
    subtotal: afterDiscountSubtotal,
  });

  const preWalletTotal = fromPaise(
    toPaise(afterDiscountSubtotal) + toPaise(deliveryQuote.totalDeliveryFee)
  );

  const walletUsed =
    params.useWallet && params.walletBalance && params.walletBalance > 0
      ? fromPaise(Math.min(toPaise(params.walletBalance), toPaise(preWalletTotal)))
      : 0;

  const payableTotal = Math.max(0, fromPaise(toPaise(preWalletTotal) - toPaise(walletUsed)));
  const totalSavings = fromPaise(
    mrpSavingsPaise +
      toPaise(bulkDiscount) +
      toPaise(couponDiscount) +
      (deliveryQuote.freeDeliveryApplied ? toPaise(20 + Math.round(Math.max(0, deliveryQuote.distanceKm - 2) * 6)) : 0)
  );

  return {
    printSubtotal: fromPaise(printSubtotalPaise),
    bindingSubtotal: fromPaise(bindingSubtotalPaise),
    readyPrintsSubtotal: fromPaise(readyPrintsSubtotalPaise),
    itemsSubtotal,
    bulkDiscount,
    couponDiscount,
    deliveryFee: deliveryQuote.baseDeliveryFee,
    lateNightFee: deliveryQuote.lateNightFee,
    totalDeliveryFee: deliveryQuote.totalDeliveryFee,
    freeDeliveryApplied: Boolean(deliveryQuote.freeDeliveryApplied),
    freeDeliveryRemaining: Math.max(0, Math.round((FREE_DELIVERY_THRESHOLD - afterDiscountSubtotal) * 100) / 100),
    distanceKm: deliveryQuote.distanceKm,
    walletUsed,
    totalSavings,
    payableTotal,
    totalPrintedSides,
    verifiedFiles,
    verifiedProducts,
  };
}

export const POST: APIRoute = async ({ request }) => {
  const runtime = cfEnv as unknown as DbEnv & Record<string, string | undefined>;
  let body: Record<string, any> = {};
  try {
    body = await request.json();
  } catch {
    return json({ error: 'Invalid JSON request' }, 400);
  }

  const action = String(body.action || 'quote');

  if (action === 'verify') {
    const orderId = String(body.orderId || '').trim().slice(0, 40);
    const rzOrderId = String(body.razorpay_order_id || '').trim().slice(0, 80);
    const rzPaymentId = String(body.razorpay_payment_id || '').trim().slice(0, 80);
    const rzSignature = String(body.razorpay_signature || '').trim().slice(0, 160);
    if (!orderId || !rzOrderId || !rzPaymentId || !rzSignature || !runtime?.DB) {
      return json({ error: 'Incomplete payment verification data.' }, 400);
    }
    const row = await runtime.DB.prepare(
      `SELECT o.id, o.customer_id, o.total, o.status, o.payment_status, o.document, o.pages,
              COALESCE(a.name, u.name, 'Customer') AS customer_name, u.email AS customer_email
       FROM orders o
       LEFT JOIN addresses a ON a.id = o.address_id
       LEFT JOIN users u ON u.id = o.customer_id
       WHERE o.id = ? LIMIT 1`
    ).bind(orderId).first<any>();
    if (!row) return json({ error: 'Order record not found.' }, 404);

    const successUrl = `/order/success?order=${encodeURIComponent(orderId)}`;
    if (row.payment_status === 'paid' && !['CREATED', 'PAYMENT_PENDING'].includes(String(row.status || ''))) {
      return json({ ok: true, alreadyVerified: true, redirectUrl: successUrl });
    }

    const payCheck = await verifyRazorpayOrderPayment(runtime, {
      razorpayOrderId: rzOrderId,
      razorpayPaymentId: rzPaymentId,
      razorpaySignature: rzSignature,
      expectedReceipt: orderId,
      minAmountPaise: Math.max(100, toPaise(Number(row.total || 0))),
    });
    if (!payCheck.ok) {
      if (['CREATED', 'PAYMENT_PENDING'].includes(String(row.status || ''))) {
        await updateOrder(runtime, orderId, { status: 'PAYMENT_FAILED', payment_status: 'failed' });
      }
      return json({ error: payCheck.error }, payCheck.status);
    }

    await updateOrder(runtime, orderId, { status: 'CONFIRMED', payment_status: 'paid', payment_method: 'razorpay' });
    await Promise.allSettled([
      notifyOrderCreated(runtime, {
        orderId,
        customerName: String(row.customer_name || 'Customer'),
        document: String(row.document || 'PrintKarr Order'),
        pages: Number(row.pages || 1),
        total: Number(row.total || 0),
        paymentMethod: 'razorpay',
      }),
      sendCustomerOrderConfirmationEmail(runtime, row.customer_email, {
        orderId,
        customerName: row.customer_name,
        document: row.document,
        total: Number(row.total || 0),
        paymentMethod: 'razorpay',
      }),
    ]);
    return json({ ok: true, redirectUrl: successUrl });
  }

  const rawFiles: IncomingFileItem[] = Array.isArray(body.files) ? body.files.slice(0, 20) : [];
  const products: IncomingProductItem[] = Array.isArray(body.products) ? body.products.slice(0, 30) : [];

  if (rawFiles.length === 0 && products.length === 0) {
    return json({ error: 'Your cart is empty.' }, 400);
  }

  // Server-side page count verification from D1 drafts (Master Prompt §5 & §15: never trust tampered page counts)
  const files: IncomingFileItem[] = await Promise.all(
    rawFiles.map(async (f) => {
      if (runtime?.DB && f.draftId && !String(f.draftId).startsWith('loc_')) {
        try {
          const row = await runtime.DB.prepare('SELECT pages, document FROM drafts WHERE id = ? LIMIT 1')
            .bind(String(f.draftId))
            .first<any>();
          if (row && Number(row.pages) > 0) {
            return { ...f, pages: Number(row.pages), name: String(row.document || f.name || 'Document') };
          }
        } catch {}
      }
      return f;
    })
  );

  // Idempotency guard for duplicate taps on order creation (Master Prompt §5)
  const idempotencyKey = String(body.idempotencyKey || '').trim().slice(0, 80);
  if (action === 'create' && idempotencyKey && runtime?.DB) {
    try {
      const existing = await runtime.DB.prepare(
        'SELECT id, total, payment_status FROM orders WHERE idempotency_key = ? LIMIT 1'
      )
        .bind(idempotencyKey)
        .first<any>();
      if (existing) {
        return json({
          ok: true,
          orderId: existing.id,
          idempotentReplay: true,
          redirectUrl: `/order/success?order=${encodeURIComponent(existing.id)}&total=${Number(existing.total || 0).toFixed(2)}`,
        });
      }
    } catch {}
  }

  const sessionUser = await getUserFromRequest(request, runtime);
  const pricing = runtime?.DB ? await getPricing(runtime).catch(() => ({ bw: 3, color: 6, student_bw: 2, student_color: 4.5 })) : { bw: 3, color: 6, student_bw: 2, student_color: 4.5 };

  let walletBalance = 0;
  if (sessionUser && runtime?.DB) {
    try {
      const w = await getWallet(runtime, sessionUser.id);
      walletBalance = Number(w?.balance || 0);
    } catch {}
  }

  // Coupon lookup (supports built-in PRINT10 / FIRST50 + live D1 coupons)
  let couponRecord: { type: 'percent' | 'fixed'; value: number; min_order: number } | null = null;
  const rawCoupon = String(body.coupon || body.couponCode || '').trim().toUpperCase();
  if (rawCoupon) {
    if (runtime?.DB) {
      try {
        const row = await runtime.DB.prepare(
          'SELECT type, value, min_order, expiry, active FROM coupons WHERE UPPER(code) = ? AND active = 1'
        )
          .bind(rawCoupon)
          .first<any>();
        if (row && (!row.expiry || new Date(row.expiry).getTime() >= Date.now())) {
          couponRecord = { type: row.type, value: Number(row.value), min_order: Number(row.min_order || 0) };
        }
      } catch {}
    }
    if (!couponRecord && rawCoupon === 'FIRST10') {
      couponRecord = { type: 'percent', value: 10, min_order: 50, max_discount: 30 };
    }
    if (!couponRecord && rawCoupon === 'APP10') {
      couponRecord = { type: 'percent', value: 10, min_order: 50, max_discount: 30 };
    }
  }

  const quote = serverCalculateCart({
    files,
    products,
    pricing,
    isStudent: Boolean(sessionUser?.student),
    deliveryMode: body.deliveryMode === 'pickup' ? 'pickup' : 'address',
    localityKey: String(body.localityKey || 'chala'),
    km: typeof body.km === 'number' ? body.km : undefined,
    couponCode: rawCoupon || undefined,
    couponRecord,
    useWallet: Boolean(body.useWallet),
    walletBalance,
  });

  if (action === 'quote') {
    return json({
      ok: true,
      quote,
      couponApplied: Boolean(couponRecord && quote.couponDiscount > 0),
      walletBalance,
      loggedIn: Boolean(sessionUser),
    });
  }

  if (action === 'create') {
    const customerName = String(body.address?.name || sessionUser?.name || '').trim();
    const customerPhone = String(body.address?.phone || sessionUser?.phone || '').replace(/\D/g, '').slice(-10);
    const street = String(body.address?.street || '').trim();
    const pin = String(body.address?.pin || '396191').replace(/\D/g, '').slice(0, 6);
    const landmark = String(body.address?.landmark || '').trim();
    const deliveryMode = 'address' as const;
    if (body.deliveryMode === 'pickup') {
      return json({ error: 'Chala Hub self-pickup is currently unavailable. Please choose doorstep delivery.' }, 400);
    }

    if (!customerName || !/^[6-9]\d{9}$/.test(customerPhone)) {
      return json({ error: 'Enter your name and a valid 10-digit mobile number.' }, 400);
    }
    if (deliveryMode !== 'pickup' && (!street || !/^[1-9]\d{5}$/.test(pin))) {
      return json({ error: 'Enter your delivery address and 6-digit PIN code.' }, 400);
    }

    const paymentMethodRaw = String(body.paymentMethod || (body.useWallet ? 'wallet' : 'razorpay')).toLowerCase();
    if (paymentMethodRaw === 'cod') {
      return json(
        { error: 'Cash on Delivery is not available. Please pay online via UPI, Cards, NetBanking, or PrintKarr Wallet.' },
        400
      );
    }
    const paymentMethod: 'razorpay' | 'wallet' = paymentMethodRaw === 'wallet' ? 'wallet' : 'razorpay';
    const isWalletOnly = paymentMethod === 'wallet';

    if (isWalletOnly && quote.payableTotal > 0) {
      return json(
        { error: `Wallet balance (₹${walletBalance.toFixed(2)}) is insufficient for this order. Please pay online via Razorpay UPI/Card.` },
        400
      );
    }

    const orderId = `PK-${Date.now().toString(36).toUpperCase().slice(-5)}${Math.random().toString(36).slice(2, 5).toUpperCase()}`;
    const summaryLabel = [
      ...quote.verifiedFiles.map((f) => f.name || 'Uploaded PDF'),
      ...quote.verifiedProducts.map((p) => `${p.name} ×${p.qty}`),
    ]
      .slice(0, 3)
      .join(' + ');

    // Save customer GPS drop coordinates in KV so Admin/Rider map & Website tracking know exact pin
    const kv = (runtime as any)?.SESSION || (runtime as any)?.SESSIONS;
    const custLat = Number(body.customerLat);
    const custLng = Number(body.customerLng);
    if (kv && Number.isFinite(custLat) && Number.isFinite(custLng)) {
      try {
        await kv.put(
          `order_dest:${orderId}`,
          JSON.stringify({
            lat: custLat,
            lng: custLng,
            label: street || String(body.localityKey || 'Vapi'),
          }),
          { expirationTtl: 72 * 3600 }
        );
      } catch {}
    }

    // Record order in D1 when available
    if (runtime?.DB) {
      try {
        const customerId = sessionUser?.id || `guest_${customerPhone}`;
        const addr = await createAddress(runtime, {
          customer_id: customerId,
          label: deliveryMode === 'pickup' ? 'Chala Pickup' : 'Delivery',
          name: customerName,
          phone: customerPhone,
          address: deliveryMode === 'pickup' ? 'Sarjan Residency, near Saga Casa, Chala, Vapi' : street,
          area: String(body.localityKey || 'Vapi'),
          landmark,
          pin: pin || '396191',
          is_default: false,
        });

        await createOrder(runtime, {
          id: orderId,
          customer_id: customerId,
          document: summaryLabel.slice(0, 140) || 'PrintKarr Order',
          file_ext: quote.verifiedFiles.length ? 'pdf' : 'pack',
          stored_filename: quote.verifiedFiles[0]?.draftId || 'ready-print-pack',
          pages: Math.max(1, quote.totalPrintedSides || quote.verifiedProducts.length),
          eff_pages: Math.max(1, quote.totalPrintedSides || quote.verifiedProducts.length),
          bw_pages: quote.totalPrintedSides,
          color_pages: 0,
          copies: 1,
          print_type: 'bw',
          sides: 'double',
          paper_gsm: '75gsm',
          orientation: 'portrait',
          binding: 'none',
          notes: JSON.stringify({ files: quote.verifiedFiles, products: quote.verifiedProducts }),
          address_id: addr.id,
          delivery_zone: String(body.localityKey || 'vapi'),
          delivery_mode: deliveryMode,
          delivery_fee: quote.totalDeliveryFee,
          subtotal: quote.itemsSubtotal,
          bulk_discount: quote.bulkDiscount,
          first_print_discount: 0,
          pack_discount: 0,
          coupon_discount: quote.couponDiscount,
          referral_discount: 0,
          processing_fee: 0,
          late_night_fee: quote.lateNightFee,
          surge_fee: 0,
          total: quote.payableTotal,
          status: quote.payableTotal <= 0 ? 'CONFIRMED' : 'PAYMENT_PENDING',
          payment_status: quote.payableTotal <= 0 ? 'paid' : 'pending',
          payment_method: quote.payableTotal <= 0 ? 'wallet' : 'upi',
          pack_restored: false,
          print_awaiting_verification: false,
          print_agent_active: false,
          print_stop_requested: false,
        });

        // Debit wallet atomically ONLY for wallet-covered checkout (or after Razorpay succeeds below)
        if (quote.walletUsed > 0 && sessionUser && quote.payableTotal <= 0) {
          const debited = await updateWalletBalance(runtime, sessionUser.id, -quote.walletUsed);
          if (!debited) {
            return json({ error: 'Insufficient wallet balance during deduction. Please retry.' }, 400);
          }
          const newBal = Math.max(0, fromPaise(toPaise(walletBalance) - toPaise(quote.walletUsed)));
          await createWalletTransaction(runtime, {
            customer_id: sessionUser.id,
            type: 'payment',
            amount: -quote.walletUsed,
            balance_after: newBal,
            order_id: orderId,
            description: `Cart order ${orderId}`,
          });
        }
      } catch (err) {
        console.error('[cart/checkout] D1 write error:', err);
      }
    }

    // If fully covered by wallet
    if (quote.payableTotal <= 0) {
      await Promise.allSettled([
        notifyOrderCreated(runtime, {
          orderId,
          customerName,
          document: summaryLabel.slice(0, 140) || 'PrintKarr Order',
          pages: Math.max(1, quote.totalPrintedSides || quote.verifiedProducts.length),
          total: quote.itemsSubtotal,
          paymentMethod: 'wallet',
        }),
        sendCustomerOrderConfirmationEmail(runtime, sessionUser?.email, {
          orderId,
          customerName,
          document: summaryLabel.slice(0, 140) || 'PrintKarr Order',
          total: quote.itemsSubtotal,
          paymentMethod: 'wallet',
        }),
      ]);
      return json({
        ok: true,
        orderId,
        paidByWallet: true,
        paymentMethod: 'wallet',
        redirectUrl: `/order/success?order=${encodeURIComponent(orderId)}`,
      });
    }

    // Razorpay UPI/Card order creation — use customer's email for confirmation if available
    const creds = getRazorpayCreds(runtime);
    if (creds.ready) {
      const rz = await createRazorpayOrder(runtime, {
        amountPaise: Math.max(100, toPaise(quote.payableTotal)),
        receipt: orderId,
        notes: { orderId, customerPhone },
      });
      if (rz.ok) {
        if (quote.walletUsed > 0 && sessionUser && runtime?.DB) {
          const debited = await updateWalletBalance(runtime, sessionUser.id, -quote.walletUsed);
          if (!debited) {
            return json({ error: 'Wallet balance changed. Please retry checkout.' }, 409);
          }
          const newBal = Math.max(0, fromPaise(toPaise(walletBalance) - toPaise(quote.walletUsed)));
          await createWalletTransaction(runtime, {
            customer_id: sessionUser.id,
            type: 'payment',
            amount: -quote.walletUsed,
            balance_after: newBal,
            order_id: orderId,
            description: `Partial wallet payment for cart order ${orderId}`,
          });
        }
        return json({
          ok: true,
          orderId,
          razorpay: {
            keyId: creds.keyId,
            orderId: rz.order.id,
            amountPaise: rz.order.amount,
            currency: 'INR',
            name: 'PrintKarr',
            description: summaryLabel.slice(0, 80),
            prefill: { name: customerName, contact: customerPhone },
          },
        });
      }
    }

    return json(
      { error: 'Online UPI/Card payment could not be initiated right now. Please retry shortly or call +91 90167 03180.' },
      503
    );
  }

  return json({ error: 'Unknown action' }, 400);
};
