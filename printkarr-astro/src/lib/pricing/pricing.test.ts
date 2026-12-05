import { describe, expect, it } from 'vitest';
import { calculateDynamicDeliveryFee } from './index';

describe('delivery fee pricing without surge', () => {
  it('charges zero surge fee during previous peak rush hours (11:00 IST & 18:30 IST)', () => {
    const morningPeak = new Date('2026-12-05T11:00:00+05:30');
    const eveningPeak = new Date('2026-12-05T18:30:00+05:30');

    const morningQuote = calculateDynamicDeliveryFee({
      deliveryMode: 'address',
      localityKey: 'chala',
      date: morningPeak,
    });
    const eveningQuote = calculateDynamicDeliveryFee({
      deliveryMode: 'address',
      localityKey: 'chala',
      date: eveningPeak,
    });

    expect(morningQuote.surgeFee).toBe(0);
    expect(morningQuote.lateNightFee).toBe(0);
    expect(morningQuote.totalDeliveryFee).toBe(20);

    expect(eveningQuote.surgeFee).toBe(0);
    expect(eveningQuote.lateNightFee).toBe(0);
    expect(eveningQuote.totalDeliveryFee).toBe(20);
  });

  it('applies ₹30 late-night fee only between 11:30 PM and 6:00 AM IST for delivery', () => {
    const midnight = new Date('2026-12-05T02:00:00+05:30');
    const beforeWindow = new Date('2026-12-05T23:25:00+05:30');

    const nightAddress = calculateDynamicDeliveryFee({
      deliveryMode: 'address',
      localityKey: 'chala',
      date: midnight,
    });
    const nightPickup = calculateDynamicDeliveryFee({
      deliveryMode: 'pickup',
      localityKey: 'chala',
      date: midnight,
    });
    const eveningAddress = calculateDynamicDeliveryFee({
      deliveryMode: 'address',
      localityKey: 'chala',
      date: beforeWindow,
    });

    expect(nightAddress.lateNightFee).toBe(30);
    expect(nightAddress.surgeFee).toBe(0);
    expect(nightAddress.totalDeliveryFee).toBe(50);

    expect(nightPickup.totalDeliveryFee).toBe(0);
    expect(eveningAddress.lateNightFee).toBe(0);
  });
});
