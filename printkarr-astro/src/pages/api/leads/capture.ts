import type { APIRoute } from 'astro';
import { env as cfEnv } from 'cloudflare:workers';
import type { DbEnv } from '../../../lib/db';
import { captureGrowthLead } from '../../../lib/leads';
import { ingestTelemetryBatch } from '../../../lib/analytics';

export const prerender = false;

const HEADERS = { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' };

export const POST: APIRoute = async ({ request }) => {
  const env = cfEnv as unknown as DbEnv & Record<string, string | undefined>;
  try {
    const body = (await request.json()) as Record<string, any>;

    // Silent honeypot protection
    if (body.website) {
      return new Response(JSON.stringify({ ok: true, couponCode: 'FIRST10', emailSent: false }), {
        status: 200,
        headers: HEADERS,
      });
    }

    const res = await captureGrowthLead(env, {
      name: String(body.name || ''),
      whatsapp: String(body.whatsapp || body.phone || ''),
      email: String(body.email || ''),
      interest: String(body.interest || 'general'),
      source: String(body.source || 'homepage_rate_pass'),
      optIn: body.optIn !== false,
    });

    if (!res.ok) {
      return new Response(JSON.stringify({ ok: false, error: res.error }), {
        status: 400,
        headers: HEADERS,
      });
    }

    // Track conversion inside Analytics funnel if sessionId passed
    const sessionId = typeof body.sessionId === 'string' ? body.sessionId.trim() : '';
    if (sessionId && env?.DB) {
      await ingestTelemetryBatch(env.DB, {
        sessionId,
        events: [
          {
            type: 'lead_submit',
            page: String(body.page || '/'),
            label: `Lead Pass · ${String(body.interest || 'general')}`,
            section: 'lead_capture',
          },
        ],
      }).catch(() => null);
    }

    return new Response(JSON.stringify(res), { status: 200, headers: HEADERS });
  } catch (err) {
    console.error('Lead capture error:', err);
    return new Response(JSON.stringify({ ok: false, error: 'Could not save your request. Try again.' }), {
      status: 500,
      headers: HEADERS,
    });
  }
};
