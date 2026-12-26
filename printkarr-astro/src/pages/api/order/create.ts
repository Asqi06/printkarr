import type { APIRoute } from 'astro';
import { env as cfEnv } from 'cloudflare:workers';
import { getUserFromRequest } from '../../../lib/auth/session';
import {
  createAddress,
  createOrder,
  createWalletTransaction,
  getDraftById,
  getPricing,
  recordConsentAudit,
  resolveMobileCustomer,
  updateOrder,
  updateWalletBalance,
  type DbEnv,
} from '../../../lib/db';
import {
  calculateCouponDiscount,
  calculatePaperSurchargePaise,
  calculatePrintPrice,
  calculateDynamicDeliveryFee,
  CHALA_HUB,
} from '../../../lib/pricing';
import { POLICY_VERSION, fromPaise, toPaise, todayInIST } from '../../../lib/compliance';
import { formatPageList, resolveMixedPagePlan, splitPdfByPages } from '../../../lib/pdf';
import { notifyOrderCreated } from '../../../lib/mobile';
import { verifyRazorpayOrderPayment } from '../../../lib/razorpay';

export const prerender = false;

const JSON_HEADERS = { 'Content-Type': 'application/json' };
const BINDING_FEE_PER_COPY: Record<string, number> = {
  none: 0,
  staple: 5,
  lamination: 30,
  spiral: 30,
  wiro: 45,
  hardcover: 120,
};
const SPECIALTY_PAPER_PAISE: Record<string, number> = {
  glossy: 1700, // ₹17.00/pg Glossy Photo Paper (Single-sided)
  cardstock: 2500, // ₹25.00/pg 250 GSM Matte Cardstock (Certificates, Invitations, Menus)
  sticker: 6900, // ₹69.00/sheet A4 Glossy Sticker Sheet (Custom Labels & Stickers)
};
const SPECIALTY_PAPER_NOTE: Record<string, string> = {
  glossy: 'Glossy Photo Paper (₹17/pg Single-Sided)',
  cardstock: '250 GSM Matte Cardstock (₹25/pg Single-Sided)',
  sticker: 'A4 Glossy Sticker Sheet (₹69/sheet Single-Sided)',
};

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: JSON_HEADERS });
}

function str(v: unknown, maxLen = 200): string {
  return typeof v === 'string' ? v.trim().slice(0, maxLen) : '';
}

