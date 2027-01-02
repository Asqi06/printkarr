import { defineMiddleware, sequence } from 'astro:middleware';
import { env as cfEnv } from 'cloudflare:workers';
import { ADMIN_LOGIN_PATH, getSessionUser, isLocalDevOrigin } from '../lib/auth/session';
import { isAllowedAdminEmail } from '../lib/auth/admin';
import { rateLimit } from '../lib/utils/rate-limit';

const NO_INDEX_PATHS = [
  '/cart',
  '/customer',
  '/admin',
  '/partner',
  '/s/',
  '/rider',
  '/api/',
  '/share',
  '/c/',
  '/account',
  '/order',
  '/gu/order',
  '/hinglish/order',
  '/track',
  '/gu/track',
  '/hinglish/track',
  ADMIN_LOGIN_PATH,
];

const GONE_PATHS = new Set(['/collections/trending-decor']);

const LEGACY_REDIRECTS: Record<string, string> = {
  '/blogs/colleges-24-7-print': '/printing-in-vapi',
  '/blogs/prepare-documents-for-printing-vapi': '/how-it-works',
  '/blogs/replacing-xerox-queues': '/how-it-works',
  '/blogs/running-a-printkarr-kiosk': '/for-shops',
  '/blogs': '/faq',
  '/stationery': '/packs',
  '/shop': '/packs',
  '/xerox': '/printing-in-vapi',
  '/franchise': '/for-shops',
  '/kiosks': '/for-shops',
};

function isAllowedApiOrigin(origin: string | null): string | null {
  if (!origin) return null;
  if (
    origin === 'https://printkarr.in' ||
    origin === 'https://www.printkarr.in' ||
    origin === 'https://app.printkarr.in' ||
    origin === 'https://localhost' ||
    origin === 'capacitor://localhost' ||
    origin.startsWith('http://127.0.0.1:') ||
    origin.startsWith('http://localhost:')
  ) {
    return origin;
  }
  return null;
}

