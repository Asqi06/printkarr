import type { APIRoute } from 'astro';
import { env as cfEnv } from 'cloudflare:workers';
import { ensureAnalyticsSchema, getFunnelReport } from '../../../lib/analytics';
import { isAllowedAdminEmail } from '../../../lib/auth/admin';
import { isLocalDevOrigin } from '../../../lib/auth/session';
import type { DbEnv } from '../../../lib/db';

export const prerender = false;

const JSON_HEADERS = { 'Content-Type': 'application/json' };

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: JSON_HEADERS });
}

export const GET: APIRoute = async ({ locals, url }) => {
  const env = cfEnv as unknown as DbEnv & Record<string, any>;
  if (!locals.user || locals.user.role !== 'admin' || (!isLocalDevOrigin(url) && !isAllowedAdminEmail(locals.user.email, env))) {
    return json({ error: 'Forbidden' }, 403);
  }
  if (!env?.DB) {
    return json({ error: 'Database not bound' }, 503);
  }

  const days = Number(url.searchParams.get('days') || '30');
  const report = await getFunnelReport(env.DB, days);
  return json({ ok: true, report });
};

export const DELETE: APIRoute = async ({ locals, url }) => {
  const env = cfEnv as unknown as DbEnv & Record<string, any>;
  if (!locals.user || locals.user.role !== 'admin' || (!isLocalDevOrigin(url) && !isAllowedAdminEmail(locals.user.email, env))) {
    return json({ error: 'Forbidden' }, 403);
  }
  if (!env?.DB) {
    return json({ error: 'Database not bound' }, 503);
  }

  await ensureAnalyticsSchema(env.DB);
  await env.DB.batch([
    env.DB.prepare('DELETE FROM funnel_sessions'),
    env.DB.prepare('DELETE FROM analytics_events'),
  ]);

  return json({ ok: true, cleared: true });
};
