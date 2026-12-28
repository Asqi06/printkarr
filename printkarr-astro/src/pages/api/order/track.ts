import type { APIRoute } from 'astro';
import { env as cfEnv } from 'cloudflare:workers';
import { getOrderById, updateOrder, type DbEnv, type OrderStatus } from '../../../lib/db';
import { CHALA_HUB } from '../../../lib/pricing';
import { getSessionUser, isLocalDevOrigin } from '../../../lib/auth/session';
import { getMobileAuth } from '../../../lib/mobile';
import { purgeOrderFilesAfterPrint, PURGE_TRIGGER_STATUSES } from '../../../lib/privacy/purge-files';

export const prerender = false;

const RIDER_ALLOWED_STATUSES = new Set<OrderStatus>([
  'RIDER_ASSIGNED',
  'OUT_FOR_DELIVERY',
  'DELIVERED',
]);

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
    'Cache-Control': 'no-store',
    'Access-Control-Allow-Origin': allowed ? origin : 'https://printkarr.in',
    'Access-Control-Allow-Credentials': 'true',
  };
}

export const OPTIONS: APIRoute = async ({ request }) =>
  new Response(null, {
    status: 204,
    headers: {
      ...corsHeaders(request),
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    },
  });

export interface TrailPoint {
  lat: number;
  lng: number;
  ts: string;
}

export interface RiderTelemetry {
  orderId: string;
  riderId: string;
  lat: number;
  lng: number;
  heading?: number;
  speedKmh?: number;
  accuracy?: number;
  riderName: string;
  riderPhone: string;
  updatedAt: string;
  trail: TrailPoint[];
}

async function resolveOperatorAuth(
  request: Request,
  cookies: Parameters<APIRoute>[0]['cookies'],
  url: URL,
  runtime: DbEnv & { SESSION_SECRET?: string }
): Promise<{ id: string; name: string; role: 'rider' | 'admin' } | null> {
  // 1. Mobile Rider/Admin APK Bearer token (from /api/mobile/auth)
  const mobileAuth = await getMobileAuth(request, runtime);
  if (mobileAuth && (mobileAuth.role === 'rider' || mobileAuth.role === 'admin')) {
    return {
      id: mobileAuth.userId || mobileAuth.role,
      name: mobileAuth.name || (mobileAuth.role === 'admin' ? 'Admin' : 'PrintKarr Rider'),
      role: mobileAuth.role,
    };
  }
  // 2. Web session cookie (Admin / Rider web panel)
  const sessionId = cookies.get('pk_session')?.value;
  const user = sessionId ? await getSessionUser(sessionId, runtime as any, isLocalDevOrigin(url)) : null;
  if (user && (user.role === 'rider' || user.role === 'admin')) {
    return { id: user.id, name: user.name || 'PrintKarr Rider', role: user.role };
  }
  return null;
}

/**
 * GET /api/order/track?id=PK-XXXX        -> Customer / Rider / Admin live order + MapLibre GPS telemetry
 * GET /api/order/track?fleet=1           -> Admin APK live fleet map of all active riders
 */
