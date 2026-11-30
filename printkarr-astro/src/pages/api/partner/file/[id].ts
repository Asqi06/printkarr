import type { APIRoute } from 'astro';
import { env as cfEnv } from 'cloudflare:workers';
import type { DbEnv, Order } from '../../../../lib/db';
import { getPartnerFromRequest } from '../../../../lib/shops';

export const prerender = false;

export const GET: APIRoute = async ({ params, request }) => {
  const env = cfEnv as unknown as DbEnv & { UPLOADS?: R2Bucket; SESSION_SECRET?: string };
  if (!env?.DB || !env?.UPLOADS) {
    return new Response('Storage unavailable', { status: 503 });
  }

  const session = await getPartnerFromRequest(request, env);
  if (!session) {
    return new Response('Unauthorized', { status: 401 });
  }

  const orderId = String(params.id || '').trim();
  const order = await env.DB.prepare(
    'SELECT id, document, file_ext, stored_filename FROM orders WHERE id = ? AND shop_id = ? AND is_deleted = 0 LIMIT 1'
  )
    .bind(orderId, session.shopId)
    .first<Pick<Order, 'id' | 'document' | 'file_ext' | 'stored_filename'>>();

  if (!order) {
    return new Response('Order not found', { status: 404 });
  }

  const obj = await env.UPLOADS.get(order.stored_filename);
  if (!obj) {
    return new Response('File was auto-deleted after printing for customer privacy.', { status: 410 });
  }

  const safeName = (order.document || `${order.id}.${order.file_ext}`).replace(/[^\w.-]+/g, '_');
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
      'Content-Disposition': `inline; filename="${safeName}"`,
      'Cache-Control': 'no-store',
    },
  });
};
