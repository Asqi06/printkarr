import type { APIRoute } from 'astro';
import { env as cfEnv } from 'cloudflare:workers';
import type { DbEnv } from '../../../../lib/db';
import {
  fetchCustomerOrdersList,
  mobileJsonResponse,
  mobileOptionsResponse,
} from '../../../../lib/mobile/customer-sync';

export const prerender = false;

export const OPTIONS: APIRoute = async () => mobileOptionsResponse();
const json = (data: unknown, status = 200) => mobileJsonResponse(data, status);

export const GET: APIRoute = async ({ url }) => {
  const env = cfEnv as unknown as DbEnv;
  if (!env?.DB) return json({ error: 'Database unavailable' }, 503);

  const rawQuery = (
    url.searchParams.get('q') ||
    url.searchParams.get('order') ||
    url.searchParams.get('phone') ||
    ''
  ).trim();
  if (!rawQuery) {
    return json({ ok: true, serverTime: new Date().toISOString(), orders: [], ordersHash: '' });
  }

  const { orders, ordersHash } = await fetchCustomerOrdersList(env, rawQuery);
  return json({
    ok: true,
    serverTime: new Date().toISOString(),
    ordersHash,
    orders,
  });
};