export const POST: APIRoute = async ({ request, cookies }) => {
  const runtime = cfEnv as unknown as DbEnv & { UPLOADS?: R2Bucket } & Record<string, string | undefined>;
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

    if (!orderId || !rzOrderId || !rzPaymentId || !rzSignature) {
      return json({ error: 'Incomplete payment verification data.' }, 400);
    }

    const row = await runtime.DB.prepare(
      `SELECT o.id, o.purchase_id, o.total, o.status, o.payment_status, o.gstin, o.document, o.pages, o.payment_method, COALESCE(a.name, 'Customer') AS customer_name
       FROM orders o LEFT JOIN addresses a ON a.id = o.address_id WHERE o.id = ?`
    ).bind(orderId).first<any>();

    if (!row) {
      return json({ error: 'Order record not found.' }, 404);
    }

    const verifiedMethod = row.payment_method === 'upi' ? 'upi' : 'razorpay';
    const nowVerify = new Date().toISOString();
    let splitOrderParam = '';
    let invoiceTotal = Number(row.total || 0);

    if (row.purchase_id) {
      const siblings = await runtime.DB.prepare('SELECT id, total FROM orders WHERE purchase_id = ? ORDER BY created_at ASC')
        .bind(row.purchase_id)
        .all();
      const sibRows = (siblings.results || []) as Array<{ id: string; total: number }>;
      if (sibRows.length > 0) {
        invoiceTotal = sibRows.reduce((s, o) => s + Number(o.total || 0), 0);
      }
      const other = sibRows.find((o) => o.id !== orderId);
      if (other) splitOrderParam = `&splitOrder=${encodeURIComponent(other.id)}`;
    }

    const gstinParam = row.gstin ? `&gstin=${encodeURIComponent(row.gstin)}` : '';
    const successUrl = `/order/success?order=${encodeURIComponent(orderId)}${splitOrderParam}&total=${encodeURIComponent(invoiceTotal.toFixed(2))}${gstinParam}`;

    if (row.payment_status === 'paid' && !['CREATED', 'PAYMENT_PENDING'].includes(String(row.status || ''))) {
      return json({ ok: true, alreadyVerified: true, redirectUrl: successUrl });
    }

    const payCheck = await verifyRazorpayOrderPayment(runtime, {
      razorpayOrderId: rzOrderId,
      razorpayPaymentId: rzPaymentId,
      razorpaySignature: rzSignature,
      expectedReceipt: orderId,
      minAmountPaise: Math.max(100, toPaise(invoiceTotal)),
    });

    if (!payCheck.ok) {
      if (['CREATED', 'PAYMENT_PENDING'].includes(String(row.status || ''))) {
        await updateOrder(runtime, orderId, { status: 'PAYMENT_FAILED', payment_status: 'failed' });
      }
      return json({ error: payCheck.error }, payCheck.status);
    }

    if (row.purchase_id) {
      await runtime.DB.prepare(
        `UPDATE orders SET status = 'CONFIRMED', payment_status = 'paid', payment_method = ?, updated_at = ? WHERE purchase_id = ?`
      )
        .bind(verifiedMethod, nowVerify, row.purchase_id)
        .run();
      await runtime.DB.prepare(
        `UPDATE purchases SET status = 'CONFIRMED', payment_status = 'paid', payment_method = ?, updated_at = ? WHERE id = ?`
      )
        .bind(verifiedMethod, nowVerify, row.purchase_id)
        .run();
    } else {
      await updateOrder(runtime, orderId, {
        status: 'CONFIRMED',
        payment_status: 'paid',
        payment_method: verifiedMethod,
      });
    }

    await notifyOrderCreated(runtime, {
      orderId,
      customerName: String(row.customer_name || 'Customer'),
      document: String(row.document || 'Document'),
      pages: Number(row.pages || 1),
      total: invoiceTotal,
      paymentMethod: verifiedMethod,
    });

    return json({ ok: true, redirectUrl: successUrl });
  }

  try {
    const draftId = str(body.draftId, 40);
    if (!draftId) return json({ error: 'Missing draft ID.' }, 400);

    const draft = await getDraftById(runtime, draftId);
    if (!draft) return json({ error: 'Upload draft not found or expired.' }, 404);

    // Ownership check (prevents IDOR across users/guests)
    const sessionUser = await getUserFromRequest(request, runtime);
    const guestCookie = cookies.get('pk_guest')?.value || str(body.guestToken, 40);
    const ownsAsUser = Boolean(draft.customer_id && sessionUser?.id === draft.customer_id);
    const ownsAsGuest = Boolean(!draft.customer_id && draft.guest && guestCookie === draft.guest);
    if (!ownsAsUser && !ownsAsGuest && sessionUser?.role !== 'admin') {
      return json({ error: 'Upload session expired. Please upload your file again.' }, 403);
    }

    // Validate print options (supports custom page range, Mixed Colour+B&W, and L3250 specialty single-sided stocks)
    const rawPrintType: 'bw' | 'color' | 'mixed' =
      body.print_type === 'mixed' ? 'mixed' : body.print_type === 'color' ? 'color' : 'bw';
    const paperGsm: '75gsm' | '100gsm' | 'glossy' | 'cardstock' | 'sticker' =
      body.paper_gsm === 'sticker'
        ? 'sticker'
        : body.paper_gsm === 'cardstock'
          ? 'cardstock'
          : body.paper_gsm === 'glossy'
            ? 'glossy'
            : body.paper_gsm === '100gsm'
              ? '100gsm'
              : '75gsm';
    const specialtyPaisePerPage = SPECIALTY_PAPER_PAISE[paperGsm] || 0;
    const isSpecialtyStock = specialtyPaisePerPage > 0;
    // Glossy photo, 250 GSM cardstock & A4 sticker sheets are strictly single-sided only
    const sides: 'single' | 'double' = isSpecialtyStock ? 'single' : body.sides === 'double' ? 'double' : 'single';
    const orientation: 'portrait' | 'landscape' = body.orientation === 'landscape' ? 'landscape' : 'portrait';
    const binding = Object.prototype.hasOwnProperty.call(BINDING_FEE_PER_COPY, body.binding)
      ? String(body.binding)
      : 'none';
    const dbBinding = binding === 'lamination' ? 'none' : binding;
    const dbPaperGsm: '75gsm' | '100gsm' | 'glossy' =
      paperGsm === 'cardstock' ? '100gsm' : paperGsm === 'sticker' ? 'glossy' : paperGsm;
    const copies = Math.min(500, Math.max(1, Math.floor(Number(body.copies) || 1)));
    const notes = str(body.notes, 300);

    const pageRange = draft.file_type === 'pdf' ? str(body.page_range, 120) : '';
    const colorRange = draft.file_type === 'pdf' ? str(body.color_pages, 120) : '';
    const bwRange = draft.file_type === 'pdf' ? str(body.bw_pages, 120) : '';

    let plan;
    try {
      plan = resolveMixedPagePlan({
        totalPages: draft.pages,
        printType: draft.file_type === 'pdf' ? rawPrintType : rawPrintType === 'color' ? 'color' : 'bw',
        pageRange,
        colorRange,
        bwRange,
      });
    } catch (e: any) {
      return json({ error: e?.message || 'Invalid page selection.' }, 400);
    }

    const printType = plan.effectivePrintType;
    const selectedPageCount = plan.selectedPages.length;
    const bwPageCount = plan.bwPages.length;
    const colorPageCount = plan.colorPages.length;

    // Validate delivery contact details
    const name = str(body.name, 80);
    const phone = str(body.phone, 20);
    const deliveryMode = ['address', 'pickup', 'express', 'same_day'].includes(body.delivery_mode)
      ? body.delivery_mode
      : 'address';
    const dbDeliveryMode = deliveryMode === 'same_day' ? 'address' : deliveryMode;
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
    const quote = calculatePrintPrice(bwPageCount, colorPageCount, copies, pricing, Boolean(sessionUser?.student), pricing.print_offers || []);

    const bindingFeePaise = toPaise(BINDING_FEE_PER_COPY[binding]) * copies;
    const specialtyPrintPaise = selectedPageCount * copies * specialtyPaisePerPage;
    const paperAddPaise = calculatePaperSurchargePaise(paperGsm, selectedPageCount * copies);
    const subtotalPaise = isSpecialtyStock
      ? specialtyPrintPaise + bindingFeePaise
      : toPaise(quote.subtotal) + paperAddPaise + bindingFeePaise;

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
    const deliverySubtotal = fromPaise(Math.max(0, subtotalPaise - couponDiscountPaise));
    const deliveryCalc = calculateDynamicDeliveryFee({
      deliveryMode: deliveryMode as any,
      localityKey: locality,
      userLat,
      userLng,
      subtotal: deliverySubtotal,
    });

    const deliveryFeePaise = toPaise(deliveryCalc.baseDeliveryFee + deliveryCalc.expressFee);
    const lateNightFeePaise = toPaise(deliveryCalc.lateNightFee);
    const surgeFeePaise = 0;

    const totalPaise = Math.max(0, subtotalPaise - couponDiscountPaise + deliveryFeePaise + lateNightFeePaise);
    const total = fromPaise(totalPaise);

    const paymentMethod = ['wallet', 'upi', 'razorpay', 'cod'].includes(body.payment_method) ? body.payment_method : 'cod';
    const isRazorpayFlow = paymentMethod === 'razorpay' || paymentMethod === 'upi';
    if (paymentMethod === 'cod' && body.cod_confirmed !== true) {
      return json({ error: 'Please tick the Cash / Pay on Delivery confirmation checkbox.' }, 400);
    }

    let walletCustomerId = sessionUser?.id || null;
    let currentWalletBalance = 0;
    let walletDebitedTarget: string | null = null;
    if (paymentMethod === 'wallet') {
      if (!walletCustomerId && str(body.guestToken, 40)) {
        // Only allow mobile-provisioned phone-only wallet accounts without web session (never website Google/password accounts)
        const mobUser = await resolveMobileCustomer(runtime, phone, name, false, true);
        if (mobUser) walletCustomerId = mobUser.id;
      }
      if (!walletCustomerId) {
        return json({ error: 'Please sign in to pay with your PrintKarr Wallet.' }, 401);
      }
      const walletRow = await runtime.DB.prepare('SELECT balance FROM wallets WHERE customer_id = ?')
        .bind(walletCustomerId).first<any>();
      currentWalletBalance = Number(walletRow?.balance || 0);
      if (currentWalletBalance < total) {
        return json({
          error: `Insufficient wallet balance (₹${currentWalletBalance.toFixed(2)} available, order total is ₹${total.toFixed(2)}). Top up wallet from Account or choose UPI/Razorpay.`
        }, 400);
      }
      // Atomic debit BEFORE inserting confirmed order rows prevents free confirmed orders on concurrent race
      const debited = await updateWalletBalance(runtime, walletCustomerId, -total);
      if (!debited) {
        return json({ error: 'Insufficient wallet balance during deduction. Please retry.' }, 400);
      }
      walletDebitedTarget = walletCustomerId;
    }

    // Resolve customer ID (signed-in user, mobile wallet user, or guest user record)
    const now = new Date().toISOString();
    let customerId = walletCustomerId || sessionUser?.id;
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
    const orderStatus = isRazorpayFlow ? 'PAYMENT_PENDING' : 'CONFIRMED';
    const orderPaymentStatus = paymentMethod === 'wallet' ? 'paid' : 'pending';
    const zoneLabel = deliveryMode === 'pickup' ? 'Vapi Desk Pickup' : deliveryZone === 'daman' ? 'Daman' : 'Vapi';

    let splitOrderId: string | undefined;

    try {
    if (draft.file_type === 'pdf' && !isSpecialtyStock && printType === 'mixed' && colorPageCount > 0 && bwPageCount > 0) {
      if (!runtime.UPLOADS) {
        return json({ error: 'File storage unavailable for splitting PDF.' }, 503);
      }
      const srcObj = await runtime.UPLOADS.get(draft.stored);
      if (!srcObj) {
        return json({ error: 'Uploaded PDF expired. Please upload your file again.' }, 404);
      }
      const srcBytes = new Uint8Array(await srcObj.arrayBuffer());
      const [colorSplit, bwSplit] = await Promise.all([
        splitPdfByPages(srcBytes, plan.colorPages),
        splitPdfByPages(srcBytes, plan.bwPages),
      ]);

      const colorStored = `${crypto.randomUUID()}-color.pdf`;
      const bwStored = `${crypto.randomUUID()}-bw.pdf`;
      await Promise.all([
        runtime.UPLOADS.put(colorStored, colorSplit.bytes, {
          httpMetadata: { contentType: 'application/pdf' },
          customMetadata: { splitPart: 'color', sourceDraft: draft.id, pages: formatPageList(plan.colorPages) },
        }),
        runtime.UPLOADS.put(bwStored, bwSplit.bytes, {
          httpMetadata: { contentType: 'application/pdf' },
          customMetadata: { splitPart: 'bw', sourceDraft: draft.id, pages: formatPageList(plan.bwPages) },
        }),
      ]);

      const purchaseId = `PUR-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
      await runtime.DB.prepare(
        `INSERT INTO purchases (id, customer_id, status, payment_status, payment_method, subtotal, bulk_discount, delivery_fee, total, address_id, delivery_slot, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
        .bind(
          purchaseId,
          customerId,
          orderStatus === 'CONFIRMED' ? 'CONFIRMED' : 'CREATED',
          orderPaymentStatus,
          paymentMethod,
          fromPaise(subtotalPaise),
          quote.bulkDiscount,
          fromPaise(deliveryFeePaise),
          total,
          addressId,
          deliveryMode,
          now,
          now
        )
        .run();

      const colorPaperPaise = paperGsm === '100gsm' ? Math.round(colorPageCount * copies * 50) : 0;
      const bwPaperPaise = paperAddPaise - colorPaperPaise;
      const bwOrderSubtotalPaise = toPaise(quote.bwCost) + bwPaperPaise;
      const colorOrderTotalPaise = Math.max(0, totalPaise - bwOrderSubtotalPaise);

      const baseDoc = draft.document.replace(/\.pdf$/i, '').slice(0, 72);
      const colorRangeLabel = formatPageList(plan.colorPages);
      const bwRangeLabel = formatPageList(plan.bwPages);
      splitOrderId = `${orderId}-BW`;

      await createOrder(runtime, {
        id: orderId,
        customer_id: customerId,
        draft_id: draft.id,
        purchase_id: purchaseId,
        document: `${baseDoc} [Colour p.${colorRangeLabel}].pdf`.slice(0, 120),
        file_ext: 'pdf',
        stored_filename: colorStored,
        pages: colorPageCount,
        eff_pages: colorPageCount * copies,
        bw_pages: 0,
        color_pages: colorPageCount * copies,
        copies,
        print_type: 'color',
        sides,
        paper_gsm: dbPaperGsm,
        orientation,
        binding: dbBinding as any,
        notes: [
          notes,
          binding === 'lamination' ? 'A4 Lamination (+₹30/copy)' : '',
          deliveryMode === 'same_day' ? 'Same-Day Delivery' : '',
          `Split Colour set (p.${colorRangeLabel}) paired with ${splitOrderId}`,
        ].filter(Boolean).join(' · ').slice(0, 300),
        address_id: addressId,
        delivery_zone: zoneLabel,
        delivery_mode: dbDeliveryMode as any,
        delivery_fee: fromPaise(deliveryFeePaise),
        subtotal: fromPaise(toPaise(quote.colorCost) + colorPaperPaise + bindingFeePaise),
        bulk_discount: quote.bulkDiscount,
        first_print_discount: 0,
        pack_discount: 0,
        coupon_discount: fromPaise(couponDiscountPaise),
        referral_discount: 0,
        processing_fee: 0,
        late_night_fee: fromPaise(lateNightFeePaise),
        surge_fee: fromPaise(surgeFeePaise),
        total: fromPaise(colorOrderTotalPaise),
        status: orderStatus,
        payment_status: orderPaymentStatus,
        payment_method: paymentMethod,
        pack_restored: false,
        print_awaiting_verification: false,
        print_agent_active: false,
        print_stop_requested: false,
      });

      await createOrder(runtime, {
        id: splitOrderId,
        customer_id: customerId,
        draft_id: draft.id,
        purchase_id: purchaseId,
        document: `${baseDoc} [B&W p.${bwRangeLabel}].pdf`.slice(0, 120),
        file_ext: 'pdf',
        stored_filename: bwStored,
        pages: bwPageCount,
        eff_pages: bwPageCount * copies,
        bw_pages: bwPageCount * copies,
        color_pages: 0,
        copies,
        print_type: 'bw',
        sides,
        paper_gsm: dbPaperGsm,
        orientation,
        binding: 'none',
        notes: [
          notes,
          deliveryMode === 'same_day' ? 'Same-Day Delivery' : '',
          `Split B&W set (p.${bwRangeLabel}) paired with ${orderId}`,
        ].filter(Boolean).join(' · ').slice(0, 300),
        address_id: addressId,
        delivery_zone: zoneLabel,
        delivery_mode: dbDeliveryMode as any,
        delivery_fee: 0,
        subtotal: fromPaise(bwOrderSubtotalPaise),
        bulk_discount: 0,
        first_print_discount: 0,
        pack_discount: 0,
        coupon_discount: 0,
        referral_discount: 0,
        processing_fee: 0,
        late_night_fee: 0,
        surge_fee: 0,
        total: fromPaise(bwOrderSubtotalPaise),
        status: orderStatus,
        payment_status: orderPaymentStatus,
        payment_method: paymentMethod,
        pack_restored: false,
        print_awaiting_verification: false,
        print_agent_active: false,
        print_stop_requested: false,
      });

      if (gstin || companyName || paymentMethod === 'cod') {
        await runtime.DB.prepare(
          'UPDATE orders SET gstin = ?, company_name = ?, cod_confirmed = ? WHERE purchase_id = ?'
        ).bind(gstin || null, companyName || null, paymentMethod === 'cod' ? 1 : 0, purchaseId).run();
      }
    } else {
      let finalStored = draft.stored;
      let finalDocument = draft.document;
      const rangeLabel = plan.isSubset ? formatPageList(plan.selectedPages) : '';

      if (draft.file_type === 'pdf' && plan.isSubset) {
        if (!runtime.UPLOADS) {
          return json({ error: 'File storage unavailable for slicing selected pages.' }, 503);
        }
        const srcObj = await runtime.UPLOADS.get(draft.stored);
        if (!srcObj) {
          return json({ error: 'Uploaded PDF expired. Please upload your file again.' }, 404);
        }
        const srcBytes = new Uint8Array(await srcObj.arrayBuffer());
        const sliced = await splitPdfByPages(srcBytes, plan.selectedPages);
        finalStored = `${crypto.randomUUID()}-pages.pdf`;
        await runtime.UPLOADS.put(finalStored, sliced.bytes, {
          httpMetadata: { contentType: 'application/pdf' },
          customMetadata: { sourceDraft: draft.id, pages: rangeLabel },
        });
        const baseDoc = draft.document.replace(/\.pdf$/i, '').slice(0, 82);
        finalDocument = `${baseDoc} [p.${rangeLabel}].pdf`.slice(0, 120);
      }

    const orderPayload = {
        id: orderId,
        customer_id: customerId,
        draft_id: draft.id,
        document: finalDocument,
        file_ext: draft.file_ext,
        stored_filename: finalStored,
        pages: selectedPageCount,
        eff_pages: selectedPageCount * copies,
        bw_pages: isSpecialtyStock ? 0 : bwPageCount * copies,
        color_pages: isSpecialtyStock ? selectedPageCount * copies : colorPageCount * copies,
        copies,
        print_type: (isSpecialtyStock || printType === 'color' ? 'color' : 'bw') as 'color' | 'bw',
        sides,
        paper_gsm: dbPaperGsm,
        orientation,
        binding: dbBinding as any,
        notes: [
          notes,
          SPECIALTY_PAPER_NOTE[paperGsm] || '',
          binding === 'lamination' ? 'A4 Lamination (+₹30/copy)' : '',
          deliveryMode === 'same_day' ? 'Same-Day Delivery' : '',
          rangeLabel ? `Selected pages: ${rangeLabel}` : '',
        ]
          .filter(Boolean)
          .join(' · ')
          .slice(0, 300) || undefined,
        address_id: addressId,
        delivery_zone: zoneLabel,
        delivery_mode: dbDeliveryMode as any,
        delivery_fee: fromPaise(deliveryFeePaise),
        subtotal: fromPaise(subtotalPaise),
        bulk_discount: isSpecialtyStock ? 0 : quote.bulkDiscount,
        first_print_discount: 0,
        pack_discount: 0,
        coupon_discount: fromPaise(couponDiscountPaise),
        referral_discount: 0,
        processing_fee: 0,
        late_night_fee: fromPaise(lateNightFeePaise),
        surge_fee: fromPaise(surgeFeePaise),
        total,
        status: orderStatus as any,
        payment_status: orderPaymentStatus as any,
        payment_method: paymentMethod,
        pack_restored: false,
        print_awaiting_verification: false,
        print_agent_active: false,
        print_stop_requested: false,
      };
      try {
        await createOrder(runtime, orderPayload);
      } catch (e: any) {
        if (dbPaperGsm === 'glossy' && String(e?.message || '').includes('CHECK')) {
          await createOrder(runtime, { ...orderPayload, paper_gsm: '100gsm' });
        } else {
          throw e;
        }
      }

      if (gstin || companyName || paymentMethod === 'cod') {
        await runtime.DB.prepare(
          'UPDATE orders SET gstin = ?, company_name = ?, cod_confirmed = ? WHERE id = ?'
        ).bind(gstin || null, companyName || null, paymentMethod === 'cod' ? 1 : 0, orderId).run();
      }
    }
    } catch (orderPersistErr) {
      if (walletDebitedTarget) {
        await updateWalletBalance(runtime, walletDebitedTarget, total).catch(() => {});
      }
      throw orderPersistErr;
    }

    const splitParam = splitOrderId ? `&splitOrder=${encodeURIComponent(splitOrderId)}` : '';

    if (paymentMethod === 'wallet') {
      const targetWalletUserId = walletDebitedTarget || walletCustomerId || customerId;
      const afterBal = Math.round((currentWalletBalance - total) * 100) / 100;
      await createWalletTransaction(runtime, {
        customer_id: targetWalletUserId,
        type: 'payment',
        amount: -total,
        balance_after: afterBal,
        order_id: orderId,
        description: `Payment for print order #${orderId}`,
      });

      await notifyOrderCreated(runtime, {
        orderId,
        customerName: name,
        document: draft.document,
        pages: selectedPageCount,
        total,
        paymentMethod: 'wallet',
      });

      const gstinParam = gstin ? `&gstin=${encodeURIComponent(gstin)}` : '';
      return json({
        ok: true,
        mode: 'wallet',
        orderId,
        splitOrderId,
        redirectUrl: `/order/success?order=${encodeURIComponent(orderId)}${splitParam}&total=${encodeURIComponent(total.toFixed(2))}${gstinParam}`,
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
        metadata: { orderId, splitOrderId, total },
      });

      await notifyOrderCreated(runtime, {
        orderId,
        customerName: name,
        document: draft.document,
        pages: selectedPageCount,
        total,
        paymentMethod: 'cod',
      });

      const gstinParam = gstin ? `&gstin=${encodeURIComponent(gstin)}` : '';
      return json({
        ok: true,
        mode: 'cod',
        orderId,
        splitOrderId,
        redirectUrl: `/order/success?order=${encodeURIComponent(orderId)}${splitParam}&total=${encodeURIComponent(total.toFixed(2))}${gstinParam}`,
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
      upiOnly: paymentMethod === 'upi',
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
