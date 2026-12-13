import type { APIRoute } from 'astro';
import { env as cfEnv } from 'cloudflare:workers';
import type { DbEnv } from '../../../lib/db';
import { isSpamOrHtmlProbe, validateIndianPhone } from '../../../lib/compliance';
import { createShopLead } from '../../../lib/shops';
import { notifyShopLeadCreated } from '../../../lib/mobile';

export const prerender = false;

const JSON_HEADERS = { 'Content-Type': 'application/json' };
const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: JSON_HEADERS });

export const POST: APIRoute = async ({ request }) => {
  const env = cfEnv as unknown as DbEnv;
  if (!env?.DB) return json({ error: 'Database unavailable' }, 503);

  let body: Record<string, any> = {};
  try {
    body = await request.json();
  } catch {
    return json({ error: 'Invalid JSON request' }, 400);
  }

  const ownerName = String(body.owner_name || body.name || '').trim().slice(0, 80);
  const shopName = String(body.shop_name || '').trim().slice(0, 100);
  const city = String(body.city || 'Vapi').trim().slice(0, 80);
  const dailyVolume = String(body.daily_volume || '').trim().slice(0, 60);
  const source = String(body.source || 'homepage').trim().slice(0, 32);
  const notes = String(body.notes || '').trim().slice(0, 260);
  const phoneCheck = validateIndianPhone(String(body.phone || ''));

  if (!ownerName || ownerName.length < 2) {
    return json({ error: 'Please enter your name.' }, 400);
  }
  if (!shopName || shopName.length < 2) {
    return json({ error: 'Please enter your print / xerox shop name.' }, 400);
  }
  if (!phoneCheck.valid || !phoneCheck.normalized) {
    return json({ error: 'Please enter a valid 10-digit Indian mobile number.' }, 400);
  }
  if (isSpamOrHtmlProbe({ name: ownerName, topic: shopName, message: notes })) {
    return json({ error: 'Invalid characters or links in form fields.' }, 400);
  }

  try {
    const lead = await createShopLead(env, {
      owner_name: ownerName,
      shop_name: shopName,
      phone: phoneCheck.normalized,
      city,
      daily_volume: dailyVolume || undefined,
      source,
      status: 'new',
      notes: notes || undefined,
    });

    await notifyShopLeadCreated(env as any, {
      leadId: lead.id,
      shopName,
      ownerName,
      phone: phoneCheck.normalized,
      city,
    });

    return json({
      ok: true,
      leadId: lead.id,
      message: 'Thanks! Our PrintKarr team will call you shortly to set up your 15-day free trial.',
    }, 201);
  } catch (err) {
    console.error('Shop lead error:', err);
    return json({ error: 'Could not save your request. Please try again.' }, 500);
  }
};
