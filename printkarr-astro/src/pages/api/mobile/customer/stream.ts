import type { APIRoute } from 'astro';
import { env as cfEnv } from 'cloudflare:workers';
import type { DbEnv } from '../../../../lib/db';
import type { GoogleReviewsEnv } from '../../../../lib/google-reviews';
import {
  MOBILE_CORS_HEADERS,
  buildCustomerCatalogSnapshot,
  fetchCustomerOrdersList,
  fetchCustomerWalletSnapshot,
  mobileJsonResponse,
  mobileOptionsResponse,
  normalizeIndianPhone10,
} from '../../../../lib/mobile/customer-sync';

export const prerender = false;

export const OPTIONS: APIRoute = async () => mobileOptionsResponse();

const STREAM_TICK_MS = 2000;
const MAX_TICKS = 12; // ~24s per connection before clean client reconnect

function formatSseEvent(event: string, data: unknown): string {
  return `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
}

export const GET: APIRoute = async ({ request, url }) => {
  const env = cfEnv as unknown as DbEnv & GoogleReviewsEnv;
  if (!env?.DB) {
    return mobileJsonResponse({ error: 'Database unavailable' }, 503);
  }

  const phone = normalizeIndianPhone10(url.searchParams.get('phone') || '');
  const orderQuery = (url.searchParams.get('q') || url.searchParams.get('orderId') || phone || '').trim();
  let lastCatalogHash = (url.searchParams.get('catalogHash') || '').trim();
  let lastOrdersHash = (url.searchParams.get('ordersHash') || '').trim();
  let lastWalletHash = (url.searchParams.get('walletHash') || '').trim();

  const encoder = new TextEncoder();
  let aborted = false;
  request.signal.addEventListener('abort', () => {
    aborted = true;
  });

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (chunk: string) => {
        if (aborted) return;
        try {
          controller.enqueue(encoder.encode(chunk));
        } catch {
          aborted = true;
        }
      };

      const pushDelta = async (forceInitial = false) => {
        const [catalog, ordersRes, walletRes] = await Promise.all([
          buildCustomerCatalogSnapshot(env),
          orderQuery ? fetchCustomerOrdersList(env, orderQuery) : Promise.resolve(null),
          phone ? fetchCustomerWalletSnapshot(env, phone) : Promise.resolve(null),
        ]);

        if (catalog.catalogHash !== lastCatalogHash || forceInitial) {
          lastCatalogHash = catalog.catalogHash;
          send(formatSseEvent('catalog_updated', catalog));
        }

        if (ordersRes && (ordersRes.ordersHash !== lastOrdersHash || forceInitial)) {
          lastOrdersHash = ordersRes.ordersHash;
          send(
            formatSseEvent('orders_updated', {
              serverTime: new Date().toISOString(),
              ordersHash: ordersRes.ordersHash,
              orders: ordersRes.orders,
            })
          );
        }

        if (walletRes && (walletRes.walletHash !== lastWalletHash || forceInitial)) {
          lastWalletHash = walletRes.walletHash;
          send(
            formatSseEvent('wallet_updated', {
              serverTime: new Date().toISOString(),
              ...walletRes,
            })
          );
        }
      };

      try {
        send('retry: 2000\n\n');
        send(
          formatSseEvent('sync_hello', {
            mode: 'sse',
            serverTime: new Date().toISOString(),
            intervalMs: STREAM_TICK_MS,
          })
        );

        await pushDelta(true);

        for (let tick = 0; tick < MAX_TICKS && !aborted; tick++) {
          await new Promise((resolve) => setTimeout(resolve, STREAM_TICK_MS));
          if (aborted) break;
          await pushDelta(false);
          if (tick % 3 === 2) {
            send(
              formatSseEvent('heartbeat', {
                serverTime: new Date().toISOString(),
              })
            );
          }
        }

        if (!aborted) {
          send(
            formatSseEvent('reconnect', {
              reason: 'window_refresh',
              serverTime: new Date().toISOString(),
            })
          );
          controller.close();
        }
      } catch (err) {
        if (!aborted) {
          send(formatSseEvent('sync_error', { error: 'Stream interrupted' }));
          try {
            controller.close();
          } catch {}
        }
      }
    },
    cancel() {
      aborted = true;
    },
  });

  return new Response(stream, {
    status: 200,
    headers: {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
      'X-Accel-Buffering': 'no',
      ...MOBILE_CORS_HEADERS,
    },
  });
};
