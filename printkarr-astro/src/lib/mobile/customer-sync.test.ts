import { describe, expect, it } from 'vitest';
import {
  buildCustomerCatalogSnapshot,
  hashSyncPayload,
  normalizeIndianPhone10,
} from './customer-sync';

describe('customer mobile real-time sync helpers', () => {
  it('normalizes valid 10-digit Indian mobile numbers and rejects invalid ones', () => {
    expect(normalizeIndianPhone10('+91 98765 43210')).toBe('9876543210');
    expect(normalizeIndianPhone10('9016703180')).toBe('9016703180');
    expect(normalizeIndianPhone10('1234567890')).toBeNull();
    expect(normalizeIndianPhone10('98765')).toBeNull();
  });

  it('produces deterministic hashes for equal payloads and different hashes on change', () => {
    const a = hashSyncPayload({ bw: 3, coupons: ['VAPI10'] });
    const b = hashSyncPayload({ bw: 3, coupons: ['VAPI10'] });
    const c = hashSyncPayload({ bw: 2.5, coupons: ['VAPI10'] });
    expect(a).toBe(b);
    expect(a).not.toBe(c);
  });

  it('builds a complete catalog snapshot gracefully even when DB is unbound', async () => {
    const snap = await buildCustomerCatalogSnapshot(null);
    expect(snap.ok).toBe(true);
    expect(snap.catalogHash.length).toBe(16);
    expect(snap.pricing.glossy).toBe(17);
    expect(snap.bulkTiers.length).toBeGreaterThanOrEqual(5);
    expect(snap.localities.length).toBeGreaterThan(5);
    expect(Array.isArray(snap.coupons)).toBe(true);
    expect(Array.isArray(snap.packs)).toBe(true);
    expect(Array.isArray(snap.shops)).toBe(true);
  });
});
