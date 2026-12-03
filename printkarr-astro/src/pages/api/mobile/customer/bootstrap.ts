import type { APIRoute } from 'astro';
import { env as cfEnv } from 'cloudflare:workers';
import { getPricing, type DbEnv } from '../../../../lib/db';
import { BULK_TIERS, CHALA_HUB, LOCALITIES } from '../../../../lib/pricing';

export const prerender = false;

export const GET: APIRoute = async () => {
  const env = cfEnv as unknown as DbEnv;
  const pricing = env?.DB
    ? await getPricing(env).catch(() => ({ bw: 3, color: 6, student_bw: 2, student_color: 4.5 }))
    : { bw: 3, color: 6, student_bw: 2, student_color: 4.5 };

  return new Response(
    JSON.stringify({
      ok: true,
      app: 'in.printkarr.app',
      latestVersion: '1.0.0',
      pricing,
      bulkTiers: BULK_TIERS.map((t) => ({
        min: t.min,
        max: Number.isFinite(t.max) ? t.max : null,
        bwRate: t.bwRate,
        colorRate: t.colorRate,
      })),
      hub: CHALA_HUB,
      localities: Object.values(LOCALITIES),
      bindingFees: {
        none: 0,
        staple: 5,
        spiral: 30,
        wiro: 45,
        hardcover: 120,
      },
      supportPhone: '9016703180',
    }),
    {
      status: 200,
      headers: {
        'Content-Type': 'application/json',
        'Cache-Control': 'public, max-age=120',
      },
    }
  );
};