export const GET: APIRoute = async ({ request, cookies, url }) => {
  const headers = corsHeaders(request);
  const runtime = cfEnv as unknown as DbEnv & {
    SESSION?: KVNamespace;
    SESSIONS?: KVNamespace;
    SESSION_SECRET?: string;
    UPLOADS?: R2Bucket;
  };
  const kv = runtime.SESSION || runtime.SESSIONS;

  // Admin APK Fleet Map Endpoint
  if (url.searchParams.get('fleet') === '1') {
    const auth = await resolveOperatorAuth(request, cookies, url, runtime);
    if (!auth || auth.role !== 'admin') {
      return new Response(JSON.stringify({ error: 'Admin sign-in required for fleet map' }), {
        status: 403,
        headers,
      });
    }
    let fleet: RiderTelemetry[] = [];
    if (kv) {
      try {
        const raw = await kv.get('rider_fleet_index');
        if (raw) {
          const map = JSON.parse(raw) as Record<string, RiderTelemetry>;
          const cutoff = Date.now() - 2 * 3600 * 1000;
          fleet = Object.values(map).filter((r) => new Date(r.updatedAt).getTime() >= cutoff);
        }
      } catch {}
    }
    return new Response(
      JSON.stringify({
        ok: true,
        hub: { lat: CHALA_HUB.lat, lng: CHALA_HUB.lng, label: 'PrintKarr Chala Desk, Vapi' },
        activeCount: fleet.length,
        riders: fleet,
      }),
      { status: 200, headers }
    );
  }

  const orderId = (url.searchParams.get('id') || url.searchParams.get('orderId') || '').trim();
  if (!orderId) {
    return new Response(JSON.stringify({ error: 'Missing order id' }), { status: 400, headers });
  }
  if (!runtime?.DB) {
    return new Response(JSON.stringify({ error: 'Database not bound' }), { status: 503, headers });
  }

  const order = await getOrderById(runtime, orderId);
  if (!order) {
    return new Response(JSON.stringify({ error: 'Order not found' }), { status: 404, headers });
  }

  // Only reveal document name, exact street drop pin, and rider phone to order owner or staff
  const operator = await resolveOperatorAuth(request, cookies, url, runtime);
  const sessionId = cookies.get('pk_session')?.value;
  const sessionUser = !operator && sessionId ? await getSessionUser(sessionId, runtime as any, isLocalDevOrigin(url)) : null;
  const canSeePrivate = Boolean(operator || (sessionUser && sessionUser.id === order.customer_id));

const ZONE_COORDS: Record<string, { lat: number; lng: number; label: string }> = {
  pickup: { lat: 20.3872, lng: 72.8885, label: 'Chala Hub Self-Pickup' },
  chala: { lat: 20.3886, lng: 72.8938, label: 'Chala, Vapi' },
  rofel: { lat: 20.3992, lng: 72.8975, label: 'ROFEL / Namdha, Vapi' },
  gunjan: { lat: 20.3712, lng: 72.9056, label: 'Gunjan, Vapi' },
  station: { lat: 20.3736, lng: 72.9098, label: 'Vapi Station / Bazar' },
  gidc: { lat: 20.3621, lng: 72.9278, label: 'Vapi GIDC' },
  chanod: { lat: 20.3515, lng: 72.9364, label: 'Chanod / Dungra, Vapi' },
  daman_nani: { lat: 20.4152, lng: 72.8322, label: 'Nani Daman' },
  daman_moti: { lat: 20.3974, lng: 72.8328, label: 'Moti Daman' },
};

function resolveZoneCoords(zone?: string | null): { lat: number; lng: number; label: string } {
  const z = String(zone || '').toLowerCase();
  if (z.includes('moti')) return ZONE_COORDS.daman_moti;
  if (z.includes('daman')) return ZONE_COORDS.daman_nani;
  if (z.includes('chanod') || z.includes('dungra')) return ZONE_COORDS.chanod;
  if (z.includes('gidc') || z.includes('via')) return ZONE_COORDS.gidc;
  if (z.includes('station') || z.includes('bazar')) return ZONE_COORDS.station;
  if (z.includes('gunjan') || z.includes('koparli')) return ZONE_COORDS.gunjan;
  if (z.includes('rofel') || z.includes('namdha')) return ZONE_COORDS.rofel;
  if (z.includes('pickup')) return ZONE_COORDS.pickup;
  return ZONE_COORDS.chala;
}

  let rider: RiderTelemetry | null = null;
  let dest: { lat: number; lng: number; label: string } | null = null;
  if (kv) {
    try {
      const [rawRider, rawDest] = await Promise.all([
        kv.get(`rider_loc:${orderId}`),
        kv.get(`order_dest:${orderId}`),
      ]);
      if (rawRider) rider = JSON.parse(rawRider) as RiderTelemetry;
      if (rawDest) dest = JSON.parse(rawDest);
    } catch {}
  }

  const approxDest = resolveZoneCoords((order as any).delivery_zone);
  const finalDest = canSeePrivate ? (dest || approxDest) : approxDest;
  const publicRider = rider
    ? {
        lat: rider.lat,
        lng: rider.lng,
        heading: rider.heading,
        speedKmh: rider.speedKmh,
        riderName: canSeePrivate ? rider.riderName : String(rider.riderName || 'Rider').split(/\s+/)[0],
        ...(canSeePrivate ? { riderPhone: rider.riderPhone } : {}),
        updatedAt: rider.updatedAt,
      }
    : null;

  return new Response(
    JSON.stringify({
      ok: true,
      orderId: order.id,
      status: order.status,
      document: canSeePrivate ? ((order as any).document || (order as any).document_name || 'PrintKarr Order') : 'PrintKarr Order',
      pages: Number(order.pages || 1),
      copies: Number(order.copies || 1),
      colorMode: (order as any).print_type || (order as any).color_mode || 'bw',
      binding: order.binding || 'none',
      deliveryMode: order.delivery_mode === 'pickup' ? 'pickup' : 'address',
      paymentMethod: (order as any).payment_method || 'upi',
      createdAt: order.created_at,
      hub: { lat: CHALA_HUB.lat, lng: CHALA_HUB.lng, label: 'PrintKarr Chala Desk, Vapi' },
      dest: finalDest,
      rider: publicRider,
      trail: canSeePrivate ? (rider?.trail || []) : [],
    }),
    { status: 200, headers }
  );
};

