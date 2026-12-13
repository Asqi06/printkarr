import {
  createWallet,
  getPricing,
  getSettings,
  getWallet,
  resolveMobileCustomer,
  type DbEnv,
} from '../db';
import {
  BULK_TIERS,
  CHALA_HUB,
  GLOSSY_PHOTO_RATE,
  LOCALITIES,
  getActiveOffers,
} from '../pricing';
import {
  SHOP_BINDING_FEES,
  getShopEntitlements,
  isAgentOnline,
  listShops,
} from '../shops';
import { isExpiredInIST } from '../compliance';
import { getActiveWalletOffers } from '../razorpay';
import { getGoogleReviewsSnapshot, type GoogleReviewsEnv } from '../google-reviews';

export const MOBILE_CORS_HEADERS: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Accept, Cache-Control',
};

export function mobileOptionsResponse(): Response {
  return new Response(null, { status: 204, headers: MOBILE_CORS_HEADERS });
}

export function mobileJsonResponse(
  data: unknown,
  status = 200,
  extraHeaders?: Record<string, string>
): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': 'no-store',
      ...MOBILE_CORS_HEADERS,
      ...(extraHeaders || {}),
    },
  });
}

export function normalizeIndianPhone10(raw: string): string | null {
  const d = String(raw || '').replace(/\D/g, '');
  if (d.length < 10) return null;
  const last10 = d.slice(-10);
  return /^[6-9]\d{9}$/.test(last10) ? last10 : null;
}

/** Fast deterministic FNV-1a hex hash for SSE delta comparisons on Workers. */
export function hashSyncPayload(value: unknown): string {
  const text = JSON.stringify(value) ?? '';
  let h1 = 0x811c9dc5;
  let h2 = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    const ch = text.charCodeAt(i);
    h1 ^= ch;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= ch ^ (i & 0xff);
    h2 = Math.imul(h2, 0x01000193);
  }
  return `${(h1 >>> 0).toString(16).padStart(8, '0')}${(h2 >>> 0).toString(16).padStart(8, '0')}`;
}

