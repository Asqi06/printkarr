// Cookie utilities that work in both Astro API routes and regular contexts

export interface CookieOptions {
  httpOnly?: boolean;
  sameSite?: 'lax' | 'strict' | 'none';
  secure?: boolean;
  maxAge?: number;
  path?: string;
  domain?: string;
}

export function parseCookieHeader(cookieHeader: string | null): Record<string, string> {
  if (!cookieHeader) return {};

  return cookieHeader.split(';').reduce((acc, cookie) => {
    const [key, ...rest] = cookie.trim().split('=');
    if (key && rest.length > 0) {
      acc[key] = rest.join('=');
    }
    return acc;
  }, {} as Record<string, string>);
}

export function serializeCookie(name: string, value: string, options: CookieOptions = {}): string {
  const {
    httpOnly = true,
    sameSite = 'lax',
    secure = true,
    maxAge = 30 * 24 * 60 * 60, // 30 days
    path = '/',
    domain,
  } = options;

  let cookie = `${name}=${value}; Path=${path}; HttpOnly; SameSite=${sameSite}`;
  if (secure) cookie += '; Secure';
  if (maxAge) cookie += `; Max-Age=${maxAge}`;
  if (domain) cookie += `; Domain=${domain}`;

  return cookie;
}

export function createSessionCookie(token: string, options: CookieOptions = {}): string {
  return serializeCookie('pk_session', token, options);
}

export function createClearSessionCookie(options: CookieOptions = {}): string {
  return serializeCookie('pk_session', '', {
    ...options,
    maxAge: 0,
  });
}

export function getSessionFromRequest(request: Request): string | null {
  const cookieHeader = request.headers.get('Cookie');
  const cookies = parseCookieHeader(cookieHeader);
  return cookies['pk_session'] || null;
}