const securityHeaders = defineMiddleware(async (context, next) => {
  const { url, request } = context;
  const pathname = url.pathname;
  const normalizedPath = pathname.length > 1 && pathname.endsWith('/') ? pathname.slice(0, -1) : pathname;
  const redirectTarget = LEGACY_REDIRECTS[normalizedPath];

  // Global CORS preflight for Capacitor Android APK & web clients calling /api/*
  const allowedOrigin = isAllowedApiOrigin(request.headers.get('Origin'));
  if (pathname.startsWith('/api/') && request.method === 'OPTIONS') {
    return new Response(null, {
      status: 204,
      headers: {
        'Access-Control-Allow-Origin': allowedOrigin || 'https://printkarr.in',
        'Access-Control-Allow-Credentials': 'true',
        'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type, Accept, Authorization, X-Requested-With',
        'Access-Control-Max-Age': '86400',
        Vary: 'Origin',
      },
    });
  }

  if (!import.meta.env.DEV) {
    const host = url.hostname.toLowerCase();
    if (host === 'www.printkarr.in' || (host === 'printkarr.in' && url.protocol === 'http:')) {
      const target = redirectTarget || (pathname.length > 1 && pathname.endsWith('/') && !pathname.startsWith('/api/') ? normalizedPath : pathname);
      return Response.redirect(`https://printkarr.in${target}${url.search}`, 301);
    }
  }
  if (GONE_PATHS.has(normalizedPath)) {
    return new Response('410 Gone — This legacy decor collection has been permanently removed.', {
      status: 410,
      headers: {
        'Content-Type': 'text/plain; charset=utf-8',
        'X-Robots-Tag': 'noindex, nofollow',
        'Cache-Control': 'public, max-age=86400',
      },
    });
  }
  if (redirectTarget) {
    return Response.redirect(new URL(`${redirectTarget}${url.search}`, url.origin).toString(), 301);
  }
  // Enforce single canonical non-trailing-slash URL on public HTML pages (avoids /gu vs /gu/ split)
  if (
    pathname.length > 1 &&
    pathname.endsWith('/') &&
    !pathname.startsWith('/api/') &&
    !pathname.startsWith('/_astro/') &&
    (request.method === 'GET' || request.method === 'HEAD')
  ) {
    return Response.redirect(new URL(`${normalizedPath}${url.search}`, url.origin).toString(), 301);
  }

  const response = await next();

  const contentType = response.headers.get('Content-Type');
  if (contentType && /^text\/html\b/i.test(contentType) && !/charset=/i.test(contentType)) {
    response.headers.set('Content-Type', 'text/html; charset=utf-8');
  }

  // Attach CORS headers on every /api/* response for Capacitor Android APK
  if (pathname.startsWith('/api/') && allowedOrigin) {
    response.headers.set('Access-Control-Allow-Origin', allowedOrigin);
    response.headers.set('Access-Control-Allow-Credentials', 'true');
    response.headers.set('Vary', 'Origin');
  }

  // Force clean Android APK download headers on /downloads/printkarr.apk
  if (pathname.endsWith('.apk')) {
    response.headers.set('Content-Type', 'application/vnd.android.package-archive');
    response.headers.set('Content-Disposition', 'attachment; filename="PrintKarr.apk"');
    response.headers.set('Cache-Control', 'public, max-age=300');
  }

  response.headers.set('X-Content-Type-Options', 'nosniff');
  response.headers.set('X-Frame-Options', pathname === '/api/order/preview' ? 'SAMEORIGIN' : 'DENY');
  response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  response.headers.set('Permissions-Policy', 'camera=(self), microphone=(), geolocation=(self)');

  if (!import.meta.env.DEV) {
    response.headers.set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains; preload');
  }

  if (!pathname.startsWith('/api/')) {
    response.headers.set(
      'Content-Security-Policy',
      "default-src 'self'; " +
      "script-src 'self' 'unsafe-inline' https://unpkg.com https://checkout.razorpay.com https://www.googletagmanager.com https://static.cloudflareinsights.com; " +
      "style-src 'self' 'unsafe-inline' https://unpkg.com https://fonts.googleapis.com; " +
      "font-src 'self' https://fonts.gstatic.com; " +
      "img-src 'self' data: blob: https:; " +
      "worker-src 'self' blob:; " +
      "connect-src 'self' https://tile.openstreetmap.org https://tiles.openfreemap.org https://*.razorpay.com https://*.google-analytics.com https://*.google.com https://cloudflareinsights.com; " +
      "frame-src 'self' https://*.razorpay.com; " +
      "base-uri 'self'; " +
      "form-action 'self'; " +
      "frame-ancestors 'none';"
    );
  }

  if (NO_INDEX_PATHS.some(p => pathname.startsWith(p))) {
    const canFollow = pathname === '/order' || pathname === '/gu/order' || pathname === '/track' || pathname === '/gu/track';
    response.headers.set('X-Robots-Tag', canFollow ? 'noindex, follow, noarchive' : 'noindex, nofollow, noarchive');
  } else if (pathname === '/hinglish' || pathname.startsWith('/hinglish/') || pathname === '/gu' || pathname.startsWith('/gu/')) {
    response.headers.set('X-Robots-Tag', 'noindex, follow');
  }

  if (!import.meta.env.DEV) {
    if (pathname.match(/\.(css|js|png|jpg|jpeg|webp|svg|ico|woff2?)$/)) {
      response.headers.set('Cache-Control', 'public, max-age=31536000, immutable');
    } else if (
      pathname === '/' ||
      pathname === '/gu' ||
      pathname === '/hinglish' ||
      pathname.startsWith('/gu/') ||
      pathname.startsWith('/hinglish/') ||
      pathname.startsWith('/printing-') ||
      pathname.startsWith('/how-it-works') ||
      pathname.startsWith('/admit-card-printing') ||
      pathname.startsWith('/blogs/') ||
      pathname.startsWith('/custom-printing-vapi') ||
      pathname.startsWith('/spiral-binding-vapi') ||
      pathname.startsWith('/photo-printing-vapi') ||
      pathname.startsWith('/custom-stickers-vapi') ||
      pathname.startsWith('/visiting-card-printing-vapi') ||
      pathname.startsWith('/brochure-printing-vapi') ||
      pathname.startsWith('/certificate-card-printing-vapi') ||
      pathname.startsWith('/business-printing-india') ||
      pathname.startsWith('/brochure-printing-india') ||
      pathname.startsWith('/custom-sticker-printing-india') ||
      pathname.startsWith('/online-bulk-printing-india') ||
      pathname.startsWith('/refer-and-earn') ||
      pathname.startsWith('/for-shops') ||
      pathname.startsWith('/about') ||
      pathname.startsWith('/faq') ||
      pathname.startsWith('/contact')
    ) {
      if (!NO_INDEX_PATHS.some((p) => pathname.startsWith(p))) {
        // Fast 5-min Cloudflare Edge cache so Googlebot and users get fresh deploys quickly
        response.headers.set('Cache-Control', 'public, max-age=60, s-maxage=300, stale-while-revalidate=600');
      }
    }
  }

  return response;
});

