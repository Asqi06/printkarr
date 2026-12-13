import type { APIRoute } from 'astro';
import { env as cfEnv } from 'cloudflare:workers';
import type { DbEnv } from '../../../../lib/db';
import type { GoogleReviewsEnv } from '../../../../lib/google-reviews';
import {
  buildCustomerCatalogSnapshot,
  mobileJsonResponse,
  mobileOptionsResponse,
} from '../../../../lib/mobile/customer-sync';

export const prerender = false;

export const OPTIONS: APIRoute = async () => mobileOptionsResponse();

export const GET: APIRoute = async () => {
  const env = cfEnv as unknown as DbEnv & GoogleReviewsEnv;
  const payload = await buildCustomerCatalogSnapshot(env);

  return mobileJsonResponse(payload, 200, {
    'Cache-Control': 'public, max-age=10',
  });
};
