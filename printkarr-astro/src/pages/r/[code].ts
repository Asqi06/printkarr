import type { APIRoute } from 'astro';
import { normalizeReferralCode } from '../../lib/referrals';

export const prerender = false;

export const GET: APIRoute = async ({ params, cookies, redirect }) => {
  const code = normalizeReferralCode(params.code);
  if (code) {
    cookies.set('pk_ref', code, {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      maxAge: 30 * 24 * 60 * 60,
    });
    return redirect(`/refer-and-earn?ref=${encodeURIComponent(code)}`, 302);
  }
  return redirect('/refer-and-earn', 302);
};
