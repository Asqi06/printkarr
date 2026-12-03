import type { APIRoute } from 'astro';
import { env as cfEnv } from 'cloudflare:workers';
import type { DbEnv, Order } from '../../../../../lib/db';

export const prerender = false;

export const GET: APIRoute = async ({ params, locals }) => {
  if (!locals.user || locals.user.role !== 'admin') {
    return new Response('Forbidden', { status: 403 });
  }

  const env = cfEnv as unknown as DbEnv & { UPLOADS?: R2Bucket };
  if (!env?.DB || !env?.UPLOADS) {
    return new Response('Storage unavailable', { status: 503 });
  }

  const orderId = String(params.id || '').trim();
  const order = await env.DB.prepare(
    'SELECT id, document, stored_filename, file_ext FROM orders WHERE id = ? AND is_deleted = 0 LIMIT 1'
  )
    .bind(orderId)
    .first<Pick<Order, 'id' | 'document' | 'stored_filename' | 'file_ext'>>();

  if (!order) {
    return new Response('Order not found', { status: 404 });
  }

  const obj = await env.UPLOADS.get(order.stored_filename);
  if (!obj) {
    return new Response('File already auto-deleted after printing or delivery.', { status: 404 });
  }

  const contentType =
    order.file_ext === 'pdf'
      ? 'application/pdf'
      : order.file_ext === 'png'
        ? 'image/png'
        : 'image/jpeg';
  const safeName = (order.document || `${order.id}.${order.file_ext}`).replace(/[^\w.\- ()]/g, '_');

  return new Response(obj.body, {
    status: 200,
    headers: {
      'Content-Type': contentType,
      'Content-Disposition': `inline; filename="${safeName}"`,
      'Cache-Control': 'no-store',
    },
  });
};
