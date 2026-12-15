import type { APIRoute } from 'astro';
import { env as cfEnv } from 'cloudflare:workers';
import { ADMIN_LOGIN_PATH, createSession, setSessionCookie, clearSessionCookie, getUserFromRequest, isLocalDevOrigin } from '../../../lib/auth/session';
import { getAllowedAdminEmail, isAllowedAdminEmail } from '../../../lib/auth/admin';
import { attachReferralFromCode } from '../../../lib/referrals';
import { getUserByEmail, createUser, updateUser, recordConsentAudit, type DbEnv } from '../../../lib/db';
import { hashPassword, verifyPassword, validatePassword } from '../../../lib/auth/password';
import { POLICY_VERSION } from '../../../lib/compliance';

// API routes cannot be statically prerendered
export const prerender = false;

// Read runtime Cloudflare Worker secrets first, falling back to build-time env
function getAuthConfig() {
  const runtime = cfEnv as unknown as Record<string, string | undefined>;
  return {
    googleClientId: runtime?.GOOGLE_CLIENT_ID || import.meta.env.GOOGLE_CLIENT_ID,
    googleClientSecret: runtime?.GOOGLE_CLIENT_SECRET || import.meta.env.GOOGLE_CLIENT_SECRET,
    adminEmail: getAllowedAdminEmail(runtime),
  };
}