export async function buildCustomerCatalogSnapshot(
  env: (DbEnv & GoogleReviewsEnv) | null | undefined
) {
  const defaultPricing = {
    bw: 3,
    color: 6,
    student_bw: 2,
    student_color: 4.5,
    print_offers: [],
  };

  const hasDb = Boolean(env?.DB);

  const [pricingRes, settingsRes, couponsRes, packsRes, shopsRes, reviewsRes] =
    await Promise.allSettled([
      hasDb ? getPricing(env as DbEnv) : Promise.resolve(defaultPricing),
      hasDb ? getSettings(env as DbEnv) : Promise.resolve(null),
      hasDb
        ? env!.DB.prepare(
            `SELECT code, type, value, min_order, expiry
             FROM coupons
             WHERE active = 1
             ORDER BY created_at DESC
             LIMIT 20`
          ).all()
        : Promise.resolve({ results: [] }),
      hasDb
        ? env!.DB.prepare(
            `SELECT id, name, blurb, bw, color, files, price, save
             FROM packs
             WHERE active = 1
             ORDER BY price ASC
             LIMIT 20`
          ).all()
        : Promise.resolve({ results: [] }),
      hasDb ? listShops(env as DbEnv, 40) : Promise.resolve([]),
      hasDb ? getGoogleReviewsSnapshot(env as GoogleReviewsEnv) : Promise.resolve(null),
    ]);

  const pricing =
    pricingRes.status === 'fulfilled' && pricingRes.value ? pricingRes.value : defaultPricing;
  const settings = settingsRes.status === 'fulfilled' ? settingsRes.value : null;

  const printOffers = getActiveOffers(pricing as any).map((o: any) => ({
    id: String(o.id),
    title: String(o.title || o.name || 'Print Offer'),
    type: (o.type === 'bw' || o.type === 'color' ? o.type : 'both') as 'bw' | 'color' | 'both',
    sides: Number(o.sides || 1),
    price: Number(o.price || 0),
    repeat: Boolean(o.repeat),
    startsOn: o.starts_on || null,
    endsOn: o.ends_on || null,
  }));

  const rawCoupons =
    couponsRes.status === 'fulfilled' ? ((couponsRes.value as any)?.results || []) : [];
  const coupons = rawCoupons
    .filter((c: any) => c?.code && !isExpiredInIST(String(c.expiry || '')))
    .map((c: any) => ({
      code: String(c.code),
      type: (c.type === 'fixed' ? 'fixed' : 'percent') as 'percent' | 'fixed',
      value: Number(c.value || 0),
      minOrder: Number(c.min_order || 0),
      expiry: String(c.expiry || ''),
    }));

  const rawPacks = packsRes.status === 'fulfilled' ? ((packsRes.value as any)?.results || []) : [];
  const packs = rawPacks.map((p: any) => ({
    id: String(p.id),
    name: String(p.name),
    blurb: String(p.blurb || ''),
    bw: Number(p.bw || 0),
    color: Number(p.color || 0),
    files: Number(p.files || 0),
    price: Number(p.price || 0),
    save: Number(p.save || 0),
  }));

  const rawShops = shopsRes.status === 'fulfilled' ? shopsRes.value : [];
  const shops = rawShops
    .filter((s) => s.active)
    .map((s) => {
      const ent = getShopEntitlements(s);
      return {
        id: s.id,
        slug: s.slug,
        name: s.name,
        ownerName: s.owner_name,
        phone: s.phone,
        address: s.address,
        area: s.area,
        pin: s.pin,
        upiId: s.upi_id || null,
        bwPrice: s.bw_price,
        colorPrice: s.color_price,
        duplexDiscount: s.duplex_discount,
        idCardPrice: s.id_card_price,
        passportSheetPrice: s.passport_sheet_price,
        addons: s.addons.filter((a) => a.enabled),
        allowPayAtCounter: s.allow_pay_at_counter,
        autoPrint: s.auto_print,
        agentOnline: isAgentOnline(s.agent_last_seen_at),
        canAcceptOrders: ent.isActive,
        canPhotoStudio: ent.canPhotoStudio,
        canPrintPasses: ent.canPrintPasses,
        canUpsells: ent.canUpsells,
        canMultiFileAndRange: ent.canMultiFileAndRange,
        canDirectUpi: ent.canDirectUpi,
      };
    });

  const reviewsSnap = reviewsRes.status === 'fulfilled' ? reviewsRes.value : null;
  const reviews = reviewsSnap
    ? {
        placeName: reviewsSnap.placeName,
        rating: reviewsSnap.rating,
        userRatingCount: reviewsSnap.userRatingCount,
        mapsUrl: reviewsSnap.mapsUrl,
        reviewUrl: reviewsSnap.reviewUrl,
        syncedAt: reviewsSnap.syncedAt,
        items: reviewsSnap.reviews.slice(0, 6),
      }
    : null;

  const walletOffers = (settings?.campaign?.wallets || [])
    .filter((w) => w.enabled)
    .map((w) => ({
      id: w.id,
      name: w.name,
      amount: w.amount,
      bonus: w.bonus,
      freeFiles: w.free_files || 0,
    }));

  const deliverySlots = (settings?.campaign?.delivery?.slots || [])
    .filter((s) => s.enabled)
    .map((s) => ({
      id: s.id,
      name: s.name,
      start: s.start,
      end: s.end,
      cutoff: s.cutoff,
      guaranteed: s.guaranteed,
    }));

  const campuses = (settings?.campaign?.delivery?.campuses || [])
    .filter((c) => c.enabled)
    .map((c) => ({
      id: c.id,
      name: c.name,
      zone: c.zone,
      address: c.address,
      pin: c.pin,
      lat: c.lat,
      lng: c.lng,
    }));

  const catalogBody = {
    app: 'in.printkarr.app',
    latestVersion: '2.0.0',
    pricing: {
      bw: Number(pricing.bw || 3),
      color: Number(pricing.color || 6),
      student_bw: Number(pricing.student_bw || 2),
      student_color: Number(pricing.student_color || 4.5),
      glossy: GLOSSY_PHOTO_RATE,
    },
    glossyRate: GLOSSY_PHOTO_RATE,
    bulkTiers: BULK_TIERS.map((t) => ({
      min: t.min,
      max: Number.isFinite(t.max) ? t.max : null,
      bwRate: t.bwRate,
      colorRate: t.colorRate,
    })),
    hub: CHALA_HUB,
    localities: Object.values(LOCALITIES),
    bindingFees: { ...SHOP_BINDING_FEES },
    supportPhone: String(settings?.business_phone || '9016703180')
      .replace(/\D/g, '')
      .slice(-10) || '9016703180',
    settings: {
      businessName: settings?.business_name || 'PrintKarr',
      businessAddress: settings?.business_address || CHALA_HUB.address,
      hours: settings?.hours || '24x7 Express Dispatch',
      maxFileMb: settings?.order_max_file_mb ?? 20,
      maxPages: settings?.order_max_pages ?? 1000,
      minTotal: settings?.order_min_total ?? 0,
      festivalTheme: settings?.festival_theme || null,
    },
    campaign: {
      walletOffers,
      firstPrint: settings?.campaign?.first_print || { enabled: true, pages: 50 },
      deliverySlots,
      campuses,
      guaranteeEnabled: settings?.campaign?.delivery?.guarantee_enabled ?? true,
      lateCredit: settings?.campaign?.delivery?.late_credit ?? 20,
    },
    printOffers,
    coupons,
    packs,
    shops,
    reviews,
  };

  return {
    ok: true,
    serverTime: new Date().toISOString(),
    catalogHash: hashSyncPayload(catalogBody),
    ...catalogBody,
  };
}

