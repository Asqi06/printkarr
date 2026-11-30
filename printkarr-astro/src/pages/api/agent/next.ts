import type { APIRoute } from 'astro';
import { env as cfEnv } from 'cloudflare:workers';
import type { DbEnv, Order } from '../../../lib/db';
import {
  buildAgentOrderPayload,
  getShopByAgentToken,
  getShopEntitlements,
  touchShopAgentHeartbeat,
} from '../../../lib/shops';

export const prerender = false;

const JSON_HEADERS = { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' };
const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: JSON_HEADERS });

function extractBearer(request: Request): string {
  const auth = request.headers.get('authorization') || '';
  return auth.startsWith('Bearer ') ? auth.slice(7).trim() : '';
}

export const GET: APIRoute = async ({ request }) => {
  const env = cfEnv as unknown as DbEnv;
  if (!env?.DB) return json({ error: 'Database unavailable' }, 503);

  const token = extractBearer(request);
  const shop = await getShopByAgentToken(env, token);
  if (!shop) return json({ error: 'Invalid or inactive shop agent token' }, 401);

  const printerName = request.headers.get('x-printer-name')?.trim() || null;
  await touchShopAgentHeartbeat(env, shop.id, printerName);

  const ent = getShopEntitlements(shop);
  if (!ent.isActive) {
    return json({ order: null, paused: true, reason: 'Shop 15-day trial or subscription expired. Renew in /partner to resume auto-print.' });
  }
  if (!ent.canAutoPrint) {
    return json({ order: null, paused: true, reason: 'PC Auto-Print Agent requires Premium or Advanced plan. Upgrade in /partner.' });
  }

  // Enforce strict serial printing per shop: never start a second job while one is active or unverified.
  const activeJob = await env.DB.prepare(
    `SELECT id, status, print_awaiting_verification FROM orders
     WHERE shop_id = ? AND is_deleted = 0
       AND (
         status = 'PRINTING'
         OR (print_awaiting_verification = 1 AND status NOT IN ('DELIVERED', 'CANCELLED', 'REFUNDED'))
       )
     LIMIT 1`
  )
    .bind(shop.id)
    .first<any>();

  if (activeJob) {
    const reason = activeJob.print_awaiting_verification
      ? `Order ${activeJob.id} awaits operator verification before continuing.`
      : `Order ${activeJob.id} is currently printing.`;
    return json({ order: null, paused: true, reason });
  }

  const nextOrder = await env.DB.prepare(
    `SELECT * FROM orders
     WHERE shop_id = ? AND status = 'PRINT_QUEUE' AND is_deleted = 0
     ORDER BY priority DESC, created_at ASC
     LIMIT 1`
  )
    .bind(shop.id)
    .first<Order>();

  if (!nextOrder) {
    return json({ order: null, paused: false });
  }

  return json({
    order: buildAgentOrderPayload(nextOrder, shop),
    paused: false,
  });
};
