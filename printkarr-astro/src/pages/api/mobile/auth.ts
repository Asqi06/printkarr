import type { APIRoute } from 'astro';
import { env as cfEnv } from 'cloudflare:workers';
import { getUserByEmail, type DbEnv } from '../../../lib/db';
import { verifyPassword } from '../../../lib/auth/password';
import { createMobileToken, getMobileAuth, type MobileRole } from '../../../lib/mobile';
import { getShopById, getShopEntitlements, verifyShopLogin } from '../../../lib/shops';

export const prerender = false;

const JSON_HEADERS = { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' };
const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: JSON_HEADERS });

export const GET: APIRoute = async ({ request }) => {
  const env = cfEnv as unknown as DbEnv & { SESSION_SECRET?: string };
  if (!env?.DB) return json({ error: 'Database unavailable' }, 503);

  const auth = await getMobileAuth(request, env);
  if (!auth) return json({ error: 'Unauthorized' }, 401);

  if (auth.role === 'shop_owner' && auth.shopId) {
    const shop = await getShopById(env, auth.shopId);
    if (!shop || !shop.active) return json({ error: 'Shop inactive or not found' }, 401);
    return json({
      ok: true,
      role: auth.role,
      profile: auth,
      shop,
      entitlements: getShopEntitlements(shop),
    });
  }

  return json({ ok: true, role: auth.role, profile: auth });
};

export const POST: APIRoute = async ({ request }) => {
  const env = cfEnv as unknown as DbEnv & { SESSION_SECRET?: string };
  if (!env?.DB) return json({ error: 'Database unavailable' }, 503);

  let body: Record<string, any> = {};
  try {
    body = await request.json();
  } catch {
    return json({ error: 'Invalid JSON request' }, 400);
  }

  const mode = String(body.mode || '').trim().toLowerCase();

  if (mode === 'shop' || mode === 'shop_owner') {
    const slug = String(body.slug || '').trim().toLowerCase();
    const pin = String(body.pin || body.password || '').trim();
    if (!slug || !pin) {
      return json({ error: 'Enter your shop link ID and PIN.' }, 400);
    }

    const shop = await verifyShopLogin(env, slug, pin);
    if (!shop) {
      return json({ error: 'Invalid shop link ID or PIN.' }, 401);
    }

    const profile = {
      role: 'shop_owner' as MobileRole,
      shopId: shop.id,
      slug: shop.slug,
      name: shop.name,
      phone: shop.phone,
    };
    const token = await createMobileToken(profile, env);
    return json({
      ok: true,
      token,
      role: profile.role,
      profile,
      shop,
      entitlements: getShopEntitlements(shop),
    });
  }

  if (mode === 'admin' || mode === 'rider') {
    const email = String(body.email || '').trim().toLowerCase();
    const password = String(body.password || '');
    if (!email || !password) {
      return json({ error: 'Enter your email and password.' }, 400);
    }

    const user = await getUserByEmail(env, email);
    if (!user || !user.password_hash) {
      return json({ error: 'Invalid email or password.' }, 401);
    }

    const valid = await verifyPassword(password, user.password_hash);
    if (!valid) {
      return json({ error: 'Invalid email or password.' }, 401);
    }

    if (mode === 'admin' && user.role !== 'admin') {
      return json({ error: 'This account does not have Admin access.' }, 403);
    }
    if (mode === 'rider' && user.role !== 'rider' && user.role !== 'admin') {
      return json({ error: 'This account does not have Rider access.' }, 403);
    }

    const role: MobileRole = mode === 'admin' ? 'admin' : 'rider';
    const profile = {
      role,
      userId: user.id,
      name: user.name,
      email: user.email,
      phone: user.phone || undefined,
    };
    const token = await createMobileToken(profile, env);
    return json({ ok: true, token, role, profile });
  }

  return json({ error: 'Choose Shop, Admin, or Rider sign-in mode.' }, 400);
};
