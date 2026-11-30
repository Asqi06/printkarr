import type { APIRoute } from 'astro';
import { env as cfEnv } from 'cloudflare:workers';
import type { DbEnv } from '../../../lib/db';
import { createShop, listShops, rotateShopAgentToken } from '../../../lib/shops';

export const prerender = false;

const JSON_HEADERS = { 'Content-Type': 'application/json' };
const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: JSON_HEADERS });

export const GET: APIRoute = async ({ locals }) => {
  if (!locals.user || locals.user.role !== 'admin') return json({ error: 'Forbidden' }, 403);
  const env = cfEnv as unknown as DbEnv;
  if (!env?.DB) return json({ error: 'Database unavailable' }, 503);

  const shops = await listShops(env);
  return json({ ok: true, shops });
};

export const POST: APIRoute = async ({ request, locals, url }) => {
  if (!locals.user || locals.user.role !== 'admin') return json({ error: 'Forbidden' }, 403);
  const env = cfEnv as unknown as DbEnv;
  if (!env?.DB) return json({ error: 'Database unavailable' }, 503);

  let body: Record<string, any> = {};
  try {
    body = await request.json();
  } catch {
    return json({ error: 'Invalid JSON body' }, 400);
  }

  if (body.action === 'rotate_token' && typeof body.shopId === 'string') {
    const agentToken = await rotateShopAgentToken(env, body.shopId.trim());
    return json({ ok: true, shopId: body.shopId.trim(), agentToken });
  }

  const required = ['slug', 'name', 'owner_name', 'phone', 'address', 'login_pin'] as const;
  for (const field of required) {
    if (!body[field] || !String(body[field]).trim()) {
      return json({ error: `Missing required field: ${field}` }, 400);
    }
  }

  try {
    const { shop, agentToken } = await createShop(env, {
      slug: String(body.slug),
      name: String(body.name),
      owner_name: String(body.owner_name),
      phone: String(body.phone),
      address: String(body.address),
      area: body.area ? String(body.area) : 'Vapi',
      pin: body.pin ? String(body.pin) : '396191',
      upi_id: body.upi_id ? String(body.upi_id) : null,
      bw_price: body.bw_price !== undefined ? Number(body.bw_price) : 2,
      color_price: body.color_price !== undefined ? Number(body.color_price) : 5,
      duplex_discount: body.duplex_discount !== undefined ? Number(body.duplex_discount) : 0,
      allow_pay_at_counter: body.allow_pay_at_counter !== false,
      auto_print: body.auto_print !== false,
      login_pin: String(body.login_pin),
    });

    const origin = url.origin.replace(/\/$/, '');
    return json(
      {
        ok: true,
        shop,
        agentToken,
        qrUrl: `${origin}/s/${shop.slug}`,
        partnerUrl: `${origin}/partner`,
      },
      201
    );
  } catch (err: any) {
    const msg = String(err?.message || 'Could not create shop');
    const isConflict = /UNIQUE constraint failed/i.test(msg);
    return json({ error: isConflict ? 'A shop with this slug already exists.' : msg }, isConflict ? 409 : 400);
  }
};
