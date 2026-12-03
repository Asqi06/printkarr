import type { APIRoute } from 'astro';
import { env as cfEnv } from 'cloudflare:workers';
import { createAddress, createOrder, type DbEnv } from '../../../../lib/db';
import { fromPaise, toPaise, validateIndianPhone, verifyUploadMagicBytes } from '../../../../lib/compliance';
import {
  buildIdCardPdf,
  buildPassportSheetPdf,
  countPdfPages,
  extractPdfPageRange,
  mergeFilesToPdf,
} from '../../../../lib/pdf';
import {
  SHOP_BINDING_FEES,
  calculateShopQuote,
  deductShopPassCredits,
  getShopBySlug,
  getShopEntitlements,
  getShopPassByPhone,
  nextShopTokenNumber,
} from '../../../../lib/shops';
import { notifyOrderCreated } from '../../../../lib/mobile';

export const prerender = false;

const JSON_HEADERS = { 'Content-Type': 'application/json' };
const MAX_TOTAL_BYTES = 20 * 1024 * 1024; // 20 MB combined
const MAX_FILES = 8;
const ALLOWED_DOC_TYPES = new Set(['application/pdf', 'image/jpeg', 'image/png', 'image/jpg']);
const ALLOWED_IMG_TYPES = new Set(['image/jpeg', 'image/png', 'image/jpg']);

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: JSON_HEADERS });
}

async function readAndVerifyFile(file: File, allowedTypes: Set<string>): Promise<{ bytes: Uint8Array; mime: string; name: string }> {
  if (!file || file.size === 0) throw new Error('Uploaded file is empty.');
  if (!allowedTypes.has(file.type)) {
    throw new Error(
      allowedTypes === ALLOWED_IMG_TYPES
        ? 'Please upload a JPG or PNG image.'
        : 'Only PDF, JPG, and PNG files are supported.'
    );
  }
  const bytes = new Uint8Array(await file.arrayBuffer());
  if (!verifyUploadMagicBytes(bytes, file.type)) {
    throw new Error(`"${file.name.slice(0, 40)}" does not match a valid file format.`);
  }
  return { bytes, mime: file.type, name: file.name.slice(0, 100) || 'document' };
}

