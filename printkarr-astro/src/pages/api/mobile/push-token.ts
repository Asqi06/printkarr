import type { APIRoute } from 'astro';
import { env as cfEnv } from 'cloudflare:workers';
import type { DbEnv } from '../../../lib/db';
import { getMobileAuth, removeDevicePushToken, upsertDevicePushToken } from '../../../lib/mobile';

export const prerender = false;

const JSON_HEADERS = { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' };
const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: JSON_HEADERS });

export const POST: APIRoute = async ({ request }) => {
  const env = cfEnv as unknown as DbEnv & { SESSION_SECRET?: string };
  if (!env?.DB) return json({ error: 'Database unavailable' }, 503);

  const auth = await getMobileAuth(request, env);
  if (!auth) return json({ error: 'Unauthorized' }, 401);

  let body: Record<string, any> = {};
  try {
    body = await request.json();
  } catch {
    return json({ error: 'Invalid JSON request' }, 400);
  }

  const fcmToken = String(body.fcmToken || body.token || '').trim();
  if (!fcmToken || fcmToken.length < 16) {
    return json({ error: 'Invalid FCM device token.' }, 400);
  }

  try {
    await upsertDevicePushToken(env, {
      userId: auth.userId || null,
      shopId: auth.shopId || null,
      role: auth.role,
      fcmToken,
      deviceName: typeof body.deviceName === 'string' ? body.deviceName : null,
      platform: typeof body.platform === 'string' ? body.platform : 'android',
    });
    return json({ ok: true });
  } catch (err: any) {
    return json({ error: err?.message || 'Could not register push token.' }, 400);
  }
};

export const DELETE: APIRoute = async ({ request }) => {
  const env = cfEnv as unknown as DbEnv & { SESSION_SECRET?: string };
  if (!env?.DB) return json({ error: 'Database unavailable' }, 503);

  const auth = await getMobileAuth(request, env);
  if (!auth) return json({ error: 'Unauthorized' }, 401);

  let body: Record<string, any> = {};
  try {
    body = await request.json();
  } catch {}

  const fcmToken = String(body.fcmToken || body.token || '').trim();
  if (fcmToken) {
    await removeDevicePushToken(env, fcmToken);
  }
  return json({ ok: true });
};
