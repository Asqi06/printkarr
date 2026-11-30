import type { APIRoute } from 'astro';
import { env as cfEnv } from 'cloudflare:workers';
import { updateOrder, type DbEnv } from '../../../../lib/db';
import { deleteOrderFile, getShopBySlug } from '../../../../lib/shops';

export const prerender = false;

const JSON_HEADERS = { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' };

export const GET: APIRoute = async ({ params, url }) => {
  const env = cfEnv as unknown as DbEnv;
  if (!env?.DB) {
    return new Response(JSON.stringify({ error: 'Database unavailable' }), { status: 503, headers: JSON_HEADERS });
  }

  const shop = await getShopBySlug(env, String(params.slug || ''));
  if (!shop) {
    return new Response(JSON.stringify({ error: 'Shop not found' }), { status: 404, headers: JSON_HEADERS });
  }

  const orderId = (url.searchParams.get('order') || '').trim();
  if (!/^PK-[A-Z0-9-]{3,}$/.test(orderId)) {
    return new Response(JSON.stringify({ error: 'Invalid order ID' }), { status: 400, headers: JSON_HEADERS });
  }

  const row = await env.DB.prepare(
    `SELECT id, token_number, document, pages, copies, print_type, sides, binding, total,
            status, payment_status, payment_method, print_error, created_at, updated_at, printed_at
     FROM orders
     WHERE id = ? AND shop_id = ? AND is_deleted = 0
     LIMIT 1`
  )
    .bind(orderId, shop.id)
    .first<any>();

  if (!row) {
    return new Response(JSON.stringify({ error: 'Order not found for this shop' }), { status: 404, headers: JSON_HEADERS });
  }

  return new Response(
    JSON.stringify({
      ok: true,
      order: {
        id: row.id,
        tokenNumber: row.token_number || row.id.slice(-4),
        document: row.document,
        pages: Number(row.pages),
        copies: Number(row.copies),
        printType: row.print_type,
        sides: row.sides,
        binding: row.binding,
        total: Number(row.total),
        status: row.status,
        paymentStatus: row.payment_status,
        paymentMethod: row.payment_method,
        printError: row.print_error || null,
        createdAt: row.created_at,
        updatedAt: row.updated_at,
        printedAt: row.printed_at || null,
      },
    }),
    { status: 200, headers: JSON_HEADERS }
  );
};

export const POST: APIRoute = async ({ params, request }) => {
  const env = cfEnv as unknown as DbEnv & { UPLOADS?: R2Bucket };
  if (!env?.DB) {
    return new Response(JSON.stringify({ error: 'Database unavailable' }), { status: 503, headers: JSON_HEADERS });
  }

  const shop = await getShopBySlug(env, String(params.slug || ''));
  if (!shop) {
    return new Response(JSON.stringify({ error: 'Shop not found' }), { status: 404, headers: JSON_HEADERS });
  }

  let body: { orderId?: string; action?: string } = {};
  try {
    body = await request.json();
  } catch {
    return new Response(JSON.stringify({ error: 'Invalid JSON request' }), { status: 400, headers: JSON_HEADERS });
  }

  const orderId = String(body.orderId || '').trim();
  if (body.action !== 'confirm_collected' || !/^PK-[A-Z0-9-]{3,}$/.test(orderId)) {
    return new Response(JSON.stringify({ error: 'Invalid collection request' }), { status: 400, headers: JSON_HEADERS });
  }

  const row = await env.DB.prepare(
    `SELECT id, status, payment_status, stored_filename FROM orders WHERE id = ? AND shop_id = ? AND is_deleted = 0 LIMIT 1`
  )
    .bind(orderId, shop.id)
    .first<{ id: string; status: string; payment_status: string; stored_filename: string }>();

  if (!row) {
    return new Response(JSON.stringify({ error: 'Order not found' }), { status: 404, headers: JSON_HEADERS });
  }

  if (row.status === 'DELIVERED') {
    await deleteOrderFile(env, row.stored_filename);
    return new Response(JSON.stringify({ ok: true, status: 'DELIVERED', paymentStatus: row.payment_status }), {
      status: 200,
      headers: JSON_HEADERS,
    });
  }

  if (!['PRINTED', 'READY_FOR_PICKUP'].includes(row.status)) {
    return new Response(JSON.stringify({ error: 'Order is not printed yet.' }), { status: 409, headers: JSON_HEADERS });
  }

  // Never let customer self-mark payment_status = 'paid'; preserve unpaid flag for counter cash verification.
  await updateOrder(env, row.id, {
    status: 'DELIVERED',
    print_awaiting_verification: false,
  });
  await deleteOrderFile(env, row.stored_filename);

  return new Response(
    JSON.stringify({ ok: true, orderId: row.id, status: 'DELIVERED', paymentStatus: row.payment_status }),
    { status: 200, headers: JSON_HEADERS }
  );
};
