import type { APIRoute } from 'astro';
import { env as cfEnv } from 'cloudflare:workers';
import type { DbEnv } from '../../../lib/db';
import {
  activateShopPlan,
  createShop,
  listShopLeads,
  listShops,
  rotateShopAgentToken,
  type PaidShopPlanKey,
} from '../../../lib/shops';

export const prerender = false;

const JSON_HEADERS = { 'Content-Type': 'application/json' };
const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: JSON_HEADERS });

export const GET: APIRoute = async ({ locals }) => {
  if (!locals.user || locals.user.role !== 'admin') return json({ error: 'Forbidden' }, 403);
  const env = cfEnv as unknown as DbEnv;
  if (!env?.DB) return json({ error: 'Database unavailable' }, 503);

  const [shops, leads] = await Promise.all([listShops(env), listShopLeads(env)]);
  return json({ ok: true, shops, leads });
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

  if (body.action === 'set_plan' && typeof body.shopId === 'string') {
    const plan = String(body.plan || '').trim() as PaidShopPlanKey;
    const days = Math.max(1, Math.min(365, Math.floor(Number(body.days) || 30)));
    if (!['basic', 'premium', 'advanced'].includes(plan)) {
      return json({ error: 'Invalid plan (basic, premium, advanced).' }, 400);
    }
    const res = await activateShopPlan(env, body.shopId.trim(), plan, days);
    return json({ ok: true, shopId: body.shopId.trim(), plan, ...res });
  }

  if (body.action === 'extend_trial' && typeof body.shopId === 'string') {
    const days = Math.max(1, Math.min(90, Math.floor(Number(body.days) || 15)));
    const trialEndsAt = new Date(Date.now() + days * 86_400_000).toISOString();
    await env.DB.prepare(`UPDATE shops SET plan = 'trial', trial_ends_at = ?, active = 1, updated_at = ? WHERE id = ?`)
      .bind(trialEndsAt, new Date().toISOString(), body.shopId.trim())
      .run();
    return json({ ok: true, shopId: body.shopId.trim(), trialEndsAt });
  }

  if (body.action === 'update_lead' && typeof body.leadId === 'string') {
    const status = String(body.status || '').trim();
    if (!['new', 'contacted', 'onboarded', 'closed'].includes(status)) {
      return json({ error: 'Invalid lead status.' }, 400);
    }
    await env.DB.prepare('UPDATE shop_leads SET status = ? WHERE id = ?').bind(status, body.leadId.trim()).run();
    return json({ ok: true, leadId: body.leadId.trim(), status });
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
