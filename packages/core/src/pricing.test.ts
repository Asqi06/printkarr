import { describe, expect, it } from 'vitest';
import {
  calculateCartEstimate,
  calculateDeliveryQuote,
  calculateFilePrice,
  DEFAULT_PRICING_CONFIG,
  getNextSlabSaving,
} from './pricing';
import type { PricingConfig } from './types';

describe('@printkarr/core pricing engine', () => {
  it('calculates progressive bulk slabs and mixed colour pages accurately', () => {
    const mixed = calculateFilePrice(
      {
        draftId: 'd1',
        name: 'project.pdf',
        fileExt: 'pdf',
        pages: 50,
        copies: 1,
        printType: 'mixed',
        colorPages: 10,
        sides: 'double',
        paper: '75gsm',
        binding: 'spiral',
      },
      DEFAULT_PRICING_CONFIG
    );
    // 50 sides -> slab 2 (₹2.50 B&W, ₹5.00 Colour): 40*2.5 + 10*5 = 150 + ₹30 spiral = ₹180
    expect(mixed.printCost).toBe(150);
    expect(mixed.bindingCost).toBe(30);
    expect(mixed.lineTotal).toBe(180);
    expect(mixed.bulkDiscount).toBe(30);
  });

  it('does not hardcode an unconfirmed delivery fee when server config has confirmed=false', () => {
    const q = calculateDeliveryQuote({
      mode: 'address',
      distanceKm: 3,
      subtotal: 90,
      config: DEFAULT_PRICING_CONFIG.delivery,
    });
    expect(q.confirmed).toBe(false);
    expect(q.deliveryFee).toBeNull();
    expect(q.totalDeliveryFee).toBeNull();
    expect(q.freeDeliveryEnabled).toBe(false);
  });

  it('applies admin-confirmed delivery formula and optional free-delivery threshold', () => {
    const confirmedConfig: PricingConfig = {
      ...DEFAULT_PRICING_CONFIG,
      delivery: {
        ...DEFAULT_PRICING_CONFIG.delivery,
        confirmed: true,
        baseFee: 20,
        baseKm: 2,
        perExtraKm: 6,
        lateNightFee: 30,
        freeDeliveryEnabled: true,
        freeDeliveryThreshold: 149,
      },
    };
    const dayTime = new Date('2026-12-17T14:00:00+05:30');
    const below = calculateCartEstimate({
      cart: {
        files: [],
        products: [
          { id: 'p1', slug: 'aarti', name: 'Aarti', price: 79, mrp: 99, qty: 1, language: 'Hindi', image: '' },
        ],
      },
      config: confirmedConfig,
      deliveryMode: 'address',
      distanceKm: 4,
      now: dayTime,
    });
    // 4km = 20 + 2*6 = 32
    expect(below.delivery.deliveryFee).toBe(32);
    expect(below.delivery.freeDeliveryRemaining).toBe(70);
    expect(below.payableTotal).toBe(111);

    const above = calculateCartEstimate({
      cart: {
        files: [],
        products: [
          { id: 'p1', slug: 'aarti', name: 'Aarti', price: 79, mrp: 99, qty: 2, language: 'Hindi', image: '' },
        ],
      },
      config: confirmedConfig,
      deliveryMode: 'address',
      distanceKm: 4,
      now: dayTime,
    });
    expect(above.delivery.freeDeliveryApplied).toBe(true);
    expect(above.delivery.deliveryFee).toBe(0);
    expect(above.payableTotal).toBe(158);
  });

  it('computes honest next bulk slab savings nudge', () => {
    const nudge = getNextSlabSaving(42, DEFAULT_PRICING_CONFIG.slabs);
    expect(nudge).not.toBeNull();
    expect(nudge?.sidesNeeded).toBe(8);
    expect(nudge?.nextBwRate).toBe(2.5);
  });
});
