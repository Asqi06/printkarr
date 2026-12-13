import { SignJWT, importPKCS8, jwtVerify } from 'jose';
import type { DbEnv } from '../db';
import { sendNewOrderEmailFromDb, type EmailEnv } from '../email';

export type MobileRole = 'admin' | 'shop_owner' | 'rider';

export interface MobileAuthPayload {
  role: MobileRole;
  userId?: string;
  shopId?: string;
  slug?: string;
  name: string;
  email?: string;
  phone?: string;
}

const MOBILE_TOKEN_TTL_SECONDS = 60 * 24 * 60 * 60; // 60 days

function getMobileJwtSecret(env?: { SESSION_SECRET?: string }): Uint8Array {
  const raw = env?.SESSION_SECRET || (typeof process !== 'undefined' ? process.env?.SESSION_SECRET : undefined);
  const key = raw && raw.length >= 32
    ? raw
    : raw && raw.length > 0
      ? raw.padEnd(32, '!#pk')
      : 'pk-prod-fallback-session-key-32chars-min!!';
  return new TextEncoder().encode(`mobile:${key}`);
}

export async function createMobileToken(
  payload: MobileAuthPayload,
  env?: { SESSION_SECRET?: string }
): Promise<string> {
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime(`${MOBILE_TOKEN_TTL_SECONDS}s`)
    .sign(getMobileJwtSecret(env));
}

export async function verifyMobileToken(
  token: string,
  env?: { SESSION_SECRET?: string }
): Promise<MobileAuthPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getMobileJwtSecret(env));
    const role = payload.role;
    if (role !== 'admin' && role !== 'shop_owner' && role !== 'rider') return null;
    return {
      role,
      userId: typeof payload.userId === 'string' ? payload.userId : undefined,
      shopId: typeof payload.shopId === 'string' ? payload.shopId : undefined,
      slug: typeof payload.slug === 'string' ? payload.slug : undefined,
      name: typeof payload.name === 'string' ? payload.name : 'PrintKarr User',
      email: typeof payload.email === 'string' ? payload.email : undefined,
      phone: typeof payload.phone === 'string' ? payload.phone : undefined,
    };
  } catch {
    return null;
  }
}

export async function getMobileAuth(
  request: Request,
  env?: { SESSION_SECRET?: string }
): Promise<MobileAuthPayload | null> {
  const header = request.headers.get('authorization') || '';
  if (!header.startsWith('Bearer ')) return null;
  const raw = header.slice(7).trim();
  if (!raw) return null;
  return verifyMobileToken(raw, env);
}

export async function upsertDevicePushToken(
  env: DbEnv,
  input: {
    userId?: string | null;
    shopId?: string | null;
    role: MobileRole | 'customer';
    fcmToken: string;
    deviceName?: string | null;
    platform?: string;
  }
): Promise<void> {
  const token = String(input.fcmToken || '').trim();
  if (token.length < 16 || token.length > 512) {
    throw new Error('Invalid push token.');
  }
  const now = new Date().toISOString();
  const id = `DPT-${crypto.randomUUID().slice(0, 10).toUpperCase()}`;
  await env.DB.prepare(
    `INSERT INTO device_push_tokens (id, user_id, shop_id, role, fcm_token, device_name, platform, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(fcm_token) DO UPDATE SET
       user_id = excluded.user_id,
       shop_id = excluded.shop_id,
       role = excluded.role,
       device_name = excluded.device_name,
       updated_at = excluded.updated_at`
  )
    .bind(
      id,
      input.userId || null,
      input.shopId || null,
      input.role,
      token,
      input.deviceName?.slice(0, 100) || null,
      (input.platform || 'android').slice(0, 20),
      now,
      now
    )
    .run();
}

export async function removeDevicePushToken(env: DbEnv, fcmToken: string): Promise<void> {
  const clean = String(fcmToken || '').trim();
  if (!clean) return;
  await env.DB.prepare('DELETE FROM device_push_tokens WHERE fcm_token = ?').bind(clean).run();
}

interface FcmServiceAccount {
  project_id: string;
  client_email: string;
  private_key: string;
}

// Exchanges Firebase Service Account JSON for a short-lived Google OAuth2 access token using Web Crypto / jose.
async function getFcmAccessToken(sa: FcmServiceAccount): Promise<string | null> {
  try {
    const privateKey = await importPKCS8(sa.private_key, 'RS256');
    const nowSec = Math.floor(Date.now() / 1000);
    const assertion = await new SignJWT({
      scope: 'https://www.googleapis.com/auth/firebase.messaging',
    })
      .setProtectedHeader({ alg: 'RS256', typ: 'JWT' })
      .setIssuer(sa.client_email)
      .setAudience('https://oauth2.googleapis.com/token')
      .setIssuedAt(nowSec)
      .setExpirationTime(nowSec + 3600)
      .sign(privateKey);

    const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
        assertion,
      }),
    });
    const tokenData = (await tokenRes.json()) as { access_token?: string };
    return tokenData?.access_token || null;
  } catch (err) {
    console.error('FCM OAuth token exchange failed:', err);
    return null;
  }
}

