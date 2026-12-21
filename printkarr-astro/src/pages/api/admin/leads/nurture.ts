import type { APIRoute } from 'astro';
import { env as cfEnv } from 'cloudflare:workers';
import type { DbEnv } from '../../../../lib/db';
import { isAllowedAdminEmail } from '../../../../lib/auth/admin';
import { isLocalDevOrigin } from '../../../../lib/auth/session';
import { listGrowthLeads, sendLeadNurtureEmail, type NurtureTemplateKey } from '../../../../lib/leads';

export const prerender = false;

const HEADERS = { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' };
const VALID_TEMPLATES = new Set<NurtureTemplateKey>(['welcome', 'why_printkarr', 'ready_prints', 'custom_bulk']);

export const POST: APIRoute = async ({ request, locals, url }) => {
  const env = cfEnv as unknown as DbEnv & Record<string, any>;
  if (!locals.user || locals.user.role !== 'admin' || (!isLocalDevOrigin(url) && !isAllowedAdminEmail(locals.user.email, env))) {
    return new Response(JSON.stringify({ error: 'Forbidden' }), { status: 403, headers: HEADERS });
  }
  if (!env?.DB) {
    return new Response(JSON.stringify({ error: 'Database not bound' }), { status: 503, headers: HEADERS });
  }

  try {
    const body = (await request.json()) as { leadId?: string; template?: string; broadcastAll?: boolean };
    const template = (VALID_TEMPLATES.has(body.template as NurtureTemplateKey)
      ? body.template
      : 'why_printkarr') as NurtureTemplateKey;

    if (body.broadcastAll) {
      const leads = await listGrowthLeads(env.DB, 100);
      const optedIn = leads.filter((l) => l.marketing_opt_in === 1);
      let sentCount = 0;
      for (const lead of optedIn) {
        const res = await sendLeadNurtureEmail(env, lead.id, template);
        if (res.sent) sentCount += 1;
      }
      return new Response(JSON.stringify({ ok: true, sentCount, total: optedIn.length, template }), {
        status: 200,
        headers: HEADERS,
      });
    }

    const leadId = String(body.leadId || '').trim();
    if (!leadId) {
      return new Response(JSON.stringify({ error: 'Missing leadId' }), { status: 400, headers: HEADERS });
    }

    const res = await sendLeadNurtureEmail(env, leadId, template);
    return new Response(JSON.stringify(res), { status: res.ok ? 200 : 400, headers: HEADERS });
  } catch (err) {
    console.error('Nurture email error:', err);
    return new Response(JSON.stringify({ error: 'Failed to send nurture email' }), { status: 500, headers: HEADERS });
  }
};
