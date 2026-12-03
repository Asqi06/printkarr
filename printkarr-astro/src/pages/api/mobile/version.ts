import type { APIRoute } from 'astro';

export const prerender = false;

export const GET: APIRoute = async () => {
  return new Response(
    JSON.stringify({
      ok: true,
      app: 'in.printkarr.partner',
      latestVersion: '1.0.0',
      minVersion: '1.0.0',
      apkUrl: 'https://printkarr.in/download/partner.apk',
      notes: 'Initial PrintKarr Partner release (Admin, Shop Counter & Rider modes).',
    }),
    {
      status: 200,
      headers: {
        'Content-Type': 'application/json',
        'Cache-Control': 'public, max-age=300',
      },
    }
  );
};
