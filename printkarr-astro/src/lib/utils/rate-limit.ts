import type { KVNamespace } from '@cloudflare/workers-types';

export interface RateLimitConfig {
  max: number;
  windowMs: number;
}

// ponytail: in-memory per-isolate sliding window avoids Cloudflare KV's 1,000 puts/day free-tier ceiling.
// Upgrade path if multi-POP strict enforcement is ever needed: Cloudflare WAF Rate Limiting Rules or a Durable Object.
const MAX_KEYS = 2000;
const buckets = new Map<string, { timestamps: number[]; expiresAt: number }>();

function pruneIfNeeded(now: number) {
  if (buckets.size < MAX_KEYS) return;
  for (const [k, v] of buckets) {
    if (v.expiresAt <= now) buckets.delete(k);
  }
  // If still full, drop oldest inserted entries
  while (buckets.size >= MAX_KEYS) {
    const oldestKey = buckets.keys().next().value;
    if (oldestKey === undefined) break;
    buckets.delete(oldestKey);
  }
}

export async function rateLimit(
  key: string,
  config: RateLimitConfig,
  _env?: { RATE_LIMIT?: KVNamespace }
): Promise<boolean> {
  const now = Date.now();
  const windowStart = now - config.windowMs;
  const entry = buckets.get(key);
  const requests = entry ? entry.timestamps.filter((ts) => ts > windowStart) : [];

  if (requests.length >= config.max) {
    buckets.set(key, { timestamps: requests, expiresAt: now + config.windowMs });
    return false;
  }

  pruneIfNeeded(now);
  requests.push(now);
  buckets.set(key, { timestamps: requests, expiresAt: now + config.windowMs });
  return true;
}

export async function getRateLimitInfo(
  key: string,
  config: RateLimitConfig,
  _env?: { RATE_LIMIT?: KVNamespace }
): Promise<{ remaining: number; reset: number; limited: boolean }> {
  const now = Date.now();
  const windowStart = now - config.windowMs;
  const entry = buckets.get(key);
  const requests = entry ? entry.timestamps.filter((ts) => ts > windowStart) : [];

  return {
    remaining: Math.max(0, config.max - requests.length),
    reset: Math.ceil((now + config.windowMs) / 1000),
    limited: requests.length >= config.max,
  };
}
