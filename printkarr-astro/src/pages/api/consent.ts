import type { APIRoute } from 'astro';
import { env as cfEnv } from 'cloudflare:workers';
import { getUserFromRequest } from '../../lib/auth/session';
import { recordConsentAudit, softDeleteUser, updateUser, type DbEnv } from '../../lib/db';
import { POLICY_VERSION } from '../../lib/compliance';

export const prerender = false;

const ALLOWED_CONSENT_TYPES = new Set([
  'checkout_terms',
  'signup_dpdp',
  'marketing_opt_in',
  'marketing_opt_out',
  'cookie_preferences',
  'cod_confirmation',
  'account_erasure_request',
]);

export const POST: APIRoute = async ({ request }) => {
  const env = cfEnv as unknown as DbEnv;

  try {
    const body = await request.json() as {
      consentType?: string;
      accepted?: boolean;
      metadata?: Record<string, unknown>;
    };

    const consentType = body?.consentType;
    if (!consentType || !ALLOWED_CONSENT_TYPES.has(consentType)) {
      return new Response(JSON.stringify({ error: 'Invalid consent type' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const user = await getUserFromRequest(request, env);
    const ip = request.headers.get('CF-Connecting-IP') || request.headers.get('X-Forwarded-For') || null;
    const ua = request.headers.get('User-Agent') || null;

    let auditId: string | null = null;
    if (env?.DB) {
      auditId = await recordConsentAudit(env, {
        user_id: user?.id || null,
        consent_type: consentType as any,
        policy_version: POLICY_VERSION,
        accepted: Boolean(body.accepted),
        ip_address: ip,
        user_agent: ua,
        metadata: body.metadata,
      });

      if (user?.id) {
        if (consentType === 'marketing_opt_out') {
          await updateUser(env, user.id, { marketing_opt_in: false } as any);
        } else if (consentType === 'marketing_opt_in' && body.accepted) {
          await updateUser(env, user.id, { marketing_opt_in: true } as any);
        } else if (consentType === 'account_erasure_request') {
          await softDeleteUser(env, user.id);
        }
      }
    }

    return new Response(
      JSON.stringify({
        ok: true,
        auditId,
        policyVersion: POLICY_VERSION,
        recordedAt: new Date().toISOString(),
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );
  } catch {
    return new Response(JSON.stringify({ error: 'Could not record consent preference' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }
};
