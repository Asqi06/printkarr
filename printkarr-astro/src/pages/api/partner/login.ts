import type { APIRoute } from 'astro';
import { env as cfEnv } from 'cloudflare:workers';
import type { DbEnv } from '../../../lib/db';
import {
  clearPartnerCookie,
  createPartnerSessionToken,
  setPartnerCookie,
  verifyShopLogin,
} from '../../../lib/shops';

export const prerender = false;

const JSON_HEADERS = { 'Content-Type': 'application/json' };

export const POST: APIRoute = async ({ request, url }) => {
  const env = cfEnv as unknown as DbEnv & { SESSION_SECRET?: string };
  if (!env?.DB) {
    return new Response(JSON.stringify({ error: 'Database unavailable' }), { status: 503, headers: JSON_HEADERS });
  }

  let body: { slug?: string; pin?: string } = {};
  try {
    body = await request.json();
  } catch {
    return new Response(JSON.stringify({ error: 'Invalid JSON request' }), { status: 400, headers: JSON_HEADERS });
  }

  const slug = String(body.slug || '').trim();
  const pin = String(body.pin || '').trim();
  if (!slug || !pin) {
    return new Response(JSON.stringify({ error: 'Enter your Shop ID (slug) and Partner PIN.' }), {
      status: 400,
      headers: JSON_HEADERS,
    });
  }

  const shop = await verifyShopLogin(env, slug, pin);
  if (!shop) {
    return new Response(JSON.stringify({ error: 'Invalid Shop ID or PIN.' }), {
      status: 401,
      headers: JSON_HEADERS,
    });
  }

  const token = await createPartnerSessionToken({ shopId: shop.id, slug: shop.slug, name: shop.name }, env);
  const headers = new Headers(JSON_HEADERS);
  setPartnerCookie(token, headers, url.protocol === 'https:');

  return new Response(JSON.stringify({ ok: true, shop }), { status: 200, headers });
};

export const DELETE: APIRoute = async ({ url }) => {
  const headers = new Headers(JSON_HEADERS);
  clearPartnerCookie(headers, url.protocol === 'https:');
  return new Response(JSON.stringify({ ok: true }), { status: 200, headers });
};