export async function fetchCustomerOrdersList(env: DbEnv, rawQuery: string) {
  const q = rawQuery.trim();
  if (!q) return { orders: [], ordersHash: hashSyncPayload([]) };

  const digits = q.replace(/\D/g, '');
  const looksLikePhone = digits.length >= 10 && !/^PK-/i.test(q);

  let rows: any[] = [];
  if (looksLikePhone) {
    const last10 = digits.slice(-10);
    const res = await env.DB.prepare(
      `SELECT DISTINCT o.*,
              COALESCE(a.name, u.name, 'Customer') AS customer_name,
              COALESCE(a.phone, u.phone, '') AS customer_phone,
              COALESCE(a.address, '') AS customer_address,
              COALESCE(a.area, o.delivery_zone) AS customer_area,
              COALESCE(a.pin, '') AS customer_pin,
              s.name AS shop_name,
              s.slug AS shop_slug
       FROM orders o
       LEFT JOIN addresses a ON a.id = o.address_id
       LEFT JOIN users u ON u.id = o.customer_id
       LEFT JOIN shops s ON s.id = o.shop_id
       WHERE o.is_deleted = 0
         AND (
           REPLACE(REPLACE(REPLACE(COALESCE(a.phone, ''), ' ', ''), '-', ''), '+', '') LIKE ?
           OR REPLACE(REPLACE(REPLACE(COALESCE(u.phone, ''), ' ', ''), '-', ''), '+', '') LIKE ?
         )
       ORDER BY o.created_at DESC
       LIMIT 25`
    )
      .bind(`%${last10}`, `%${last10}`)
      .all();
    rows = (res.results || []) as any[];
  } else {
    const row = await env.DB.prepare(
      `SELECT o.*,
              COALESCE(a.name, u.name, 'Customer') AS customer_name,
              COALESCE(a.phone, u.phone, '') AS customer_phone,
              COALESCE(a.address, '') AS customer_address,
              COALESCE(a.area, o.delivery_zone) AS customer_area,
              COALESCE(a.pin, '') AS customer_pin,
              s.name AS shop_name,
              s.slug AS shop_slug
       FROM orders o
       LEFT JOIN addresses a ON a.id = o.address_id
       LEFT JOIN users u ON u.id = o.customer_id
       LEFT JOIN shops s ON s.id = o.shop_id
       WHERE UPPER(o.id) = UPPER(?) AND o.is_deleted = 0
       LIMIT 1`
    )
      .bind(q)
      .first<any>();
    if (row) rows = [row];
  }

  const orders = rows.map((o) => ({
    id: o.id,
    tokenNumber: o.token_number || null,
    shopId: o.shop_id || null,
    shopSlug: o.shop_slug || null,
    shopName: o.shop_name || 'PrintKarr Vapi Hub',
    document: o.document,
    pages: Number(o.pages),
    copies: Number(o.copies),
    printType: o.print_type,
    sides: o.sides,
    paperGsm: o.paper_gsm,
    binding: o.binding,
    deliveryMode: o.delivery_mode,
    deliveryZone: o.delivery_zone,
    customerName: o.customer_name,
    customerPhone: o.customer_phone,
    customerAddress: o.customer_address,
    customerArea: o.customer_area,
    customerPin: o.customer_pin,
    subtotal: Number(o.subtotal || 0),
    bulkDiscount: Number(o.bulk_discount || 0),
    couponDiscount: Number(o.coupon_discount || 0),
    deliveryFee: Number(o.delivery_fee || 0),
    lateNightFee: Number(o.late_night_fee || 0),
    total: Number(o.total),
    status: o.status,
    paymentStatus: o.payment_status,
    paymentMethod: o.payment_method || 'cod',
    printProgress: typeof o.print_progress === 'number' ? o.print_progress : null,
    printError: o.print_error || null,
    riderLat: typeof o.rider_lat === 'number' ? o.rider_lat : null,
    riderLng: typeof o.rider_lng === 'number' ? o.rider_lng : null,
    riderUpdatedAt: o.rider_updated_at || null,
    createdAt: o.created_at,
    updatedAt: o.updated_at || o.created_at,
    printedAt: o.printed_at || null,
  }));

  return { orders, ordersHash: hashSyncPayload(orders) };
}

