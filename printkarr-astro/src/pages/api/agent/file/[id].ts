import type { APIRoute } from 'astro';
import { env as cfEnv } from 'cloudflare:workers';
import type { DbEnv, Order } from '../../../../lib/db';
import { getShopByAgentToken } from '../../../../lib/shops';

export const prerender = false;

function extractBearer(request: Request): string {
  const auth = request.headers.get('authorization') || '';
  return auth.startsWith('Bearer ') ? auth.slice(7).trim() : '';
}

export const GET: APIRoute = async ({ params, request }) => {
  const env = cfEnv as unknown as DbEnv & { UPLOADS?: R2Bucket };
  if (!env?.DB || !env?.UPLOADS) {
    return new Response('Storage unavailable', { status: 503 });
  }

  const shop = await getShopByAgentToken(env, extractBearer(request));
  if (!shop) {
    return new Response('Unauthorized', { status: 401 });
  }

  const orderId = String(params.id || '').trim();
  const order = await env.DB.prepare(
    `SELECT id, stored_filename, file_ext FROM orders
     WHERE id = ? AND shop_id = ? AND is_deleted = 0
     LIMIT 1`
  )
    .bind(orderId, shop.id)
    .first<Pick<Order, 'id' | 'stored_filename' | 'file_ext'>>();

  if (!order) {
    return new Response('Order not found for this shop', { status: 404 });
  }

  const obj = await env.UPLOADS.get(order.stored_filename);
  if (!obj) {
    return new Response('File missing in R2', { status: 404 });
  }

  const contentType =
    order.file_ext === 'pdf'
      ? 'application/pdf'
      : order.file_ext === 'png'
        ? 'image/png'
        : 'image/jpeg';

  return new Response(obj.body, {
    status: 200,
    headers: {
      'Content-Type': contentType,
      'Cache-Control': 'no-store',
    },
  });
};