// Sends high-priority Android FCM pushes (wakes locked phone + triggers loud ring channel).
// Safe no-op until FCM_SERVICE_ACCOUNT_JSON is configured as a Cloudflare Worker secret.
export async function sendFcmPushToTokens(
  env: DbEnv & { FCM_SERVICE_ACCOUNT_JSON?: string },
  tokens: string[],
  notification: {
    title: string;
    body: string;
    channelId?: string;
    data?: Record<string, string>;
  }
): Promise<{ sent: number; skipped: boolean }> {
  const cleanTokens = [...new Set(tokens.map((t) => t.trim()).filter(Boolean))];
  if (!cleanTokens.length) return { sent: 0, skipped: true };

  const rawSa = env.FCM_SERVICE_ACCOUNT_JSON;
  if (!rawSa) return { sent: 0, skipped: true };

  let sa: FcmServiceAccount;
  try {
    sa = JSON.parse(rawSa);
    if (!sa.project_id || !sa.client_email || !sa.private_key) return { sent: 0, skipped: true };
  } catch {
    return { sent: 0, skipped: true };
  }

  const accessToken = await getFcmAccessToken(sa);
  if (!accessToken) return { sent: 0, skipped: true };

  const endpoint = `https://fcm.googleapis.com/v1/projects/${encodeURIComponent(sa.project_id)}/messages:send`;
  let sent = 0;

  await Promise.all(
    cleanTokens.map(async (token) => {
      try {
        const res = await fetch(endpoint, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${accessToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            message: {
              token,
              notification: {
                title: notification.title,
                body: notification.body,
              },
              data: notification.data || {},
              android: {
                priority: 'HIGH',
                notification: {
                  channel_id: notification.channelId || 'printkarr_orders_urgent',
                  sound: 'default',
                  default_vibrate_timings: true,
                },
              },
            },
          }),
        });
        if (res.ok) {
          sent += 1;
        } else if (res.status === 404 || res.status === 400) {
          const errText = await res.text().catch(() => '');
          if (/UNREGISTERED|INVALID_ARGUMENT/i.test(errText)) {
            await removeDevicePushToken(env, token).catch(() => {});
          }
        }
      } catch {}
    })
  );

  return { sent, skipped: false };
}

async function sendOrderPushNotification(
  env: DbEnv & { FCM_SERVICE_ACCOUNT_JSON?: string },
  meta: {
    orderId: string;
    shopId?: string | null;
    tokenNumber?: string | null;
    customerName: string;
    document: string;
    pages: number;
    total: number;
    paymentMethod: string;
  }
): Promise<void> {
  const query = meta.shopId
    ? env.DB.prepare(`SELECT fcm_token FROM device_push_tokens WHERE shop_id = ? OR role = 'admin'`).bind(meta.shopId)
    : env.DB.prepare(`SELECT fcm_token FROM device_push_tokens WHERE role = 'admin'`);
  const res = await query.all();
  const tokens = ((res.results || []) as Array<{ fcm_token: string }>).map((r) => r.fcm_token);
  if (!tokens.length) return;

  const label = meta.tokenNumber ? `${meta.tokenNumber} · ${meta.orderId}` : meta.orderId;
  await sendFcmPushToTokens(env, tokens, {
    title: `New Print Order · ${label}`,
    body: `${meta.customerName} · ${meta.pages}p · ₹${Math.round(meta.total)} (${meta.paymentMethod.toUpperCase()})`,
    channelId: 'printkarr_orders_urgent',
    data: {
      type: 'new_order',
      orderId: meta.orderId,
      shopId: meta.shopId || '',
      tokenNumber: meta.tokenNumber || '',
    },
  });
}

export async function notifyOrderCreated(
  env: DbEnv & EmailEnv & { FCM_SERVICE_ACCOUNT_JSON?: string },
  meta: {
    orderId: string;
    shopId?: string | null;
    tokenNumber?: string | null;
    customerName: string;
    customerPhone?: string | null;
    document: string;
    pages: number;
    total: number;
    paymentMethod: string;
  }
): Promise<void> {
  try {
    await Promise.allSettled([
      sendOrderPushNotification(env, meta),
      sendNewOrderEmailFromDb(env, meta),
    ]);
  } catch (err) {
    console.error('notifyOrderCreated error:', err);
  }
}

export async function notifyShopLeadCreated(
  env: DbEnv & { FCM_SERVICE_ACCOUNT_JSON?: string },
  meta: { leadId: string; shopName: string; ownerName: string; phone: string; city: string }
): Promise<void> {
  try {
    const res = await env.DB.prepare(`SELECT fcm_token FROM device_push_tokens WHERE role = 'admin'`).all();
    const tokens = ((res.results || []) as Array<{ fcm_token: string }>).map((r) => r.fcm_token);
    if (!tokens.length) return;

    await sendFcmPushToTokens(env, tokens, {
      title: `New Print Shop Lead · ${meta.shopName}`,
      body: `${meta.ownerName} (${meta.city}) · ${meta.phone}`,
      channelId: 'printkarr_orders_urgent',
      data: { type: 'shop_lead', leadId: meta.leadId, phone: meta.phone },
    });
  } catch (err) {
    console.error('notifyShopLeadCreated error:', err);
  }
}

export async function notifyContactEnquiryCreated(
  env: DbEnv & { FCM_SERVICE_ACCOUNT_JSON?: string },
  meta: { enquiryId: string; topic: string; name: string; phone: string }
): Promise<void> {
  try {
    const res = await env.DB.prepare(`SELECT fcm_token FROM device_push_tokens WHERE role = 'admin'`).all();
    const tokens = ((res.results || []) as Array<{ fcm_token: string }>).map((r) => r.fcm_token);
    if (!tokens.length) return;

    await sendFcmPushToTokens(env, tokens, {
      title: `New Enquiry · ${meta.topic}`,
      body: `${meta.name} (${meta.phone})`,
      channelId: 'printkarr_orders_urgent',
      data: { type: 'contact_enquiry', enquiryId: meta.enquiryId, phone: meta.phone },
    });
  } catch (err) {
    console.error('notifyContactEnquiryCreated error:', err);
  }
}
