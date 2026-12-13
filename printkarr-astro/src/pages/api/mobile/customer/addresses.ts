import type { APIRoute } from 'astro';
import { env as cfEnv } from 'cloudflare:workers';
import {
  createAddress,
  getAddressesByCustomer,
  resolveMobileCustomer,
  setDefaultAddress,
  type DbEnv,
} from '../../../../lib/db';
import { isValidIndianPin } from '../../../../lib/compliance';
import {
  mobileJsonResponse,
  mobileOptionsResponse,
  normalizeIndianPhone10,
} from '../../../../lib/mobile/customer-sync';

export const prerender = false;

export const OPTIONS: APIRoute = async () => mobileOptionsResponse();
const json = (data: unknown, status = 200) => mobileJsonResponse(data, status);

function mapAddressRow(a: any) {
  return {
    id: String(a.id),
    label: String(a.label || 'Saved'),
    locality: String(a.landmark || 'chala'),
    address: String(a.address || ''),
    area: String(a.area || ''),
    pin: String(a.pin || '396191'),
    isDefault: Boolean(a.is_default),
  };
}

export const GET: APIRoute = async ({ url }) => {
  const env = cfEnv as unknown as DbEnv;
  if (!env?.DB) return json({ error: 'Database unavailable' }, 503);

  const phone = normalizeIndianPhone10(url.searchParams.get('phone') || '');
  if (!phone) return json({ ok: true, addresses: [] });

  // Strictly read mobile-provisioned phone accounts to prevent exposing web session addresses.
  const user = await resolveMobileCustomer(env, phone, undefined, false, true);
  if (!user) return json({ ok: true, addresses: [] });

  const list = await getAddressesByCustomer(env, user.id);
  return json({
    ok: true,
    addresses: list
      .filter((a) => !a.campus_id && a.area !== 'Shop Counter Pickup')
      .slice(0, 12)
      .map(mapAddressRow),
  });
};

export const POST: APIRoute = async ({ request }) => {
  const env = cfEnv as unknown as DbEnv;
  if (!env?.DB) return json({ error: 'Database unavailable' }, 503);

  let body: Record<string, any> = {};
  try {
    body = await request.json();
  } catch {
    return json({ error: 'Invalid JSON request' }, 400);
  }

  const phone = normalizeIndianPhone10(String(body.phone || ''));
  if (!phone) {
    return json({ error: 'Valid 10-digit Indian mobile required to sync addresses.' }, 400);
  }

  const user = await resolveMobileCustomer(env, phone, String(body.name || ''), true, true);
  if (!user) return json({ error: 'Unable to resolve mobile profile.' }, 500);

  const action = String(body.action || 'upsert');

  if (action === 'delete') {
    const id = String(body.id || '').trim();
    if (!id) return json({ error: 'Missing address ID.' }, 400);
    await env.DB.prepare('DELETE FROM addresses WHERE id = ? AND customer_id = ?')
      .bind(id, user.id)
      .run();
    const list = await getAddressesByCustomer(env, user.id);
    return json({ ok: true, addresses: list.map(mapAddressRow) });
  }

  if (action === 'set_default') {
    const id = String(body.id || '').trim();
    if (!id) return json({ error: 'Missing address ID.' }, 400);
    await setDefaultAddress(env, user.id, id);
    const list = await getAddressesByCustomer(env, user.id);
    return json({ ok: true, addresses: list.map(mapAddressRow) });
  }

  const label = String(body.label || 'Saved Place').trim().slice(0, 40) || 'Saved Place';
  const address = String(body.address || '').trim().slice(0, 220);
  const locality = String(body.locality || 'chala').trim().slice(0, 40);
  const area = String(body.area || locality).trim().slice(0, 80);
  const pin = String(body.pin || '').trim();
  const isDefault = Boolean(body.isDefault);

  if (address.length < 5 || !isValidIndianPin(pin)) {
    return json({ error: 'Enter a valid street address and 6-digit Indian pincode.' }, 400);
  }

  const id = String(body.id || '').trim() || `ADR-M-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
  const existing = await env.DB.prepare('SELECT id FROM addresses WHERE id = ? AND customer_id = ?')
    .bind(id, user.id)
    .first();

  if (isDefault) {
    await env.DB.prepare('UPDATE addresses SET is_default = 0 WHERE customer_id = ?')
      .bind(user.id)
      .run();
  }

  if (existing) {
    await env.DB.prepare(
      `UPDATE addresses
       SET label = ?, address = ?, area = ?, landmark = ?, pin = ?, is_default = ?, updated_at = ?
       WHERE id = ? AND customer_id = ?`
    )
      .bind(label, address, area, locality, pin, isDefault ? 1 : 0, new Date().toISOString(), id, user.id)
      .run();
  } else {
    await createAddress(env, {
      id,
      customer_id: user.id,
      label,
      name: String(body.name || user.name || 'PrintKarr Customer').slice(0, 80),
      phone,
      address,
      area,
      landmark: locality,
      pin,
      is_default: isDefault,
    });
  }

  const list = await getAddressesByCustomer(env, user.id);
  return json({
    ok: true,
    addresses: list
      .filter((a) => !a.campus_id && a.area !== 'Shop Counter Pickup')
      .slice(0, 12)
      .map(mapAddressRow),
  });
};
