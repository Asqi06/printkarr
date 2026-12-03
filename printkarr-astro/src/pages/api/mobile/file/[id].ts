import type { APIRoute } from 'astro';
import { env as cfEnv } from 'cloudflare:workers';
import type { DbEnv, Order } from '../../../../lib/db';
import { getMobileAuth, verifyMobileToken } from '../../../../lib/mobile';

export const prerender = false;

export const GET: APIRoute = async ({ params, request, url }) => {
  const env = cfEnv as unknown as DbEnv & { UPLOADS?: R2Bucket; SESSION_SECRET?: string };
  if (!env?.DB || !env?.UPLOADS) {
    return new Response('Storage unavailable', { status: 503 });
  }

  const queryToken = url.searchParams.get('token')?.trim();
  const auth = (await getMobileAuth(request, env)) || (queryToken ? await verifyMobileToken(queryToken, env) : null);
  if (!auth || (auth.role !== 'admin' && auth.role !== 'shop_owner')) {
    return new Response('Unauthorized', { status: 401 });
  }

  const orderId = String(params.id || '').trim();
  if (!orderId) return new Response('Missing order ID', { status: 400 });

  const order =
    auth.role === 'admin'
      ? await env.DB.prepare('SELECT id, document, stored_filename, file_ext FROM orders WHERE id = ? AND is_deleted = 0 LIMIT 1')
          .bind(orderId)
          .first<Pick<Order, 'id' | 'document' | 'stored_filename' | 'file_ext'>>()
      : await env.DB.prepare('SELECT id, document, stored_filename, file_ext FROM orders WHERE id = ? AND shop_id = ? AND is_deleted = 0 LIMIT 1')
          .bind(orderId, auth.shopId || '')
          .first<Pick<Order, 'id' | 'document' | 'stored_filename' | 'file_ext'>>();

  if (!order) {
    return new Response('Order not found', { status: 404 });
  }

  const obj = await env.UPLOADS.get(order.stored_filename);
  if (!obj) {
    return new Response('File has already been auto-deleted after printing/delivery.', { status: 404 });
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