export async function fetchCustomerWalletSnapshot(env: DbEnv, rawPhone: string) {
  const phone = normalizeIndianPhone10(rawPhone);
  const activeOffers = await getActiveWalletOffers(env);
  const offers = activeOffers.map((w) => ({
    id: w.id,
    name: w.name,
    amount: w.amount,
    bonus: w.bonus,
    freeFiles: w.free_files || 0,
  }));

  if (!phone) {
    const empty = { balance: 0, offers, transactions: [] as any[] };
    return { ...empty, walletHash: hashSyncPayload(empty), customerId: null };
  }

  const user = await resolveMobileCustomer(env, phone, undefined, false);
  if (!user) {
    const empty = { balance: 0, offers, transactions: [] as any[] };
    return { ...empty, walletHash: hashSyncPayload(empty), customerId: null };
  }

  const wallet = (await getWallet(env, user.id)) || (await createWallet(env, user.id));
  const txRes = await env.DB.prepare(
    `SELECT id, type, amount, balance_after, order_id, description, created_at
     FROM wallet_transactions WHERE customer_id = ? ORDER BY created_at DESC LIMIT 20`
  )
    .bind(user.id)
    .all();

  const body = {
    balance: Math.round(Number(wallet.balance || 0) * 100) / 100,
    offers,
    transactions: (txRes.results || []).map((t: any) => ({
      id: t.id,
      type: t.type,
      amount: Number(t.amount),
      balanceAfter: Number(t.balance_after),
      orderId: t.order_id || null,
      description: t.description,
      createdAt: t.created_at,
    })),
  };

  return {
    customerId: user.id,
    ...body,
    walletHash: hashSyncPayload(body),
  };
}