export const GET: APIRoute = async ({ request, url, cookies, redirect }) => {
  const pathname = url.pathname;
  const { googleClientId: GOOGLE_CLIENT_ID, googleClientSecret: GOOGLE_CLIENT_SECRET, adminEmail: ADMIN_EMAIL } = getAuthConfig();

  if (pathname === '/api/auth/google' || pathname === '/auth/google') {
    const isOpsFlow = url.searchParams.get('ops') === '1';
    // Initiate Google OAuth
    if (!GOOGLE_CLIENT_ID || !GOOGLE_CLIENT_SECRET) {
      return redirect(isOpsFlow ? `${ADMIN_LOGIN_PATH}?error=google_not_configured` : '/login?error=google_not_configured');
    }

    const state = crypto.randomUUID();
    const redirectUri = `${url.origin}${pathname === '/auth/google' ? '/auth/google/callback' : '/api/auth/google/callback'}`;

    // Store state and optional ops-gate flag in cookies for CSRF protection
    cookies.set('g_state', state, {
      httpOnly: true,
      sameSite: 'lax',
      secure: !import.meta.env.DEV,
      maxAge: 600, // 10 minutes
      path: '/',
    });
    if (isOpsFlow) {
      cookies.set('pk_ops_oauth', '1', {
        httpOnly: true,
        sameSite: 'lax',
        secure: !import.meta.env.DEV,
        maxAge: 600,
        path: '/',
      });
    } else {
      cookies.delete('pk_ops_oauth', { path: '/' });
    }

    const params = new URLSearchParams({
      client_id: GOOGLE_CLIENT_ID,
      redirect_uri: redirectUri,
      response_type: 'code',
      scope: 'openid email profile',
      state,
      prompt: 'select_account',
      ...(isOpsFlow ? { login_hint: ADMIN_EMAIL } : {}),
    });

    return redirect(`https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`);
  }

  if (pathname === '/api/auth/google/callback' || pathname === '/auth/google/callback') {
    const isOpsFlow = cookies.get('pk_ops_oauth')?.value === '1';
    cookies.delete('pk_ops_oauth', { path: '/' });
    const failDest = isOpsFlow ? ADMIN_LOGIN_PATH : '/login';

    // Handle Google OAuth callback
    if (!GOOGLE_CLIENT_ID || !GOOGLE_CLIENT_SECRET) {
      return redirect(`${failDest}?error=google_not_configured`);
    }

    const code = url.searchParams.get('code');
    const state = url.searchParams.get('state');
    const storedState = cookies.get('g_state')?.value;

    cookies.delete('g_state', { path: '/' });

    if (!code || !state || !storedState || state !== storedState) {
      return redirect(`${failDest}?error=invalid_state`);
    }

    try {
      const redirectUri = `${url.origin}${pathname}`;

      // Exchange code for tokens
      const tokenResponse = await fetch('https://oauth2.googleapis.com/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          code,
          client_id: GOOGLE_CLIENT_ID,
          client_secret: GOOGLE_CLIENT_SECRET,
          redirect_uri: redirectUri,
          grant_type: 'authorization_code',
        }),
      });

      const tokenData = await tokenResponse.json() as any;
      if (!tokenData?.access_token) {
        console.error('Google token exchange failed:', tokenData);
        return redirect(`${failDest}?error=token_exchange_failed`);
      }

      // Get user info
      const userInfoResponse = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
        headers: { Authorization: `Bearer ${tokenData.access_token}` },
      });

      const userInfo = await userInfoResponse.json() as any;
      const email = userInfo.email?.toLowerCase()?.trim();

      if (!email || !userInfo.email_verified) {
        return redirect(`${failDest}?error=email_not_verified`);
      }

      const env = cfEnv as unknown as DbEnv;

      // Strictly lock Admin access to the single configured Google email (printkarrvapi@gmail.com)
      const isAllowedAdmin = isAllowedAdminEmail(email, { ADMIN_EMAIL });
      if (isOpsFlow && !isAllowedAdmin) {
        return redirect(`${ADMIN_LOGIN_PATH}?error=google_admin_only`);
      }

      let user = await getUserByEmail(env, email);

      if (!user) {
        // Create new user
        const userId = `USR-${crypto.randomUUID().slice(0, 12)}`;
        const referralCode = `REF${crypto.randomUUID().slice(0, 8).toUpperCase()}`;

        user = await createUser(env, {
          id: userId,
          email,
          name: userInfo.name || email.split('@')[0],
          password_hash: null,
          phone: '',
          role: isAllowedAdmin ? 'admin' : 'customer',
          student: false,
          google_id: userInfo.sub,
          referral_code: referralCode,
        });

        if (user.role === 'customer') {
          await env.DB.prepare('INSERT OR IGNORE INTO wallets (customer_id, balance, updated_at) VALUES (?, 0, ?)')
            .bind(user.id, new Date().toISOString()).run();
          const refCookie = cookies.get('pk_ref')?.value;
          if (refCookie) {
            await attachReferralFromCode(env, user.id, refCookie).catch(() => null);
          }
        }
      } else if (isAllowedAdmin) {
        // Guarantee printkarrvapi@gmail.com is promoted to admin & linked with Google SSO
        if (user.role !== 'admin') {
          await env.DB.prepare('UPDATE users SET role = ?, google_id = COALESCE(google_id, ?), updated_at = ? WHERE id = ?')
            .bind('admin', userInfo.sub, new Date().toISOString(), user.id)
            .run();
          user = { ...user, role: 'admin', google_id: user.google_id || userInfo.sub };
        } else if (!user.google_id) {
          await updateUser(env, user.id, { google_id: userInfo.sub });
        }
      } else if (user.role !== 'customer') {
        // Any legacy non-allowed admin or rider cannot escalate into /admin via Google OAuth
        return redirect('/login?error=invalid_credentials');
      } else {
        if (!user.google_id) {
          await updateUser(env, user.id, { google_id: userInfo.sub });
        }
        await env.DB.prepare('INSERT OR IGNORE INTO wallets (customer_id, balance, updated_at) VALUES (?, 0, ?)')
          .bind(user.id, new Date().toISOString()).run();
      }

      // Create session
      const sessionToken = await createSession({
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        phone: user.phone,
        student: user.student,
      }, env);

      // Set cookie and redirect
      const response = redirect(user.role === 'customer' ? '/customer' : '/admin');
      setSessionCookie(sessionToken, response.headers, true);
      return response;
    } catch (error) {
      console.error('Google OAuth error:', error);
      return redirect('/login?error=oauth_failed');
    }
  }

  if (pathname === '/api/auth/logout') {
    const sessionId = cookies.get('pk_session')?.value;
    const env = cfEnv as unknown as DbEnv;

    if (sessionId) {
      await import('../../../lib/auth/session').then(m => m.destroySession(sessionId, env));
    }

    const response = redirect('/');
    clearSessionCookie(response.headers);
    return response;
  }

  if (pathname === '/api/auth/me') {
    const user = await getUserFromRequest(request, cfEnv);
    if (!user) {
      return new Response(JSON.stringify({ user: null }), {
        status: 401,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    return new Response(JSON.stringify({ user }), {
      headers: { 'Content-Type': 'application/json' },
    });
  }

  return new Response('Not Found', { status: 404 });
};

export const POST: APIRoute = async ({ request, url, cookies, redirect }) => {
  const pathname = url.pathname;
  const env = cfEnv as unknown as DbEnv;

  // Strictly local-dev-only demo login for testing customer & admin dashboards without remote D1/OAuth
  if (pathname === '/api/auth/dev-login') {
    if (!isLocalDevOrigin(url)) {
      return new Response('Not Found', { status: 404 });
    }
    const formData = await request.formData();
    const role = formData.get('role') === 'admin' ? 'admin' : 'customer';
    const devUser = role === 'admin'
      ? { id: 'DEV-ADMIN-1', email: getAllowedAdminEmail(cfEnv as any), name: 'PrintKarr Admin (Dev)', role: 'admin' as const }
      : { id: 'DEV-CUST-1', email: 'student@vapi.local', name: 'Aarav Patel (Dev)', role: 'customer' as const, student: true };

    const token = await createSession(devUser, env, true);
    const response = redirect(role === 'admin' ? '/admin' : '/customer');
    setSessionCookie(token, response.headers, false);
    return response;
  }

  // Customer email/password sign-in or DPDP-compliant account registration
  if (pathname === '/api/auth/customer-login') {
    const formData = await request.formData();
    const mode = formData.get('mode')?.toString() === 'signup' ? 'signup' : 'signin';
    const email = formData.get('email')?.toString().toLowerCase().trim() || '';
    const password = formData.get('password')?.toString() || '';
    const name = formData.get('name')?.toString().trim() || '';

    if (!email || !password) {
      return redirect('/login?error=missing_fields');
    }
    if (!env?.DB) {
      return redirect('/login?error=db_unavailable');
    }

    if (mode === 'signup') {
      if (formData.get('accept_dpdp') !== 'on') {
        return redirect('/login?error=consent_required');
      }
      const strength = validatePassword(password);
      if (!strength.valid) {
        return redirect('/login?error=weak_password');
      }
      const existing = await getUserByEmail(env, email);
      if (existing) {
        return redirect('/login?error=invalid_credentials');
      }
      const userId = `USR-${crypto.randomUUID().slice(0, 12)}`;
      const referralCode = `REF${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
      const passwordHash = await hashPassword(password);
      const user = await createUser(env, {
        id: userId,
        email,
        name: name || email.split('@')[0],
        password_hash: passwordHash,
        phone: '',
        role: 'customer',
        student: false,
        referral_code: referralCode,
      });
      await env.DB.prepare('INSERT INTO wallets (customer_id, balance, updated_at) VALUES (?, 0, ?)')
        .bind(user.id, new Date().toISOString()).run();
      const refCookie = cookies.get('pk_ref')?.value;
      if (refCookie) {
        await attachReferralFromCode(env, user.id, refCookie).catch(() => null);
      }

      const ip = request.headers.get('CF-Connecting-IP') || request.headers.get('X-Forwarded-For') || null;
      const ua = request.headers.get('User-Agent') || null;
      await recordConsentAudit(env, {
        user_id: user.id,
        consent_type: 'signup_dpdp',
        policy_version: POLICY_VERSION,
        accepted: true,
        ip_address: ip,
        user_agent: ua,
      });
      if (formData.get('marketing_opt_in') === 'on') {
        await updateUser(env, user.id, { marketing_opt_in: true } as any);
        await recordConsentAudit(env, {
          user_id: user.id,
          consent_type: 'marketing_opt_in',
          policy_version: POLICY_VERSION,
          accepted: true,
          ip_address: ip,
          user_agent: ua,
        });
      }

      const token = await createSession({
        id: user.id,
        email: user.email,
        name: user.name,
        role: 'customer',
        phone: user.phone,
        student: user.student,
      }, env);
      const response = redirect('/customer');
      setSessionCookie(token, response.headers);
      return response;
    }

    // Customer sign-in
    const user = await getUserByEmail(env, email);
    if (!user || !user.password_hash || user.role !== 'customer') {
      return redirect('/login?error=invalid_credentials');
    }
    const valid = await verifyPassword(password, user.password_hash);
    if (!valid) {
      return redirect('/login?error=invalid_credentials');
    }
    await env.DB.prepare('INSERT OR IGNORE INTO wallets (customer_id, balance, updated_at) VALUES (?, 0, ?)')
      .bind(user.id, new Date().toISOString()).run();
    const token = await createSession({
      id: user.id,
      email: user.email,
      name: user.name,
      role: 'customer',
      phone: user.phone,
      student: user.student,
    }, env);
    const response = redirect('/customer');
    setSessionCookie(token, response.headers);
    return response;
  }

  if (pathname === '/api/auth/login') {
    const formData = await request.formData();
    const email = formData.get('email')?.toString().toLowerCase().trim();
    const password = formData.get('password')?.toString();

    if (!email || !password) {
      return redirect(`${ADMIN_LOGIN_PATH}?error=missing_credentials`);
    }
    if (!env?.DB) {
      return redirect(`${ADMIN_LOGIN_PATH}?error=db_unavailable`);
    }

    const user = await getUserByEmail(env, email);
    if (!user || !user.password_hash || user.role === 'customer') {
      return redirect(`${ADMIN_LOGIN_PATH}?error=invalid_credentials`);
    }

    // Admin access is strictly Google SSO only (printkarrvapi@gmail.com)
    if (user.role === 'admin') {
      return redirect(`${ADMIN_LOGIN_PATH}?error=google_sso_required`);
    }

    const valid = await verifyPassword(password, user.password_hash);
    if (!valid) {
      return redirect(`${ADMIN_LOGIN_PATH}?error=invalid_credentials`);
    }

    const sessionToken = await createSession({
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      phone: user.phone,
      student: user.student,
    }, env);

    const response = redirect(user.role === 'admin' ? '/admin' : '/rider');
    setSessionCookie(sessionToken, response.headers);
    return response;
  }

  return new Response('Not Found', { status: 404 });
};