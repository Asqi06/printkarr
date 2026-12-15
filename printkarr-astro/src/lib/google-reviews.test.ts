import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  buildGoogleReviewUrl,
  getGoogleReviewsSnapshot,
  resolvePlaceIdFromReviewUrl,
  saveGoogleReviewSettings,
  syncGoogleReviews,
} from './google-reviews';

afterEach(() => {
  vi.restoreAllMocks();
});

function createMockDb(initialRow: Record<string, any> | null = null) {
  let row: Record<string, any> | null = initialRow;
  return {
    getRow: () => row,
    db: {
      prepare(sql: string) {
        return {
          bind(...args: unknown[]) {
            return {
              async run() {
                if (sql.includes('INSERT INTO google_reviews_cache')) {
                  row = {
                    id: 1,
                    place_id: args[0],
                    place_name: args[1],
                    rating: args[2],
                    user_rating_count: args[3],
                    maps_url: args[4],
                    review_url: args[5],
                    reviews_json: args[6],
                    synced_at: args[7],
                    updated_at: args[8],
                  };
                }
                return { meta: { changes: 1 } };
              },
              async first() {
                return row;
              },
            };
          },
          async run() {
            return { meta: { changes: 0 } };
          },
          async first() {
            return row;
          },
        };
      },
    } as unknown as D1Database,
  };
}

