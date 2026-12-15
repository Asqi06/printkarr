import type { DbEnv } from './db';

export interface GoogleReviewItem {
  id: string;
  authorName: string;
  authorPhoto?: string | null;
  authorUrl?: string | null;
  rating: number;
  text: string;
  relativeTime?: string | null;
  publishTime: string;
}

export interface GoogleReviewsSnapshot {
  placeId: string | null;
  placeName: string;
  rating: number | null;
  userRatingCount: number;
  mapsUrl: string;
  reviewUrl: string;
  reviews: GoogleReviewItem[];
  syncedAt: string | null;
  apiConfigured: boolean;
}

export type GoogleReviewsEnv = Partial<DbEnv> & {
  GOOGLE_PLACES_API_KEY?: string;
  GOOGLE_PLACE_ID?: string;
  GOOGLE_REVIEW_URL?: string;
  GOOGLE_GBP_NAME?: string;
};

const DEFAULT_GBP_NAME = 'Printkarr Vapi';
const DEFAULT_MAPS_SEARCH_URL = 'https://www.google.com/maps/search/?api=1&query=Printkarr+Vapi+Gujarat';
const CACHE_TTL_MS = 60 * 60 * 1000; // Auto-refresh at most once per hour

export function buildGoogleReviewUrl(opts?: {
  customReviewUrl?: string | null;
  placeId?: string | null;
  mapsUrl?: string | null;
}): string {
  const custom = String(opts?.customReviewUrl || '').trim();
  if (/^https:\/\//i.test(custom)) return custom;

  const placeId = String(opts?.placeId || '').trim();
  if (placeId) {
    return `https://search.google.com/local/writereview?placeid=${encodeURIComponent(placeId)}`;
  }

  const mapsUrl = String(opts?.mapsUrl || '').trim();
  if (/^https:\/\//i.test(mapsUrl)) return mapsUrl;

  return DEFAULT_MAPS_SEARCH_URL;
}

async function ensureCacheTable(db: D1Database): Promise<void> {
  await db.prepare(
    `CREATE TABLE IF NOT EXISTS google_reviews_cache (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      place_id TEXT,
      place_name TEXT NOT NULL DEFAULT 'Printkarr Vapi',
      rating REAL,
      user_rating_count INTEGER NOT NULL DEFAULT 0,
      maps_url TEXT,
      review_url TEXT,
      reviews_json TEXT NOT NULL DEFAULT '[]',
      synced_at TEXT,
      updated_at TEXT NOT NULL
    )`
  ).run();
}

async function readCacheRow(db: D1Database): Promise<Record<string, any> | null> {
  try {
    return await db.prepare('SELECT * FROM google_reviews_cache WHERE id = 1').first<Record<string, any>>();
  } catch {
    await ensureCacheTable(db);
    return db.prepare('SELECT * FROM google_reviews_cache WHERE id = 1').first<Record<string, any>>();
  }
}

function rowToSnapshot(row: Record<string, any> | null, env: GoogleReviewsEnv): GoogleReviewsSnapshot {
  const apiKey = String(env.GOOGLE_PLACES_API_KEY || '').trim();
  const envPlaceId = String(env.GOOGLE_PLACE_ID || '').trim() || null;
  const envReviewUrl = String(env.GOOGLE_REVIEW_URL || '').trim() || null;
  const gbpName = String(row?.place_name || env.GOOGLE_GBP_NAME || DEFAULT_GBP_NAME).trim() || DEFAULT_GBP_NAME;
  const placeId = String(row?.place_id || envPlaceId || '').trim() || null;
  const mapsUrl = String(row?.maps_url || '').trim() || (placeId ? `https://www.google.com/maps/place/?q=place_id:${encodeURIComponent(placeId)}` : DEFAULT_MAPS_SEARCH_URL);
  const reviewUrl = buildGoogleReviewUrl({
    customReviewUrl: row?.review_url || envReviewUrl,
    placeId,
    mapsUrl,
  });

  let reviews: GoogleReviewItem[] = [];
  if (row?.reviews_json) {
    try {
      const parsed = JSON.parse(String(row.reviews_json));
      if (Array.isArray(parsed)) reviews = parsed;
    } catch {}
  }

  return {
    placeId,
    placeName: gbpName,
    rating: row?.rating != null && Number.isFinite(Number(row.rating)) ? Number(row.rating) : null,
    userRatingCount: Number(row?.user_rating_count || reviews.length || 0),
    mapsUrl,
    reviewUrl,
    reviews,
    syncedAt: row?.synced_at ? String(row.synced_at) : null,
    apiConfigured: Boolean(apiKey),
  };
}

async function resolvePlaceIdFromReviewUrl(rawUrl: string | null | undefined): Promise<string | null> {
  const input = String(rawUrl || '').trim();
  if (!/^https:\/\//i.test(input)) return null;

  const extractPlaceId = (candidate: string): string | null => {
    try {
      const parsed = new URL(candidate);
      const pid = parsed.searchParams.get('placeid') || parsed.searchParams.get('place_id');
      if (pid && /^ChIJ[A-Za-z0-9_-]{8,}$/.test(pid.trim())) return pid.trim();
    } catch {}
    const m = candidate.match(/[?&]placeid=(ChIJ[A-Za-z0-9_-]{8,})/i);
    return m ? m[1] : null;
  };

  const direct = extractPlaceId(input);
  if (direct) return direct;

  let current = input;
  for (let hop = 0; hop < 4; hop++) {
    try {
      const parsed = new URL(current);
      const host = parsed.hostname.toLowerCase();
      if (!['g.page', 'search.google.com', 'maps.google.com', 'www.google.com', 'maps.app.goo.gl', 'goo.gl'].includes(host)) {
        return null;
      }
      const res = await fetch(current, { method: 'GET', redirect: 'manual' });
      const loc = res.headers.get('location');
      if (!loc) break;
      const nextUrl = new URL(loc, current).toString();
      const found = extractPlaceId(nextUrl);
      if (found) return found;
      current = nextUrl;
    } catch {
      break;
    }
  }
  return null;
}

function matchesBusinessBrand(displayName: string, expectedQuery: string): boolean {
  const normDisplay = displayName.toLowerCase().replace(/[^a-z0-9]+/g, ' ');
  const tokens = expectedQuery
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 4 && !['vapi', 'daman', 'gujarat', 'india', 'print', 'shop'].includes(w));
  if (!tokens.length) return true;
  return tokens.some((tok) => normDisplay.includes(tok));
}

async function findPlaceIdByText(apiKey: string, query: string): Promise<string | null> {
  const res = await fetch('https://places.googleapis.com/v1/places:searchText', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Goog-Api-Key': apiKey,
      'X-Goog-FieldMask': 'places.id,places.displayName,places.formattedAddress',
    },
    body: JSON.stringify({
      textQuery: query.toLowerCase().includes('vapi') ? `${query} Gujarat` : `${query} Vapi Gujarat`,
      locationBias: {
        circle: {
          center: { latitude: 20.3872, longitude: 72.8885 },
          radius: 25000.0,
        },
      },
      pageSize: 5,
    }),
  });
  if (!res.ok) return null;
  const data = (await res.json().catch(() => null)) as any;
  const places = Array.isArray(data?.places) ? data.places : [];
  const matched = places.find((p: any) => matchesBusinessBrand(String(p?.displayName?.text || ''), query));
  const id = matched?.id;
  return typeof id === 'string' && id.trim() ? id.trim() : null;
}

