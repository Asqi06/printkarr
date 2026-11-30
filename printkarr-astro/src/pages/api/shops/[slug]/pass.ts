import type { APIRoute } from 'astro';
import { env as cfEnv } from 'cloudflare:workers';
import type { DbEnv } from '../../../../lib/db';
import { validateIndianPhone } from '../../../../lib/compliance';
import { getShopBySlug, getShopPassByPhone } from '../../../../lib/shops';

export const prerender = false;

const JSON_HEADERS = { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' };

export const GET: APIRoute = async ({ params, url }) => {
  const env = cfEnv as unknown as DbEnv;
  if (!env?.DB) {
    return new Response(JSON.stringify({ error: 'Database unavailable' }), { status: 503, headers: JSON_HEADERS });
  }

  const shop = await getShopBySlug(env, String(params.slug || ''));
  if (!shop || !shop.active) {
    return new Response(JSON.stringify({ hasPass: false }), { status: 200, headers: JSON_HEADERS });
  }

  const phoneCheck = validateIndianPhone(url.searchParams.get('phone') || '');
  if (!phoneCheck.valid || !phoneCheck.normalized) {
    return new Response(JSON.stringify({ hasPass: false }), { status: 200, headers: JSON_HEADERS });
  }

  const pass = await getShopPassByPhone(env, shop.id, phoneCheck.normalized);
  if (!pass || (pass.bw_credits <= 0 && pass.color_credits <= 0)) {
    return new Response(JSON.stringify({ hasPass: false }), { status: 200, headers: JSON_HEADERS });
  }

  return new Response(
    JSON.stringify({
      hasPass: true,
      bwCredits: pass.bw_credits,
      colorCredits: pass.color_credits,
    }),
    { status: 200, headers: JSON_HEADERS }
  );
};
