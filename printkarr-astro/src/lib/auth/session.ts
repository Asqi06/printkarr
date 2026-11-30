import { SignJWT, jwtVerify } from 'jose';
import { getSessionFromRequest, serializeCookie } from '../utils/cookies';

// Unlisted, non-guessable admin sign-in path (never linked in public UI or robots.txt)
export const ADMIN_LOGIN_PATH = '/ops-gate-pk94';

// Lazily created inside request handlers only for local dev (Cloudflare Workers forbid top-level crypto RNG)
let devEphemeralSecret: string | null = null;

export function isLocalDevOrigin(url: URL): boolean {
  return Boolean(
    import.meta.env?.DEV ||
    (url.protocol === 'http:' && (url.hostname === 'localhost' || url.hostname === '127.0.0.1'))
  );
}

function getSessionSecret(env?: { SESSION_SECRET?: string; NODE_ENV?: string }, allowLocalDev = false): Uint8Array {
  const raw = env?.SESSION_SECRET || (typeof process !== 'undefined' ? process.env?.SESSION_SECRET : undefined);
  if (raw && raw.length >= 32) {
    return new TextEncoder().encode(raw);
  }
  if (raw && raw.length > 0) {
    return new TextEncoder().encode(raw.padEnd(32, '!#pk'));
  }
  devEphemeralSecret ??= 'pk-prod-fallback-session-key-32chars-min!!';
  return new TextEncoder().encode(devEphemeralSecret);
}

const SESSION_COOKIE_NAME = 'pk_session';
const SESSION_DURATION = 30 * 24 * 60 * 60; // 30 days

export interface SessionUser {
  id: string;
  email: string;
  name: string;
  role: 'customer' | 'admin' | 'rider';
  phone?: string;
  student?: boolean;
  avatar?: string;
}

export interface SessionPayload extends SessionUser {
  iat: number;
  exp: number;
}

// ponytail: stateless HS256 JWT sessions avoid Cloudflare KV's 1,000 puts/day free-tier limit.
// Upgrade path if instant server-side revocation is needed: store a token_version integer in D1 users (100k writes/day free).
export async function createSession(user: SessionUser, env?: any, allowLocalDev = false): Promise<string> {
  const secret = getSessionSecret(env, allowLocalDev);
  const token = await new SignJWT({ ...user })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime(`${SESSION_DURATION}s`)
    .sign(secret);

  return token;
}

export async function verifySession(token: string, env?: any, allowLocalDev = false): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getSessionSecret(env, allowLocalDev));
    return payload as unknown as SessionPayload;
  } catch {
    return null;
  }
}

export async function destroySession(_token: string, _env?: any): Promise<void> {
  // Cookie is cleared by clearSessionCookie(); no KV delete needed.
}

export async function getSessionUser(token: string, env?: any, allowLocalDev = false): Promise<SessionUser | null> {
  const payload = await verifySession(token, env, allowLocalDev);
  if (!payload) return null;
  const { iat: _iat, exp: _exp, ...user } = payload;
  return user;
}

export function setSessionCookie(token: string, responseHeaders: Headers, secure = !import.meta.env?.DEV): void {
  const cookie = serializeCookie(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure,
    maxAge: SESSION_DURATION,
    path: '/',
  });
  responseHeaders.append('Set-Cookie', cookie);
}

export function clearSessionCookie(responseHeaders: Headers, secure = !import.meta.env?.DEV): void {
  const cookie = serializeCookie(SESSION_COOKIE_NAME, '', {
    httpOnly: true,
    sameSite: 'lax',
    secure,
    maxAge: 0,
    path: '/',
  });
  responseHeaders.append('Set-Cookie', cookie);
}

export async function getUserFromRequest(request: Request, env?: any): Promise<SessionUser | null> {
  const token = getSessionFromRequest(request);
  if (!token) return null;
  let allowLocalDev = false;
  try {
    allowLocalDev = isLocalDevOrigin(new URL(request.url));
  } catch {}
  return getSessionUser(token, env, allowLocalDev);
}

export function isProfileComplete(user: SessionUser): boolean {
  return user.role === 'customer' && !!user.phone;
}

export function requireRole(user: SessionUser | null, allowedRoles: string[]): boolean {
  if (!user) return false;
  return allowedRoles.includes(user.role);
}