/**
 * POST /api/order/track
 * Called by the Delivery (Rider) APK or Admin APK using Bearer token (/api/mobile/auth) or session cookie.
 * Stores live GPS + 40-point MapLibre breadcrumb trail, updates Admin fleet index, and optionally updates status.
 */
export const POST: APIRoute = async ({ request, cookies, url }) => {
  const headers = corsHeaders(request);
  const runtime = cfEnv as unknown as DbEnv & {
    SESSION?: KVNamespace;
    SESSIONS?: KVNamespace;
    SESSION_SECRET?: string;
    UPLOADS?: R2Bucket;
  };

  const auth = await resolveOperatorAuth(request, cookies, url, runtime);
  if (!auth) {
    return new Response(JSON.stringify({ error: 'Rider or Admin auth required' }), { status: 403, headers });
  }

  try {
    const body = (await request.json()) as {
      orderId?: string;
      lat?: number;
      lng?: number;
      heading?: number;
      speedKmh?: number;
      accuracy?: number;
      riderName?: string;
      riderPhone?: string;
      status?: OrderStatus;
    };

    const orderId = String(body.orderId || '').trim();
    const lat = Number(body.lat);
    const lng = Number(body.lng);
    if (!orderId || !Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) {
      return new Response(JSON.stringify({ error: 'Valid orderId, lat, and lng are required' }), {
        status: 400,
        headers,
      });
    }

    const kv = runtime.SESSION || runtime.SESSIONS;
    if (!kv) {
      return new Response(JSON.stringify({ error: 'KV not bound' }), { status: 503, headers });
    }

    const now = new Date().toISOString();
    let prevTrail: TrailPoint[] = [];
    try {
      const existingRaw = await kv.get(`rider_loc:${orderId}`);
      if (existingRaw) {
        const prev = JSON.parse(existingRaw) as RiderTelemetry;
        if (Array.isArray(prev.trail)) prevTrail = prev.trail;
      }
    } catch {}

    const nextTrail = [...prevTrail, { lat, lng, ts: now }].slice(-40);
    const telemetry: RiderTelemetry = {
      orderId,
      riderId: auth.id,
      lat,
      lng,
      heading: Number.isFinite(Number(body.heading)) ? Number(body.heading) : undefined,
      speedKmh: Number.isFinite(Number(body.speedKmh)) ? Number(body.speedKmh) : undefined,
      accuracy: Number.isFinite(Number(body.accuracy)) ? Number(body.accuracy) : undefined,
      riderName: body.riderName?.trim() || auth.name,
      riderPhone: body.riderPhone?.trim() || '+91 90167 03180',
      updatedAt: now,
      trail: nextTrail,
    };

    // 1. Save per-order live telemetry (6h TTL)
    await kv.put(`rider_loc:${orderId}`, JSON.stringify(telemetry), { expirationTtl: 6 * 3600 });

    // 2. Update Admin APK fleet index (keeps active riders visible on one MapLibre fleet map)
    try {
      const rawFleet = await kv.get('rider_fleet_index');
      const fleetMap: Record<string, RiderTelemetry> = rawFleet ? JSON.parse(rawFleet) : {};
      if (body.status === 'DELIVERED') {
        delete fleetMap[auth.id];
      } else {
        fleetMap[auth.id] = { ...telemetry, trail: nextTrail.slice(-10) };
      }
      await kv.put('rider_fleet_index', JSON.stringify(fleetMap), { expirationTtl: 6 * 3600 });
    } catch {}

    // 3. Optional status advance by Rider/Admin APK
    if (body.status && RIDER_ALLOWED_STATUSES.has(body.status) && runtime.DB) {
      await updateOrder(runtime, orderId, { status: body.status });
      if (PURGE_TRIGGER_STATUSES.has(body.status)) {
        await purgeOrderFilesAfterPrint(runtime, orderId);
      }
    }

    return new Response(JSON.stringify({ ok: true, orderId, rider: telemetry }), { status: 200, headers });
  } catch {
    return new Response(JSON.stringify({ error: 'Invalid rider location payload' }), { status: 400, headers });
  }
};