const rateLimitMiddleware = defineMiddleware(async (context, next) => {
  const { request, url, locals } = context;
  const pathname = url.pathname;

  if (pathname.match(/\.(css|js|png|jpg|jpeg|webp|svg|ico|woff2?|webmanifest)$/)) {
    return next();
  }

  // Only rate-limit mutating requests and sensitive paths (skip HEAD/OPTIONS probes and /api/chat which has its own limit)
  const isMutating = request.method === 'POST' || request.method === 'PUT' || request.method === 'PATCH' || request.method === 'DELETE';
  const isSensitive =
    pathname !== '/api/chat' &&
    (isMutating ||
      pathname.startsWith('/api/') ||
      pathname === '/login' ||
      pathname === ADMIN_LOGIN_PATH ||
      pathname.startsWith('/admin'));

  if (!isSensitive) {
    return next();
  }

  let limit: { max: number; windowMs: number };
  if (pathname === ADMIN_LOGIN_PATH || pathname === '/api/auth/login' || pathname === '/api/partner/login' || pathname === '/api/mobile/auth') {
    limit = { max: 10, windowMs: 60000 };
  } else if (pathname === '/api/contact' || pathname === '/api/shops/lead' || pathname === '/api/shops/register') {
    limit = { max: 5, windowMs: 600_000 };
  } else if (pathname.startsWith('/api/auth/') || pathname === '/login') {
    limit = { max: 10, windowMs: 60000 };
  } else if (pathname.startsWith('/api/agent/')) {
    limit = { max: 240, windowMs: 60000 };
  } else if (pathname.startsWith('/api/')) {
    limit = { max: 100, windowMs: 60000 };
  } else if (pathname.startsWith('/admin') || pathname.startsWith('/customer') || pathname.startsWith('/partner')) {
    limit = { max: 60, windowMs: 60000 };
  } else {
    limit = { max: 200, windowMs: 60000 };
  }

  const identifier = locals.user?.id || request.headers.get('CF-Connecting-IP') || 'anonymous';
  const key = `ratelimit:${pathname}:${identifier}`;
  const allowed = await rateLimit(key, limit, cfEnv as any);

  if (!allowed) {
    return new Response(JSON.stringify({ error: 'Too Many Requests' }), {
      status: 429,
      headers: {
        'Content-Type': 'application/json',
        'Retry-After': '60',
        'X-RateLimit-Limit': limit.max.toString(),
        'X-RateLimit-Remaining': '0',
      },
    });
  }

  return next();
});

const requireAuth = defineMiddleware(async (context, next) => {
  const { url, cookies, redirect, locals } = context;
  const pathname = url.pathname;

  const isAdminApi = pathname.startsWith('/api/admin');
  const isCustomerPath = pathname.startsWith('/customer');
  const isAdminPath = pathname.startsWith('/admin');
  const isRiderPath = pathname.startsWith('/rider');

  if (!isAdminApi && !isCustomerPath && !isAdminPath && !isRiderPath) {
    return next();
  }

  const sessionId = cookies.get('pk_session')?.value;
  if (!sessionId) {
    if (isAdminApi) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { 'Content-Type': 'application/json' },
      });
    }
    // Never redirect unauthenticated /admin traffic to the unlisted login URL
    if (isAdminPath) {
      return new Response('Not Found', { status: 404 });
    }
    return redirect('/login');
  }

  const user = await getSessionUser(sessionId, cfEnv, isLocalDevOrigin(url));
  if (!user) {
    cookies.delete('pk_session', { path: '/' });
    if (isAdminApi) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { 'Content-Type': 'application/json' },
      });
    }
    if (isAdminPath) {
      return new Response('Not Found', { status: 404 });
    }
    return redirect('/login');
  }

  if ((isAdminPath || isAdminApi) && (user.role !== 'admin' || (!isLocalDevOrigin(url) && !isAllowedAdminEmail(user.email, cfEnv)))) {
    if (user.role === 'admin' && !isLocalDevOrigin(url) && !isAllowedAdminEmail(user.email, cfEnv)) {
      cookies.delete('pk_session', { path: '/' });
    }
    if (isAdminApi) {
      return new Response(JSON.stringify({ error: 'Forbidden' }), {
        status: 403,
        headers: { 'Content-Type': 'application/json' },
      });
    }
    return new Response('Not Found', { status: 404 });
  }
  if (isCustomerPath && user.role !== 'customer') {
    return redirect('/login');
  }
  if (isRiderPath && user.role !== 'rider') {
    return redirect('/login');
  }

  locals.user = user;
  locals.sessionId = sessionId;
  return next();
});

// Wire all three middleware stages via Astro sequence()
export const onRequest = sequence(securityHeaders, rateLimitMiddleware, requireAuth);
