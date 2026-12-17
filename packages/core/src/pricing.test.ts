import { describe, expect, it } from 'vitest';
import {
  calculateAppCouponDiscount,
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
    expect(mixed.printCost).toBe(150);
    expect(mixed.bindingCost).toBe(30);
    expect(mixed.lineTotal).toBe(180);
    expect(mixed.bulkDiscount).toBe(30);
  });

  it('applies exact backend delivery formula, ₹149 free delivery, and ₹30 IST late-night fee', () => {
    const dayTime = new Date('2026-12-17T14:00:00+05:30');
    const nightTime = new Date('2026-12-17T23:45:00+05:30');

    const dayQuote = calculateDeliveryQuote({
      mode: 'address',
      distanceKm: 4,
      subtotal: 79,
      config: DEFAULT_PRICING_CONFIG.delivery,
      now: dayTime,
    });
    // 4km = ₹20 base (<=2km) + 2*₹6 = ₹32
    expect(dayQuote.confirmed).toBe(true);
    expect(dayQuote.deliveryFee).toBe(32);
    expect(dayQuote.lateNightFee).toBe(0);
    expect(dayQuote.freeDeliveryRemaining).toBe(70);

    const nightQuote = calculateDeliveryQuote({
      mode: 'address',
      distanceKm: 4,
      subtotal: 79,
      config: DEFAULT_PRICING_CONFIG.delivery,
      now: nightTime,
    });
    expect(nightQuote.deliveryFee).toBe(32);
    expect(nightQuote.lateNightFee).toBe(30);
    expect(nightQuote.totalDeliveryFee).toBe(62);

    const freeAbove149 = calculateDeliveryQuote({
      mode: 'address',
      distanceKm: 4,
      subtotal: 158,
      config: DEFAULT_PRICING_CONFIG.delivery,
      now: dayTime,
    });
    expect(freeAbove149.freeDeliveryApplied).toBe(true);
    expect(freeAbove149.deliveryFee).toBe(0);
  });

  it('supports unconfirmed mode when server explicitly disables delivery formula', () => {
    const disabledConfig: PricingConfig = {
      ...DEFAULT_PRICING_CONFIG,
      delivery: { ...DEFAULT_PRICING_CONFIG.delivery, confirmed: false },
    };
    const q = calculateDeliveryQuote({
      mode: 'address',
      distanceKm: 3,
      subtotal: 90,
      config: disabledConfig.delivery,
    });
    expect(q.confirmed).toBe(false);
    expect(q.deliveryFee).toBeNull();
  });

  it('computes honest next bulk slab savings and APP10 coupon discount', () => {
    const nudge = getNextSlabSaving(42, DEFAULT_PRICING_CONFIG.slabs);
    expect(nudge?.sidesNeeded).toBe(8);
    expect(nudge?.nextBwRate).toBe(2.5);

    const app10 = calculateAppCouponDiscount(120, 'APP10');
    expect(app10.discount).toBe(12);
    const app10Cap = calculateAppCouponDiscount(500, 'APP10');
    expect(app10Cap.discount).toBe(30);
  });
});