export { resolvePlaceIdFromReviewUrl };

export async function saveGoogleReviewSettings(
  env: GoogleReviewsEnv,
  input: { placeId?: string | null; reviewUrl?: string | null; placeName?: string | null }
): Promise<GoogleReviewsSnapshot> {
  const existing = env.DB ? await readCacheRow(env.DB) : null;
  const now = new Date().toISOString();
  const nextReviewUrl =
    input.reviewUrl !== undefined ? (String(input.reviewUrl || '').trim() || null) : (existing?.review_url || null);
  const nextName =
    String(input.placeName || existing?.place_name || DEFAULT_GBP_NAME).trim() || DEFAULT_GBP_NAME;

  const urlChanged = input.reviewUrl !== undefined && (nextReviewUrl || null) !== (existing?.review_url || null);
  const resolvedFromUrl = nextReviewUrl ? await resolvePlaceIdFromReviewUrl(nextReviewUrl).catch(() => null) : null;

  let nextPlaceId =
    input.placeId !== undefined ? (String(input.placeId || '').trim() || null) : (existing?.place_id || null);

  // If admin updated their review URL without clearing an old auto-discovered Place ID, prefer the URL's real Place ID
  if (resolvedFromUrl && (!nextPlaceId || (urlChanged && nextPlaceId === existing?.place_id))) {
    nextPlaceId = resolvedFromUrl;
  }

  if (!env.DB) {
    return rowToSnapshot(
      {
        place_id: nextPlaceId,
        review_url: nextReviewUrl,
        place_name: nextName,
      },
      env
    );
  }

  const placeChanged =
    (nextPlaceId || null) !== (existing?.place_id || null) ||
    urlChanged ||
    nextName.toLowerCase() !== String(existing?.place_name || '').toLowerCase();

  await env.DB.prepare(
    `INSERT INTO google_reviews_cache (id, place_id, place_name, rating, user_rating_count, maps_url, review_url, reviews_json, synced_at, updated_at)
     VALUES (1, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET
       place_id = excluded.place_id,
       place_name = excluded.place_name,
       rating = excluded.rating,
       user_rating_count = excluded.user_rating_count,
       maps_url = excluded.maps_url,
       review_url = excluded.review_url,
       reviews_json = excluded.reviews_json,
       synced_at = excluded.synced_at,
       updated_at = excluded.updated_at`
  )
    .bind(
      nextPlaceId,
      nextName,
      placeChanged ? null : (existing?.rating ?? null),
      placeChanged ? 0 : Number(existing?.user_rating_count || 0),
      placeChanged ? null : (existing?.maps_url || null),
      nextReviewUrl,
      placeChanged ? '[]' : (existing?.reviews_json || '[]'),
      placeChanged ? null : (existing?.synced_at || null),
      now
    )
    .run();

  const updated = await readCacheRow(env.DB);
  return rowToSnapshot(updated, env);
}

