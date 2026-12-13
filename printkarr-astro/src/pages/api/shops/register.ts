import type { APIRoute } from 'astro';
import { env as cfEnv } from 'cloudflare:workers';
import type { DbEnv } from '../../../lib/db';
import { validateIndianPhone } from '../../../lib/compliance';
import {
  TRIAL_DAYS,
  createPartnerSessionToken,
  createShop,
  createShopLead,
  isValidShopSlug,
  normalizeShopSlug,
  setPartnerCookie,
} from '../../../lib/shops';
import { notifyShopLeadCreated } from '../../../lib/mobile';

export const prerender = false;

const JSON_HEADERS = { 'Content-Type': 'application/json' };
const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: JSON_HEADERS });

export const POST: APIRoute = async ({ request, url }) => {
  const env = cfEnv as unknown as DbEnv & { SESSION_SECRET?: string };
  if (!env?.DB) return json({ error: 'Database unavailable' }, 503);

  let body: Record<string, any> = {};
  try {
    body = await request.json();
  } catch {
    return json({ error: 'Invalid JSON request' }, 400);
  }

  const shopName = String(body.name || body.shop_name || '').trim().slice(0, 100);
  const ownerName = String(body.owner_name || '').trim().slice(0, 80);
  const phoneCheck = validateIndianPhone(String(body.phone || ''));
  const address = String(body.address || '').trim().slice(0, 220);
  const area = String(body.area || body.city || 'Vapi').trim().slice(0, 80);
  const pin = String(body.pin || '396191').trim().replace(/\D/g, '').slice(0, 6) || '396191';
  const upiId = String(body.upi_id || '').trim().slice(0, 80) || null;
  if (upiId && !/^[a-zA-Z0-9._-]{2,64}@[a-zA-Z0-9.-]{2,32}$/.test(upiId)) {
    return json({ error: 'Enter a valid UPI ID (for example: yourshop@okaxis).' }, 400);
  }
  const loginPin = String(body.login_pin || '').trim();
  const rawSlug = String(body.slug || shopName);
  const slug = normalizeShopSlug(rawSlug);

  if (!shopName || shopName.length < 2) {
    return json({ error: 'Enter your print shop name.' }, 400);
  }
  if (!ownerName || ownerName.length < 2) {
    return json({ error: 'Enter owner name.' }, 400);
  }
  if (!phoneCheck.valid || !phoneCheck.normalized) {
    return json({ error: 'Enter a valid 10-digit Indian mobile number.' }, 400);
  }
  if (!address || address.length < 4) {
    return json({ error: 'Enter your shop address / landmark.' }, 400);
  }
  if (!isValidShopSlug(slug)) {
    return json({ error: 'Shop link ID must be 3-40 letters, numbers, or hyphens (e.g. sharma-xerox).' }, 400);
  }
  if (loginPin.length < 4 || loginPin.length > 32) {
    return json({ error: 'Choose a Partner PIN/password of at least 4 characters.' }, 400);
  }

  try {
    const { shop, agentToken } = await createShop(env, {
      slug,
      name: shopName,
      owner_name: ownerName,
      phone: phoneCheck.normalized,
      address,
      area,
      pin,
      upi_id: upiId,
      bw_price: body.bw_price !== undefined ? Number(body.bw_price) : 2,
      color_price: body.color_price !== undefined ? Number(body.color_price) : 5,
      allow_pay_at_counter: true,
      auto_print: true,
      login_pin: loginPin,
    });

    // Record in shop_leads too so ops can reach out and help install the PC print agent!
    const selfLead = await createShopLead(env, {
      owner_name: ownerName,
      shop_name: shopName,
      phone: phoneCheck.normalized,
      city: area,
      source: 'self_onboard',
      status: 'onboarded',
      shop_id: shop.id,
      notes: `Self-onboarded /s/${shop.slug} (${TRIAL_DAYS}-day free trial)`,
    }).catch(() => null);

    await notifyShopLeadCreated(env as any, {
      leadId: selfLead?.id || shop.id,
      shopName,
      ownerName,
      phone: phoneCheck.normalized,
      city: area,
    });

    const sessionToken = await createPartnerSessionToken(
      { shopId: shop.id, slug: shop.slug, name: shop.name },
      env
    );

    const origin = url.origin.replace(/\/$/, '');
    const headers = new Headers(JSON_HEADERS);
    setPartnerCookie(sessionToken, headers, url.protocol === 'https:');

    return new Response(
      JSON.stringify({
        ok: true,
        shop,
        agentToken,
        trialDays: TRIAL_DAYS,
        qrUrl: `${origin}/s/${shop.slug}`,
        partnerUrl: `${origin}/partner`,
      }),
      { status: 201, headers }
    );
  } catch (err: any) {
    const msg = String(err?.message || 'Could not register shop.');
    const isConflict = /UNIQUE constraint failed/i.test(msg);
    return json(
      { error: isConflict ? `Shop link "/s/${slug}" is already taken. Try adding your area (e.g. ${slug}-vapi).` : msg },
      isConflict ? 409 : 400
    );
  }
};
