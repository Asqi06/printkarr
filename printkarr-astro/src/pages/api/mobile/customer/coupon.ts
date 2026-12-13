import type { APIRoute } from 'astro';
import { env as cfEnv } from 'cloudflare:workers';
import type { DbEnv } from '../../../../lib/db';
import { validateCouponForCart } from '../../../../lib/compliance';
import {
  mobileJsonResponse,
  mobileOptionsResponse,
} from '../../../../lib/mobile/customer-sync';

export const prerender = false;

export const OPTIONS: APIRoute = async () => mobileOptionsResponse();
const json = (data: unknown, status = 200) => mobileJsonResponse(data, status);

export const POST: APIRoute = async ({ request }) => {
  const env = cfEnv as unknown as DbEnv;
  if (!env?.DB) return json({ error: 'Database unavailable' }, 503);

  let body: Record<string, any> = {};
  try {
    body = await request.json();
  } catch {
    return json({ error: 'Invalid JSON request' }, 400);
  }

  const code = String(body.code || '').trim().toUpperCase().slice(0, 24);
  const subtotal = Math.max(0, Number(body.subtotal || 0));
  if (!code) {
    return json({ ok: true, valid: false, discount: 0, reason: 'Enter a coupon code.' }, 400);
  }

  const row = await env.DB.prepare('SELECT * FROM coupons WHERE code = ? LIMIT 1')
    .bind(code)
    .first<any>();

  const check = validateCouponForCart(
    row
      ? {
          code: String(row.code),
          type: row.type === 'fixed' ? 'fixed' : 'percent',
          value: Number(row.value || 0),
          min_order: Number(row.min_order || 0),
          expiry: String(row.expiry || ''),
          active: Boolean(row.active),
        }
      : null,
    subtotal
  );

  if (!check.valid) {
    return json({ ok: true, valid: false, code, discount: 0, reason: check.reason }, 200);
  }

  return json({
    ok: true,
    valid: true,
    code: String(row.code),
    type: row.type === 'fixed' ? 'fixed' : 'percent',
    value: Number(row.value || 0),
    minOrder: Number(row.min_order || 0),
    discount: check.discount,
  });
};
