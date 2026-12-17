import type { APIRoute } from 'astro';
import { env as cfEnv } from 'cloudflare:workers';
import { getPricing, getSettings, type DbEnv } from '../../lib/db';
import { CATALOG_PRODUCTS, CATEGORIES } from '../../lib/catalog';
import { BULK_TIERS, CHALA_HUB, FREE_DELIVERY_THRESHOLD } from '../../lib/pricing';

export const prerender = false;

function corsHeaders(request: Request) {
  const origin = request.headers.get('Origin') || '*';
  const allowed =
    origin === 'https://printkarr.in' ||
    origin === 'https://app.printkarr.in' ||
    origin === 'https://localhost' ||
    origin === 'capacitor://localhost' ||
    origin.startsWith('http://127.0.0.1:') ||
    origin.startsWith('http://localhost:');

  return {
    'Content-Type': 'application/json',
    'Cache-Control': 'public, max-age=30',
    'Access-Control-Allow-Origin': allowed ? origin : 'https://printkarr.in',
    'Access-Control-Allow-Credentials': 'true',
  };
}

export const OPTIONS: APIRoute = async ({ request }) => {
  return new Response(null, {
    status: 204,
    headers: {
      ...corsHeaders(request),
      'Access-Control-Allow-Methods': 'GET, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Accept',
    },
  });
};

/**
 * Single server-driven configuration for Web, Ordering App, and Android APK (Master Prompt §5 & §8).
 * Prices, delivery toggles, banners, categories, and shop status are editable in Admin without rebuilding the APK.
 */
export const GET: APIRoute = async ({ request }) => {
  const runtime = cfEnv as unknown as DbEnv & Record<string, any>;

  let shopStatus: 'open' | 'busy' | 'closed' = 'open';
  let settings: any = null;
  let livePricing: any = null;

  if (runtime?.DB) {
    try {
      const [s, p, statusRow] = await Promise.all([
        getSettings(runtime).catch(() => null),
        getPricing(runtime).catch(() => null),
        runtime.DB.prepare("SELECT value FROM settings WHERE key = 'shop_status'").first<any>().catch(() => null),
      ]);
      settings = s;
      livePricing = p;
      const rawStatus = statusRow?.value ? String(statusRow.value).replace(/^"|"$/g, '') : '';
      if (rawStatus === 'open' || rawStatus === 'busy' || rawStatus === 'closed') {
        shopStatus = rawStatus;
      }
    } catch {}
  }

  // Admin-configurable delivery config (defaults remain safe & admin-editable)
  const adminDelivery = settings?.delivery_config || {};
  const deliveryConfirmed = adminDelivery.confirmed !== undefined ? Boolean(adminDelivery.confirmed) : true;
  const freeDeliveryEnabled = adminDelivery.freeDeliveryEnabled !== undefined ? Boolean(adminDelivery.freeDeliveryEnabled) : true;
  const freeDeliveryThreshold = Number(adminDelivery.freeDeliveryThreshold ?? FREE_DELIVERY_THRESHOLD);

  const etaText =
    shopStatus === 'busy'
      ? 'Busy right now · 45–60 min'
      : shopStatus === 'closed'
        ? 'Shop closed · Pre-order for next slot'
        : String(adminDelivery.etaText || '30–45 min in Vapi');

  const bwBase = Number(livePricing?.bw || 3);
  const colBase = Number(livePricing?.color || 6);

  const payload = {
    shopStatus,
    etaText,
    hoursText: String(settings?.hours || '8:00 AM – 10:00 PM'),
    supportPhone: String(settings?.business_phone || '+91 90167 03180'),
    whatsappNumber: '919016703180',
    hubAddress: CHALA_HUB.address,
    pricing: {
      slabs: BULK_TIERS.map((t, i) => ({
        minSides: i === 0 ? 1 : t.min,
        maxSides: Number.isFinite(t.max) ? t.max : null,
        bwRate: i === 0 ? bwBase : t.bwRate,
        colorRate: i === 0 ? colBase : t.colorRate,
      })),
      paperExtraPerSide: {
        '75gsm': 0,
        '100gsm': 1,
        glossy: 0,
        cardstock: 0,
        sticker: 0,
      },
      specialtyPerPage: {
        glossy: 17,
        cardstock: 25,
        sticker: 69,
      },
      bindingFees: {
        none: 0,
        staple: 5,
        spiral: 30,
        wiro: 45,
        hardcover: 120,
      },
      delivery: {
        confirmed: deliveryConfirmed,
        baseFee: Number(adminDelivery.baseFee ?? 20),
        baseKm: Number(adminDelivery.baseKm ?? 2),
        perExtraKm: Number(adminDelivery.perExtraKm ?? 6),
        lateNightFee: Number(adminDelivery.lateNightFee ?? 30),
        lateNightStartMinuteIst: 1410,
        lateNightEndMinuteIst: 360,
        pickupFee: 0,
        freeDeliveryEnabled,
        freeDeliveryThreshold,
      },
    },
    banners: freeDeliveryEnabled
      ? [
          {
            id: 'free-delivery',
            title: `Free delivery above ₹${freeDeliveryThreshold}`,
            body: 'Upload files and ready prints in one cart. Chala Hub pickup is always ₹0.',
            ctaLabel: 'Browse Shop',
            ctaHref: '/shop',
            active: true,
          },
        ]
      : [],
    categories: CATEGORIES,
    products: CATALOG_PRODUCTS,
    updatedAt: new Date().toISOString(),
  };

  return new Response(JSON.stringify(payload), {
    status: 200,
    headers: corsHeaders(request),
  });
};