export const POST: APIRoute = async ({ params, request }) => {
  const env = cfEnv as unknown as DbEnv & { UPLOADS?: R2Bucket };
  if (!env?.DB || !env?.UPLOADS) {
    return json({ error: 'Print service storage is unavailable right now.' }, 503);
  }

  const slug = String(params.slug || '').trim();
  const shop = await getShopBySlug(env, slug);
  if (!shop || !shop.active) {
    return json({ error: 'This print shop is currently closed or not found.' }, 404);
  }
  const ent = getShopEntitlements(shop);
  if (!ent.isActive) {
    return json({ error: 'This shop counter subscription has expired. Please check with the shop owner.' }, 402);
  }

  try {
    const form = await request.formData();

    const name = String(form.get('name') || '').trim().slice(0, 80);
    const rawPhone = String(form.get('phone') || '').trim().slice(0, 20);
    const phoneCheck = validateIndianPhone(rawPhone);
    if (!name || name.length < 2) {
      return json({ error: 'Please enter your name (so the shop can call your token).' }, 400);
    }
    if (!phoneCheck.valid || !phoneCheck.normalized) {
      return json({ error: 'Please enter a valid 10-digit Indian mobile number.' }, 400);
    }

    const rawMode = String(form.get('job_mode') || 'document');
    const jobMode: 'document' | 'id_card' | 'passport' =
      (rawMode === 'id_card' || rawMode === 'passport') && ent.canPhotoStudio ? rawMode : 'document';

    const copies = Math.min(200, Math.max(1, Math.floor(Number(form.get('copies')) || 1)));
    const passportCount = Math.min(20, Math.max(1, Math.floor(Number(form.get('passport_count')) || 8)));
    const rawBinding = String(form.get('binding') || 'none');
    const binding =
      jobMode === 'document' && Object.prototype.hasOwnProperty.call(SHOP_BINDING_FEES, rawBinding)
        ? rawBinding
        : 'none';
    const selectedAddonIds = ent.canUpsells
      ? form
          .getAll('addons')
          .map((v) => String(v || '').trim())
          .filter(Boolean)
      : [];
    const notes = String(form.get('notes') || '').trim().slice(0, 200);
    const pageRangeRaw = ent.canMultiFileAndRange ? String(form.get('page_range') || '').trim().slice(0, 60) : '';
    const requestedPayment = String(form.get('payment_mode') || 'counter');

    let finalBytes: Uint8Array;
    let finalMime = 'application/pdf';
    let finalExt = 'pdf';
    let finalDocName = 'Print-Job.pdf';
    let pages = 1;
    let printType: 'bw' | 'color' = form.get('print_type') === 'color' ? 'color' : 'bw';
    let sides: 'single' | 'double' = form.get('sides') === 'double' ? 'double' : 'single';

    if (jobMode === 'id_card') {
      const frontFile = form.get('id_front') as File | null;
      const backFile = form.get('id_back') as File | null;
      if (!frontFile || frontFile.size === 0) {
        return json({ error: 'Please upload the front photo of your ID card.' }, 400);
      }
      const totalBytes = frontFile.size + (backFile?.size || 0);
      if (totalBytes > MAX_TOTAL_BYTES) {
        return json({ error: 'ID photos exceed 20 MB limit.' }, 400);
      }
      const front = await readAndVerifyFile(frontFile, ALLOWED_IMG_TYPES);
      const back = backFile && backFile.size > 0 ? await readAndVerifyFile(backFile, ALLOWED_IMG_TYPES) : null;
      const built = await buildIdCardPdf(front, back);
      finalBytes = built.bytes;
      pages = built.pages;
      sides = 'single';
      finalDocName = back ? 'ID-Card-Front-Back.pdf' : 'ID-Card-Front.pdf';
    } else if (jobMode === 'passport') {
      const photoFile = form.get('passport_photo') as File | null;
      if (!photoFile || photoFile.size === 0) {
        return json({ error: 'Please upload a photo for the passport photo sheet.' }, 400);
      }
      if (photoFile.size > MAX_TOTAL_BYTES) {
        return json({ error: 'Photo exceeds 20 MB limit.' }, 400);
      }
      const photo = await readAndVerifyFile(photoFile, ALLOWED_IMG_TYPES);
      const built = await buildPassportSheetPdf(photo, passportCount);
      finalBytes = built.bytes;
      pages = built.pages;
      printType = 'color';
      sides = 'single';
      finalDocName = `Passport-Photos-${passportCount}x.pdf`;
    } else {
      const docEntries = form.getAll('doc').filter((f): f is File => f instanceof File && f.size > 0);
      if (!docEntries.length) {
        return json({ error: 'Please select at least one PDF or photo to print.' }, 400);
      }
      if (docEntries.length > MAX_FILES) {
        return json({ error: `You can upload up to ${MAX_FILES} files in one order.` }, 400);
      }
      const totalSize = docEntries.reduce((s, f) => s + f.size, 0);
      if (totalSize > MAX_TOTAL_BYTES) {
        return json({ error: 'Combined files exceed 20 MB. Please compress or split them.' }, 400);
      }

      const verified = [];
      for (const f of docEntries) {
        verified.push(await readAndVerifyFile(f, ALLOWED_DOC_TYPES));
      }

      if (verified.length === 1) {
        const single = verified[0];
        if (single.mime === 'application/pdf') {
          if (pageRangeRaw) {
            const sliced = await extractPdfPageRange(single.bytes, pageRangeRaw);
            finalBytes = sliced.bytes;
            pages = sliced.pages;
          } else {
            pages = await countPdfPages(single.bytes);
            finalBytes = single.bytes;
          }
          finalMime = 'application/pdf';
          finalExt = 'pdf';
          finalDocName = single.name;
        } else {
          finalBytes = single.bytes;
          finalMime = single.mime;
          finalExt = single.mime === 'image/png' ? 'png' : 'jpg';
          pages = 1;
          finalDocName = single.name;
        }
      } else {
        const merged = await mergeFilesToPdf(verified);
        finalBytes = merged.bytes;
        pages = merged.pages;
        finalMime = 'application/pdf';
        finalExt = 'pdf';
        finalDocName = `${verified.length}-files-merged.pdf`;
      }
    }

    if (pages > 1000) {
      return json({ error: 'Maximum 1000 pages per order.' }, 400);
    }

    if (requestedPayment === 'counter' && !shop.allow_pay_at_counter) {
      return json({ error: 'This shop requires UPI or Print Pass payment before printing.' }, 400);
    }

    const quote = calculateShopQuote({
      pages,
      copies,
      printType,
      sides,
      binding,
      jobMode,
      passportCount,
      selectedAddonIds,
      shop,
    });

    const orderId = `PK-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
    const effPages = pages * copies;
    let finalTotal = quote.total;
    let paymentMethod = requestedPayment === 'upi' && shop.upi_id && ent.canDirectUpi ? 'shop_upi' : 'counter_cash';
    let paymentStatus: 'pending' | 'paid' = 'pending';

    // Handle Shop Prepaid Print Pass redemption (Advanced tier / Trial)
    if (requestedPayment === 'pass') {
      if (!ent.canPrintPasses) {
        return json({ error: 'Print Passes are not enabled on this shop plan.' }, 403);
      }
      if (jobMode !== 'document') {
        return json({ error: 'Print Pass credits apply to standard document prints. Use Counter or UPI for ID/Passport sheets.' }, 400);
      }
      const pass = await getShopPassByPhone(env, shop.id, phoneCheck.normalized);
      const available = pass ? (printType === 'color' ? pass.color_credits : pass.bw_credits) : 0;
      if (!pass || available < effPages) {
        return json({ error: `Not enough ${printType.toUpperCase()} Print Pass pages (${available} left, need ${effPages}).` }, 400);
      }
      const deducted = await deductShopPassCredits(env, {
        shopId: shop.id,
        passId: pass.id,
        printType,
        pagesNeeded: effPages,
        orderId,
      });
      if (!deducted) {
        return json({ error: 'Could not apply Print Pass balance. Please retry.' }, 409);
      }
      // Pass covers print subtotal; customer only pays binding/add-ons if selected
      const extraPaise = toPaise(quote.bindingFee) + toPaise(quote.addonsFee);
      finalTotal = fromPaise(extraPaise);
      paymentMethod = 'shop_pass';
      paymentStatus = extraPaise === 0 ? 'paid' : 'pending';
    }

    const storedFilename = `shops/${shop.id}/${crypto.randomUUID()}.${finalExt}`;
    await env.UPLOADS.put(storedFilename, finalBytes, {
      httpMetadata: { contentType: finalMime },
      customMetadata: {
        shopId: shop.id,
        jobMode,
        originalName: finalDocName.slice(0, 120),
        uploadedAt: new Date().toISOString(),
      },
    });

    const now = new Date().toISOString();
    const phoneDigits = phoneCheck.normalized.replace(/\D/g, '').slice(-10);
    const customerId = `USR-QR-${phoneDigits}`;
    await env.DB.prepare(
      `INSERT OR IGNORE INTO users (id, email, name, phone, role, student, created_at, updated_at)
       VALUES (?, ?, ?, ?, 'customer', 0, ?, ?)`
    )
      .bind(customerId, `qr-${phoneDigits}@guest.printkarr.in`, name, phoneCheck.normalized, now, now)
      .run();

    const addressId = `ADR-SHP-${shop.id}`;
    await env.DB.prepare(
      `INSERT OR IGNORE INTO addresses (id, customer_id, label, name, phone, address, area, pin, is_default, created_at, updated_at)
       VALUES (?, ?, 'Shop Counter Pickup', ?, ?, ?, ?, ?, 0, ?, ?)`
    )
      .bind(addressId, customerId, shop.name, shop.phone, shop.address, shop.area, shop.pin, now, now)
      .run();

    const addrCheck = await env.DB.prepare('SELECT id FROM addresses WHERE id = ?').bind(addressId).first();
    const finalAddressId = addrCheck ? addressId : `ADR-${crypto.randomUUID().slice(0, 10)}`;
    if (!addrCheck) {
      await createAddress(env, {
        id: finalAddressId,
        customer_id: customerId,
        label: 'Shop Counter Pickup',
        name,
        phone: phoneCheck.normalized,
        address: shop.address,
        area: shop.area,
        pin: shop.pin,
        is_default: false,
      });
    }

    const tokenNumber = await nextShopTokenNumber(env, shop.id);
    const initialStatus = shop.auto_print && ent.canAutoPrint ? 'PRINT_QUEUE' : 'CONFIRMED';

    await createOrder(env, {
      id: orderId,
      customer_id: customerId,
      document: finalDocName.slice(0, 120),
      file_ext: finalExt,
      stored_filename: storedFilename,
      pages,
      eff_pages: effPages,
      bw_pages: printType === 'bw' ? effPages : 0,
      color_pages: printType === 'color' ? effPages : 0,
      copies,
      print_type: printType,
      sides,
      paper_gsm: '75gsm',
      orientation: 'portrait',
      binding: binding as any,
      notes: [name, phoneCheck.normalized, pageRangeRaw ? `Pages: ${pageRangeRaw}` : '', notes]
        .filter(Boolean)
        .join(' | ')
        .slice(0, 300),
      address_id: finalAddressId,
      delivery_zone: `${shop.name} (${shop.area})`,
      delivery_mode: 'pickup',
      delivery_fee: 0,
      subtotal: quote.total,
      bulk_discount: 0,
      first_print_discount: 0,
      pack_discount: paymentMethod === 'shop_pass' ? quote.printSubtotal : 0,
      coupon_discount: 0,
      referral_discount: 0,
      processing_fee: 0,
      late_night_fee: 0,
      surge_fee: 0,
      total: finalTotal,
      status: initialStatus,
      payment_status: paymentStatus,
      payment_method: paymentMethod,
      pack_restored: false,
      print_awaiting_verification: false,
      print_agent_active: false,
      print_stop_requested: false,
      shop_id: shop.id,
      token_number: tokenNumber,
      print_error: null,
      addons_json: quote.selectedAddons.length ? JSON.stringify(quote.selectedAddons) : null,
      addons_fee: quote.addonsFee,
      priority: quote.isUrgent ? 1 : 0,
      job_mode: jobMode,
    });

    await notifyOrderCreated(env as any, {
      orderId,
      shopId: shop.id,
      tokenNumber,
      customerName: name,
      document: finalDocName,
      pages,
      total: finalTotal,
      paymentMethod,
    });

    const upiLink =
      shop.upi_id && finalTotal > 0
        ? `upi://pay?pa=${encodeURIComponent(shop.upi_id)}&pn=${encodeURIComponent(shop.name)}&am=${finalTotal.toFixed(2)}&cu=INR&tn=${encodeURIComponent(`${tokenNumber} ${orderId}`)}`
        : null;

    return json({
      ok: true,
      orderId,
      tokenNumber,
      status: initialStatus,
      pages,
      copies,
      total: finalTotal,
      paymentMethod,
      paymentStatus,
      selectedAddons: quote.selectedAddons,
      isUrgent: quote.isUrgent,
      jobMode,
      upiLink,
      upiId: shop.upi_id || null,
      shopName: shop.name,
    });
  } catch (err: any) {
    console.error('Shop QR order error:', err);
    const msg = typeof err?.message === 'string' && err.message.length < 180
      ? err.message
      : 'Could not submit your print job. Please try again.';
    return json({ error: msg }, 400);
  }
};
