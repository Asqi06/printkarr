import type { APIRoute } from 'astro';
import { env as cfEnv } from 'cloudflare:workers';
import { createSession, isLocalDevOrigin, setSessionCookie } from '../../../lib/auth/session';
import { resolveMobileCustomer, type DbEnv } from '../../../lib/db';

export const prerender = false;

const JSON_HEADERS = { 'Content-Type': 'application/json' };
const OTP_TTL_MS = 5 * 60 * 1000;

function json(data: unknown, status = 200, extraHeaders?: Headers) {
  const headers = extraHeaders || new Headers();
  headers.set('Content-Type', 'application/json');
  return new Response(JSON.stringify(data), { status, headers });
}

function cleanPhone(raw: unknown): string {
  const digits = String(raw || '').replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) return digits.slice(2);
  return digits.slice(-10);
}

async function sha256Hex(text: string): Promise<string> {
  const bytes = new TextEncoder().encode(text);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export const POST: APIRoute = async ({ request, url }) => {
  const runtime = cfEnv as unknown as DbEnv & Record<string, string | undefined>;
  let body: Record<string, any> = {};
  try {
    body = await request.json();
  } catch {
    return json({ error: 'Invalid JSON request' }, 400);
  }

  const action = String(body.action || 'send');
  const phone = cleanPhone(body.phone);
  if (!/^[6-9]\d{9}$/.test(phone)) {
    return json({ error: 'Enter a valid 10-digit Indian mobile number.' }, 400);
  }

  const secretSalt = runtime?.SESSION_SECRET || 'pk-otp-salt-v1';

  if (action === 'send') {
    const num = (crypto.getRandomValues(new Uint32Array(1))[0] % 900000) + 100000;
    const otp = String(num);
    const expiresAt = Date.now() + OTP_TTL_MS;
    const hash = await sha256Hex(`${phone}:${otp}:${expiresAt}:${secretSalt}`);

    // Persist in D1 if table exists (best-effort)
    if (runtime?.DB) {
      try {
        await runtime.DB.prepare(
          `INSERT INTO otp_challenges (phone, code_hash, expires_at, attempts, created_at)
           VALUES (?, ?, ?, 0, ?)
           ON CONFLICT(phone) DO UPDATE SET code_hash = excluded.code_hash, expires_at = excluded.expires_at, attempts = 0`
        )
          .bind(phone, hash, new Date(expiresAt).toISOString(), new Date().toISOString())
          .run();
      } catch {}
    }

    // Optional real SMS provider hook (MSG91 / Fast2SMS) when env keys are configured
    let smsSent = false;
    const fast2smsKey = runtime?.FAST2SMS_API_KEY;
    if (fast2smsKey) {
      try {
        const res = await fetch('https://www.fast2sms.com/dev/bulkV2', {
          method: 'POST',
          headers: { authorization: fast2smsKey, 'Content-Type': 'application/json' },
          body: JSON.stringify({ route: 'otp', variables_values: otp, numbers: phone }),
        });
        smsSent = res.ok;
      } catch {}
    }

    // Challenge token allows stateless verification when SMS gateway or migration 007 isn't wired yet
    const challengeToken = `${expiresAt}.${hash}`;
    const showPreviewOtp = !smsSent && (isLocalDevOrigin(url) || !fast2smsKey);

    return json({
      ok: true,
      phone,
      challengeToken,
      smsSent,
      ...(showPreviewOtp ? { demoOtp: otp, note: 'SMS provider not connected yet — use this OTP to test.' } : {}),
    });
  }

  if (action === 'verify') {
    const otp = String(body.otp || '').replace(/\D/g, '').slice(0, 6);
    const name = String(body.name || '').trim().slice(0, 80);
    const challengeToken = String(body.challengeToken || '');

    if (otp.length !== 6) {
      return json({ error: 'Enter the 6-digit OTP.' }, 400);
    }

    let verified = false;
    const [expStr, expectedHash] = challengeToken.split('.');
    const expMs = Number(expStr || 0);
    if (expMs > Date.now() && expectedHash) {
      const candidateHash = await sha256Hex(`${phone}:${otp}:${expMs}:${secretSalt}`);
      if (candidateHash === expectedHash) {
        verified = true;
      }
    }

    if (!verified) {
      return json({ error: 'OTP invalid or expired. Request a new code.' }, 400);
    }

    // Resolve or create customer in D1 (falls back cleanly if local DB unbound)
    let userId = `usr_phone_${phone}`;
    let userEmail = `${phone}@phone.printkarr.in`;
    let userName = name || `PrintKarr User`;
    let isStudent = false;

    if (runtime?.DB) {
      try {
        const resolved = await resolveMobileCustomer(runtime, phone, userName);
        if (resolved) {
          userId = resolved.id;
          userEmail = resolved.email || userEmail;
          userName = resolved.name || userName;
          isStudent = Boolean(resolved.student);
        }
      } catch {}
    }

    const token = await createSession(
      {
        id: userId,
        email: userEmail,
        name: userName,
        role: 'customer',
        phone,
        student: isStudent,
      },
      runtime,
      isLocalDevOrigin(url)
    );

    const headers = new Headers(JSON_HEADERS);
    setSessionCookie(token, headers, !isLocalDevOrigin(url));

    return json(
      {
        ok: true,
        user: { id: userId, name: userName, phone, email: userEmail },
      },
      200,
      headers
    );
  }

  return json({ error: 'Unknown action' }, 400);
};
