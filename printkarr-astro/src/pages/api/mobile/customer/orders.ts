import type { APIRoute } from 'astro';
import { env as cfEnv } from 'cloudflare:workers';
import type { DbEnv } from '../../../../lib/db';

export const prerender = false;

const JSON_HEADERS = { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' };
const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: JSON_HEADERS });

export const GET: APIRoute = async ({ url }) => {
  const env = cfEnv as unknown as DbEnv;
  if (!env?.DB) return json({ error: 'Database unavailable' }, 503);

  const rawQuery = (url.searchParams.get('q') || url.searchParams.get('order') || url.searchParams.get('phone') || '').trim();
  if (!rawQuery) {
    return json({ ok: true, orders: [] });
  }

  const digits = rawQuery.replace(/\D/g, '');
  const looksLikePhone = digits.length >= 10 && !/^PK-/i.test(rawQuery);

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
              s.name AS shop_name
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
              s.name AS shop_name
       FROM orders o
       LEFT JOIN addresses a ON a.id = o.address_id
       LEFT JOIN users u ON u.id = o.customer_id
       LEFT JOIN shops s ON s.id = o.shop_id
       WHERE UPPER(o.id) = UPPER(?) AND o.is_deleted = 0
       LIMIT 1`
    )
      .bind(rawQuery)
      .first<any>();
    if (row) rows = [row];
  }

  return json({
    ok: true,
    serverTime: new Date().toISOString(),
    orders: rows.map((o) => ({
      id: o.id,
      tokenNumber: o.token_number || null,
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
      total: Number(o.total),
      status: o.status,
      paymentStatus: o.payment_status,
      paymentMethod: o.payment_method || 'cod',
      riderLat: typeof o.rider_lat === 'number' ? o.rider_lat : null,
      riderLng: typeof o.rider_lng === 'number' ? o.rider_lng : null,
      riderUpdatedAt: o.rider_updated_at || null,
      createdAt: o.created_at,
    })),
  });
};