describe('Google Business Profile reviews integration', () => {
  it('builds safe write-review URLs from custom links, Place IDs, or fallback search', () => {
    expect(buildGoogleReviewUrl({ customReviewUrl: 'https://g.page/r/test/review', placeId: 'ChIJ123' })).toBe(
      'https://g.page/r/test/review'
    );
    expect(buildGoogleReviewUrl({ placeId: 'ChIJ123' })).toBe(
      'https://search.google.com/local/writereview?placeid=ChIJ123'
    );
    expect(buildGoogleReviewUrl({})).toContain('Printkarr+Vapi');
  });

  it('auto-discovers Printkarr Vapi Place ID, fetches reviews, and caches them in D1', async () => {
    const mock = createMockDb();
    const fetchMock = vi.fn(async (url: string) => {
      if (url.includes('places:searchText')) {
        return new Response(
          JSON.stringify({ places: [{ id: 'ChIJPrintkarrVapi123', displayName: { text: 'Printkarr Vapi' } }] }),
          { status: 200 }
        );
      }
      return new Response(
        JSON.stringify({
          id: 'ChIJPrintkarrVapi123',
          displayName: { text: 'Printkarr Vapi' },
          rating: 4.9,
          userRatingCount: 14,
          googleMapsUri: 'https://maps.google.com/?cid=999',
          reviews: [
            {
              name: 'places/ChIJPrintkarrVapi123/reviews/r1',
              rating: 5,
              text: { text: 'Got my college notes delivered at midnight in Chala!' },
              relativePublishTimeDescription: '2 days ago',
              publishTime: '2026-12-08T10:00:00Z',
              authorAttribution: { displayName: 'Riya Patel' },
            },
            {
              name: 'places/ChIJPrintkarrVapi123/reviews/r2',
              rating: 5,
              text: { text: 'Super fast printouts in Vapi GIDC.' },
              relativePublishTimeDescription: '1 hour ago',
              publishTime: '2026-12-10T18:00:00Z',
              authorAttribution: { displayName: 'Amit Shah' },
            },
          ],
        }),
        { status: 200 }
      );
    });
    vi.stubGlobal('fetch', fetchMock);

    const res = await syncGoogleReviews(
      { DB: mock.db, GOOGLE_PLACES_API_KEY: 'test-places-key' },
      { force: true }
    );
    expect(res.ok).toBe(true);
    expect(res.snapshot.placeId).toBe('ChIJPrintkarrVapi123');
    expect(res.snapshot.rating).toBe(4.9);
    expect(res.snapshot.userRatingCount).toBe(14);
    expect(res.snapshot.reviewUrl).toBe(
      'https://search.google.com/local/writereview?placeid=ChIJPrintkarrVapi123'
    );
    // Newest review should appear first
    expect(res.snapshot.reviews[0].authorName).toBe('Amit Shah');

    // Fresh cache should avoid extra external API calls on subsequent reads
    fetchMock.mockClear();
    const cachedSnap = await getGoogleReviewsSnapshot({
      DB: mock.db,
      GOOGLE_PLACES_API_KEY: 'test-places-key',
    });
    expect(fetchMock).not.toHaveBeenCalled();
    expect(cachedSnap.reviews).toHaveLength(2);
  });

  it('rejects unrelated Print Fast search matches and extracts Place ID from g.page review URLs', async () => {
    const mock = createMockDb({
      id: 1,
      place_id: 'ChIJOLD_WRONG',
      place_name: 'PRINT FAST',
      rating: 4.8,
      user_rating_count: 38,
      maps_url: 'https://maps.google.com/?cid=5705727389486773880',
      review_url: null,
      reviews_json: '[{"id":"old","authorName":"Old","rating":5,"text":"Wrong shop","publishTime":"2026-10-06"}]',
      synced_at: '2026-12-10T18:52:12Z',
      updated_at: '2026-12-10T18:52:12Z',
    });

    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string) => {
        if (String(url).startsWith('https://g.page/r/')) {
          return new Response('', {
            status: 302,
            headers: { Location: 'https://search.google.com/local/writereview?placeid=ChIJS7c5vYQ-y0kRHUl9HKe6XPk' },
          });
        }
        return new Response(
          JSON.stringify({ places: [{ id: 'ChIJWRONG', displayName: { text: 'PRINT FAST' } }] }),
          { status: 200 }
        );
      })
    );

    const extracted = await resolvePlaceIdFromReviewUrl('https://g.page/r/CR1JfRynulz5EBM/review');
    expect(extracted).toBe('ChIJS7c5vYQ-y0kRHUl9HKe6XPk');

    // Saving new g.page reviewUrl clears stale wrong shop cache & updates placeId automatically
    const saved = await saveGoogleReviewSettings(
      { DB: mock.db },
      { placeId: 'ChIJOLD_WRONG', placeName: 'Printkarr Vapi', reviewUrl: 'https://g.page/r/CR1JfRynulz5EBM/review' }
    );
    expect(saved.placeId).toBe('ChIJS7c5vYQ-y0kRHUl9HKe6XPk');
    expect(saved.reviews).toEqual([]);

    // Text search must never auto-select an unrelated business like PRINT FAST
    const mockBlank = createMockDb();
    const failSync = await syncGoogleReviews(
      { DB: mockBlank.db, GOOGLE_PLACES_API_KEY: 'test-key' },
      { force: true }
    );
    expect(failSync.ok).toBe(false);
  });

  it('serves stale cached reviews without blocking SSR TTFB and refreshes via waitUntil', async () => {
    const staleIso = new Date(Date.now() - 3 * 3600_000).toISOString();
    const mock = createMockDb({
      id: 1,
      place_id: 'ChIJPrintkarrVapi123',
      place_name: 'Printkarr Vapi',
      rating: 4.9,
      user_rating_count: 11,
      maps_url: 'https://maps.google.com/?cid=999',
      review_url: null,
      reviews_json: '[{"id":"r1","authorName":"Karan","rating":5,"text":"Fast Vapi print","publishTime":"2026-12-10T10:00:00Z"}]',
      synced_at: staleIso,
      updated_at: staleIso,
    });

    let releaseFetch!: () => void;
    const slowFetch = vi.fn(
      () =>
        new Promise<Response>((resolve) => {
          releaseFetch = () =>
            resolve(
              new Response(
                JSON.stringify({
                  id: 'ChIJPrintkarrVapi123',
                  displayName: { text: 'Printkarr Vapi' },
                  rating: 5.0,
                  userRatingCount: 12,
                  reviews: [],
                }),
                { status: 200 }
              )
            );
        })
    );
    vi.stubGlobal('fetch', slowFetch);

    const waitUntil = vi.fn();
    const snap = await getGoogleReviewsSnapshot(
      { DB: mock.db, GOOGLE_PLACES_API_KEY: 'test-key' },
      { waitUntil }
    );

    expect(snap.rating).toBe(4.9);
    expect(snap.userRatingCount).toBe(11);
    expect(waitUntil).toHaveBeenCalledTimes(1);
    // Let the background refresh advance past readCacheRow() to the outbound fetch
    await new Promise((r) => setTimeout(r, 10));
    expect(slowFetch).toHaveBeenCalledTimes(1);
    releaseFetch();
    await waitUntil.mock.calls[0][0];
  });
});
