import type { APIRoute } from 'astro';
import { env as cfEnv } from 'cloudflare:workers';
import { getOrderById, updateOrder, type DbEnv } from '../../../../lib/db';
import { canTransitionOrderStatus } from '../../../../lib/compliance';
import { purgeOrderFilesAfterPrint, PURGE_TRIGGER_STATUSES } from '../../../../lib/privacy/purge-files';

export const prerender = false;

const ALLOWED_STATUSES = new Set([
  'CREATED', 'PAYMENT_PENDING', 'CONFIRMED', 'PRINT_QUEUE', 'PRINTING',
  'PRINTED', 'READY_FOR_PICKUP', 'RIDER_ASSIGNED', 'OUT_FOR_DELIVERY',
  'DELIVERED', 'CANCELLED', 'PAYMENT_FAILED', 'PRINT_FAILED',
  'DELIVERY_FAILED', 'REFUNDED',
]);

export const POST: APIRoute = async ({ request, locals }) => {
  // Middleware already enforces admin role, double-check defense in depth
  if (!locals.user || locals.user.role !== 'admin') {
    return new Response(JSON.stringify({ error: 'Forbidden' }), {
      status: 403,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const env = cfEnv as unknown as DbEnv & { UPLOADS?: R2Bucket };
  if (!env?.DB) {
    return new Response(JSON.stringify({ error: 'Database not bound' }), {
      status: 503,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  try {
    const body = await request.json() as { orderId?: string; status?: string; confirmOverride?: boolean };
    const orderId = body.orderId?.trim();
    const nextStatus = body.status?.trim();

    if (!orderId || !nextStatus || !ALLOWED_STATUSES.has(nextStatus)) {
      return new Response(JSON.stringify({ error: 'Invalid orderId or status' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const order = await getOrderById(env, orderId);
    if (!order) {
      return new Response(JSON.stringify({ error: 'Order not found' }), {
        status: 404,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    if (!canTransitionOrderStatus(order.status, nextStatus, Boolean(body.confirmOverride))) {
      return new Response(
        JSON.stringify({ error: `Cannot change order from ${order.status} to ${nextStatus} without explicit confirmation.` }),
        { status: 409, headers: { 'Content-Type': 'application/json' } }
      );
    }

    await updateOrder(env, orderId, { status: nextStatus as any });
    let fileDeleted = false;
    if (PURGE_TRIGGER_STATUSES.has(nextStatus)) {
      const purge = await purgeOrderFilesAfterPrint(env, orderId);
      fileDeleted = purge.deletedKeys.length > 0 || purge.alreadyDeleted;
    }
    return new Response(JSON.stringify({ ok: true, orderId, status: nextStatus, fileDeleted }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch {
    return new Response(JSON.stringify({ error: 'Failed to update order status' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
};