export async function syncGoogleReviews(
  env: GoogleReviewsEnv,
  opts?: { force?: boolean }
): Promise<{ ok: boolean; snapshot: GoogleReviewsSnapshot; error?: string }> {
  const existingRow = env.DB ? await readCacheRow(env.DB).catch(() => null) : null;
  const current = rowToSnapshot(existingRow, env);
  const apiKey = String(env.GOOGLE_PLACES_API_KEY || '').trim();

  if (!apiKey) {
    return {
      ok: false,
      snapshot: current,
      error: 'GOOGLE_PLACES_API_KEY secret is not configured yet.',
    };
  }

  if (!opts?.force && current.syncedAt) {
    const age = Date.now() - Date.parse(current.syncedAt);
    if (Number.isFinite(age) && age < CACHE_TTL_MS) {
      return { ok: true, snapshot: current };
    }
  }

  let placeId = current.placeId;
  if (!placeId && existingRow?.review_url) {
    placeId = await resolvePlaceIdFromReviewUrl(existingRow.review_url).catch(() => null);
  }
  if (!placeId) {
    placeId = await findPlaceIdByText(apiKey, current.placeName);
  }

  if (!placeId) {
    return {
      ok: false,
      snapshot: current,
      error: `Could not locate a verified Google Business Profile for "${current.placeName}". Enter its Google Place ID in Admin Settings.`,
    };
  }

  const placeRes = await fetch(
    `https://places.googleapis.com/v1/places/${encodeURIComponent(placeId)}?languageCode=en`,
    {
      headers: {
        'X-Goog-Api-Key': apiKey,
        'X-Goog-FieldMask': 'id,displayName,rating,userRatingCount,googleMapsUri,reviews',
      },
    }
  );

  if (!placeRes.ok) {
    const errText = await placeRes.text().catch(() => '');
    return {
      ok: false,
      snapshot: current,
      error: `Google Places API error (${placeRes.status}): ${errText.slice(0, 180)}`,
    };
  }

  const placeData = (await placeRes.json().catch(() => null)) as any;
  if (!placeData?.id) {
    return { ok: false, snapshot: current, error: 'Empty response from Google Places API.' };
  }

  const rawReviews = Array.isArray(placeData.reviews) ? placeData.reviews : [];
  const normalizedReviews: GoogleReviewItem[] = rawReviews
    .map((r: any, idx: number): GoogleReviewItem | null => {
      const rating = Math.min(5, Math.max(1, Math.round(Number(r?.rating || 0))));
      const text = String(r?.text?.text || r?.originalText?.text || '').trim();
      const authorName = String(r?.authorAttribution?.displayName || 'Google User').trim();
      if (!rating) return null;
      return {
        id: String(r?.name || `grev-${idx + 1}`),
        authorName,
        authorPhoto: typeof r?.authorAttribution?.photoUri === 'string' ? r.authorAttribution.photoUri : null,
        authorUrl: typeof r?.authorAttribution?.uri === 'string' ? r.authorAttribution.uri : null,
        rating,
        text,
        relativeTime: typeof r?.relativePublishTimeDescription === 'string' ? r.relativePublishTimeDescription : null,
        publishTime: String(r?.publishTime || new Date().toISOString()),
      };
    })
    .filter((item): item is GoogleReviewItem => Boolean(item && item.text.length > 0))
    .sort((a, b) => String(b.publishTime).localeCompare(String(a.publishTime)));

  const now = new Date().toISOString();
  const placeName = String(placeData.displayName?.text || current.placeName || DEFAULT_GBP_NAME).trim();
  const mapsUrl = String(placeData.googleMapsUri || '').trim() || current.mapsUrl;
  const reviewUrl = buildGoogleReviewUrl({
    customReviewUrl: existingRow?.review_url || env.GOOGLE_REVIEW_URL,
    placeId: String(placeData.id),
    mapsUrl,
  });
  const rating = placeData.rating != null && Number.isFinite(Number(placeData.rating)) ? Number(placeData.rating) : null;
  const userRatingCount = Math.max(normalizedReviews.length, Number(placeData.userRatingCount || 0));

  if (env.DB) {
    await ensureCacheTable(env.DB);
    await env.DB.prepare(
      `INSERT INTO google_reviews_cache (id, place_id, place_name, rating, user_rating_count, maps_url, review_url, reviews_json, synced_at, updated_at)
       VALUES (1, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET
         place_id = excluded.place_id,
         place_name = excluded.place_name,
         rating = excluded.rating,
         user_rating_count = excluded.user_rating_count,
         maps_url = excluded.maps_url,
         review_url = COALESCE(google_reviews_cache.review_url, excluded.review_url),
         reviews_json = excluded.reviews_json,
         synced_at = excluded.synced_at,
         updated_at = excluded.updated_at`
    )
      .bind(
        String(placeData.id),
        placeName,
        rating,
        userRatingCount,
        mapsUrl,
        existingRow?.review_url || null,
        JSON.stringify(normalizedReviews),
        now,
        now
      )
      .run();
  }

  return {
    ok: true,
    snapshot: {
      placeId: String(placeData.id),
      placeName,
      rating,
      userRatingCount,
      mapsUrl,
      reviewUrl,
      reviews: normalizedReviews,
      syncedAt: now,
      apiConfigured: true,
    },
  };
}

export async function getGoogleReviewsSnapshot(
  env: GoogleReviewsEnv,
  ctx?: { waitUntil?: (promise: Promise<unknown>) => void }
): Promise<GoogleReviewsSnapshot> {
  if (!env?.DB) {
    return rowToSnapshot(null, env);
  }

  try {
    const row = await readCacheRow(env.DB);
    const snap = rowToSnapshot(row, env);

    const apiKey = String(env.GOOGLE_PLACES_API_KEY || '').trim();
    const isStale = !snap.syncedAt || Date.now() - Date.parse(snap.syncedAt) >= CACHE_TTL_MS;
    if (apiKey && isStale) {
      if (snap.syncedAt) {
        if (ctx?.waitUntil) {
          ctx.waitUntil(syncGoogleReviews(env).catch(() => null));
        }
        return snap;
      }
      const refreshed = await Promise.race([
        syncGoogleReviews(env).catch(() => null),
        new Promise<null>((resolve) => setTimeout(() => resolve(null), 900)),
      ]);
      if (refreshed?.snapshot) return refreshed.snapshot;
    }

    return snap;
  } catch {
    return rowToSnapshot(null, env);
  }
}
