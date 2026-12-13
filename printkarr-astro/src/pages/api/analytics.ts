import type { APIRoute } from 'astro';
import { env as cfEnv } from 'cloudflare:workers';
import { getUserFromRequest } from '../../lib/auth/session';
import { ingestTelemetryBatch, type IncomingTelemetryBatch } from '../../lib/analytics';
import type { DbEnv } from '../../lib/db';

export const prerender = false;

const BOT_UA_PATTERN = /bot|crawl|spider|slurp|mediapartners|lighthouse|pagespeed|pingdom|uptime|headless|curl|wget|python-requests/i;

export const POST: APIRoute = async ({ request }) => {
  const ua = request.headers.get('user-agent') || '';
  if (!ua || BOT_UA_PATTERN.test(ua)) {
    return new Response(null, { status: 204 });
  }

  const runtime = cfEnv as unknown as DbEnv & Record<string, any>;
  if (!runtime?.DB) {
    return new Response(JSON.stringify({ ok: false, skipped: 'db_unbound' }), {
      status: 202,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  let body: IncomingTelemetryBatch;
  try {
    const raw = await request.text();
    if (!raw || raw.length > 32_768) {
      return new Response(JSON.stringify({ error: 'Payload too large or empty' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }
    body = JSON.parse(raw) as IncomingTelemetryBatch;
  } catch {
    return new Response(JSON.stringify({ error: 'Invalid telemetry payload' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  if (!body || typeof body.sessionId !== 'string' || !Array.isArray(body.events)) {
    return new Response(JSON.stringify({ error: 'Missing sessionId or events' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  try {
    const user = await getUserFromRequest(request, runtime).catch(() => null);
    if (user?.role === 'admin') {
      // Do not pollute customer funnel metrics with admin browsing
      return new Response(null, { status: 204 });
    }
    const result = await ingestTelemetryBatch(runtime.DB, body, user?.id || null);
    return new Response(JSON.stringify({ ok: true, accepted: result.accepted }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (err) {
    console.error('Analytics ingest error:', err);
    return new Response(JSON.stringify({ ok: false }), {
      status: 202,
      headers: { 'Content-Type': 'application/json' },
    });
  }
};
