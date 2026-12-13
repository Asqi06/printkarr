import type { APIRoute } from 'astro';
import { env as cfEnv } from 'cloudflare:workers';
import { isAllowedAdminEmail } from '../../../lib/auth/admin';
import { isLocalDevOrigin } from '../../../lib/auth/session';
import {
  getGoogleReviewsSnapshot,
  saveGoogleReviewSettings,
  syncGoogleReviews,
  type GoogleReviewsEnv,
} from '../../../lib/google-reviews';

export const prerender = false;

const JSON_HEADERS = { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' };
const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: JSON_HEADERS });

export const GET: APIRoute = async ({ locals, url }) => {
  const runtime = cfEnv as unknown as GoogleReviewsEnv;
  if (!locals.user || locals.user.role !== 'admin' || (!isLocalDevOrigin(url) && !isAllowedAdminEmail(locals.user.email, runtime as any))) {
    return json({ error: 'Forbidden' }, 403);
  }
  const snapshot = await getGoogleReviewsSnapshot(runtime);
  return json({ ok: true, snapshot });
};

export const POST: APIRoute = async ({ request, locals, url }) => {
  const runtime = cfEnv as unknown as GoogleReviewsEnv;
  if (!locals.user || locals.user.role !== 'admin' || (!isLocalDevOrigin(url) && !isAllowedAdminEmail(locals.user.email, runtime as any))) {
    return json({ error: 'Forbidden' }, 403);
  }
  if (!runtime?.DB) {
    return json({ error: 'Database unavailable' }, 503);
  }

  let body: Record<string, any> = {};
  try {
    body = await request.json();
  } catch {
    body = {};
  }

  const placeId = body.placeId !== undefined ? String(body.placeId || '').trim().slice(0, 120) : undefined;
  const reviewUrl = body.reviewUrl !== undefined ? String(body.reviewUrl || '').trim().slice(0, 300) : undefined;
  const placeName = body.placeName !== undefined ? String(body.placeName || '').trim().slice(0, 100) : undefined;

  if (reviewUrl && !/^https:\/\//i.test(reviewUrl)) {
    return json({ error: 'Google Review URL must start with https://' }, 400);
  }

  if (placeId !== undefined || reviewUrl !== undefined || placeName !== undefined) {
    await saveGoogleReviewSettings(runtime, { placeId, reviewUrl, placeName });
  }

  if (body.action === 'save_only') {
    const snapshot = await getGoogleReviewsSnapshot(runtime);
    return json({ ok: true, snapshot, message: 'Google Business Profile links saved.' });
  }

  const result = await syncGoogleReviews(runtime, { force: true });
  return json({
    ok: result.ok,
    snapshot: result.snapshot,
    error: result.error,
    message: result.ok
      ? `Synced ${result.snapshot.reviews.length} Google review(s) for ${result.snapshot.placeName}.`
      : result.error || 'Could not sync Google reviews.',
  }, result.ok ? 200 : 200);
};
