import type { APIRoute } from 'astro';
import { env as cfEnv } from 'cloudflare:workers';
import type { DbEnv, Order } from '../../../../lib/db';
import { getShopByAgentToken, touchShopAgentHeartbeat } from '../../../../lib/shops';
import { purgeOrderFilesAfterPrint } from '../../../../lib/privacy/purge-files';

export const prerender = false;

const JSON_HEADERS = { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' };
const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: JSON_HEADERS });

function extractBearer(request: Request): string {
  const auth = request.headers.get('authorization') || '';
  return auth.startsWith('Bearer ') ? auth.slice(7).trim() : '';
}

export const GET: APIRoute = async ({ params, request }) => {
  const env = cfEnv as unknown as DbEnv;
  if (!env?.DB) return json({ error: 'Database unavailable' }, 503);

  const shop = await getShopByAgentToken(env, extractBearer(request));
  if (!shop) return json({ error: 'Unauthorized' }, 401);

  if (params.action !== 'progress') {
    return json({ error: 'Method not allowed' }, 405);
  }

  const orderId = String(params.id || '').trim();
  const order = await env.DB.prepare(
    'SELECT id, status, print_stop_requested FROM orders WHERE id = ? AND shop_id = ? AND is_deleted = 0 LIMIT 1'
  )
    .bind(orderId, shop.id)
    .first<Pick<Order, 'id' | 'status' | 'print_stop_requested'>>();

  if (!order) return json({ error: 'Order not found' }, 404);
  return json({ ok: true, stopRequested: Boolean(order.print_stop_requested), status: order.status });
};

export const POST: APIRoute = async ({ params, request }) => {
  const env = cfEnv as unknown as DbEnv & { UPLOADS?: R2Bucket };
  if (!env?.DB) return json({ error: 'Database unavailable' }, 503);

  const shop = await getShopByAgentToken(env, extractBearer(request));
  if (!shop) return json({ error: 'Unauthorized' }, 401);

  const printerName = request.headers.get('x-printer-name')?.trim() || null;
  await touchShopAgentHeartbeat(env, shop.id, printerName);

  const orderId = String(params.id || '').trim();
  const action = String(params.action || '').trim();
  let body: Record<string, any> = {};
  try {
    body = await request.json();
  } catch {
    body = {};
  }

  const now = new Date().toISOString();

  if (action === 'started') {
    // Atomic claim: only succeeds if the order belongs to this shop and is still in PRINT_QUEUE.
    const res = await env.DB.prepare(
      `UPDATE orders
       SET status = 'PRINTING',
           print_agent_active = 1,
           print_owner = ?,
           print_progress = 10,
           print_stop_requested = 0,
           print_error = NULL,
           updated_at = ?
       WHERE id = ? AND shop_id = ? AND status = 'PRINT_QUEUE' AND is_deleted = 0`
    )
      .bind(printerName || shop.slug, now, orderId, shop.id)
      .run();

    if (!res.meta?.changes) {
      return json({ error: 'Order already claimed or not queued' }, 409);
    }
    return json({ ok: true, status: 'PRINTING' });
  }

  const order = await env.DB.prepare(
    'SELECT id, status, stored_filename, print_stop_requested FROM orders WHERE id = ? AND shop_id = ? AND is_deleted = 0 LIMIT 1'
  )
    .bind(orderId, shop.id)
    .first<Pick<Order, 'id' | 'status' | 'stored_filename' | 'print_stop_requested'>>();

  if (!order) return json({ error: 'Order not found for this shop' }, 404);

  if (action === 'progress') {
    const phase = String(body.phase || '');
    const pct = phase === 'cover' ? 35 : 70;
    await env.DB.prepare('UPDATE orders SET print_progress = ?, updated_at = ? WHERE id = ? AND shop_id = ?')
      .bind(pct, now, orderId, shop.id)
      .run();
    return json({ ok: true, stopRequested: Boolean(order.print_stop_requested) });
  }

  if (action === 'done') {
    const drained = body.queueDrained !== false;
    await env.DB.prepare(
      `UPDATE orders
       SET status = 'PRINTED',
           print_agent_active = 0,
           print_progress = 100,
           print_awaiting_verification = ?,
           print_error = NULL,
           printed_at = ?,
           updated_at = ?
       WHERE id = ? AND shop_id = ?`
    )
      .bind(drained ? 0 : 1, now, now, orderId, shop.id)
      .run();
    // Immediately wipe customer's private files + drafts from R2 once the printer queue drained cleanly.
    const purge = drained ? await purgeOrderFilesAfterPrint(env, orderId) : null;
    const fileDeleted = Boolean(purge && (purge.deletedKeys.length > 0 || purge.alreadyDeleted));
    return json({ ok: true, status: 'PRINTED', verificationRequired: !drained, fileDeleted, deletedKeys: purge?.deletedKeys || [] });
  }

  if (action === 'failed') {
    const errMsg = String(body.error || 'Printer reported an error').trim().slice(0, 280);
    await env.DB.prepare(
      `UPDATE orders
       SET status = 'PRINT_FAILED',
           print_agent_active = 0,
           print_error = ?,
           updated_at = ?
       WHERE id = ? AND shop_id = ?`
    )
      .bind(errMsg, now, orderId, shop.id)
      .run();
    return json({ ok: true, status: 'PRINT_FAILED' });
  }

  return json({ error: 'Unknown agent action' }, 404);
};
