import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  calculateDynamicDeliveryFee,
  calculatePaperSurchargePaise,
  calculatePrintPrice,
  DEFAULT_PRINT_OFFERS,
  FREE_DELIVERY_THRESHOLD,
} from './index';
import { fromPaise, toPaise } from '../compliance';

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

  it('prices Same-Day batched delivery at minimal flat ₹15 in Vapi and ₹25 in Daman with zero late-night fee', () => {
    const midnight = new Date('2026-12-05T02:00:00+05:30');
    const vapiSameDay = calculateDynamicDeliveryFee({
      deliveryMode: 'same_day',
      localityKey: 'gidc_ph1_2',
      date: midnight,
    });
    const damanSameDay = calculateDynamicDeliveryFee({
      deliveryMode: 'same_day',
      localityKey: 'daman_nani',
      date: midnight,
    });

    expect(vapiSameDay.totalDeliveryFee).toBe(15);
    expect(vapiSameDay.lateNightFee).toBe(0);
    expect(damanSameDay.totalDeliveryFee).toBe(25);
    expect(damanSameDay.lateNightFee).toBe(0);
  });

  it('unlocks free base delivery when subtotal reaches ₹149 (PRD §10 & §19)', () => {
    const afternoon = new Date('2026-12-05T14:00:00+05:30');
    const below = calculateDynamicDeliveryFee({
      deliveryMode: 'address',
      localityKey: 'gunjan',
      date: afternoon,
      subtotal: 120,
    });
    const reached = calculateDynamicDeliveryFee({
      deliveryMode: 'address',
      localityKey: 'gunjan',
      date: afternoon,
      subtotal: 149,
    });

    expect(below.freeDeliveryApplied).toBe(false);
    expect(below.totalDeliveryFee).toBeGreaterThan(0);
    expect(reached.freeDeliveryApplied).toBe(true);
    expect(reached.baseDeliveryFee).toBe(0);
    expect(reached.totalDeliveryFee).toBe(0);
  });
});

describe('Dec 20 B&W Print 1 Get 1 Free offer', () => {
  const pricing = { bw: 3, color: 6, student_bw: 2, student_color: 4.5, print_offers: DEFAULT_PRINT_OFFERS };

  it('prints 2 B&W sides for ₹3 and 3 B&W sides for ₹6 until 2026-12-20 without wallet recharge', () => {
    const one = calculatePrintPrice(1, 0, 1, pricing, false, pricing.print_offers, 0, '2026-12-16');
    const two = calculatePrintPrice(2, 0, 1, pricing, false, pricing.print_offers, 0, '2026-12-20');
    const three = calculatePrintPrice(3, 0, 1, pricing, false, pricing.print_offers, 0, '2026-12-20');
    const colorTwo = calculatePrintPrice(0, 2, 1, pricing, false, pricing.print_offers, 0, '2026-12-20');

    expect(one.subtotal).toBe(3);
    expect(two.subtotal).toBe(3);
    expect(two.appliedOffer?.id).toBe('dec-bogo-bw');
    expect(three.subtotal).toBe(6);
    expect(colorTwo.subtotal).toBe(12);
  });

  it('expires automatically on 2026-12-21', () => {
    const afterExpiry = calculatePrintPrice(2, 0, 1, pricing, false, pricing.print_offers, 0, '2026-12-21');
    expect(afterExpiry.subtotal).toBe(6);
    expect(afterExpiry.appliedOffer).toBeNull();
  });
});

describe('Part A billing parity: 100 GSM surcharge & free delivery above ₹149', () => {
  const pricing = { bw: 3, color: 6, student_bw: 2, student_color: 4.5, print_offers: [] };
  const daytime = new Date('2026-12-26T14:00:00+05:30');
  const night = new Date('2026-12-26T01:00:00+05:30');

  it('charges ₹0.50/side for 100 GSM and ₹0 for 75 GSM across both checkouts', () => {
    expect(calculatePaperSurchargePaise('75gsm', 20)).toBe(0);
    expect(calculatePaperSurchargePaise('100gsm', 20)).toBe(1000); // ₹10.00
    expect(calculatePaperSurchargePaise('100gsm', 1)).toBe(50); // ₹0.50

    // Same basket through both checkout formulas: 10 B&W pages, 2 copies, 100gsm, address in gunjan
    const quote = calculatePrintPrice(10, 0, 2, pricing, false);
    const paperPaise = calculatePaperSurchargePaise('100gsm', 20);
    const subtotal = fromPaise(toPaise(quote.subtotal) + paperPaise);
    const delivery = calculateDynamicDeliveryFee({ deliveryMode: 'address', localityKey: 'gunjan', date: daytime, subtotal });
    expect(subtotal).toBe(70); // 20 * 3 + 20 * 0.50 = 70
    expect(delivery.totalDeliveryFee).toBe(25);
    expect(subtotal + delivery.totalDeliveryFee).toBe(95);

    const orderCreateSrc = readFileSync(resolve(process.cwd(), 'src/pages/api/order/create.ts'), 'utf8');
    const cartCheckoutSrc = readFileSync(resolve(process.cwd(), 'src/pages/api/cart/checkout.ts'), 'utf8');
    expect(orderCreateSrc).toContain('calculatePaperSurchargePaise(');
    expect(cartCheckoutSrc).toContain('calculatePaperSurchargePaise(');
    expect(orderCreateSrc).toContain('subtotal: deliverySubtotal');
    expect(cartCheckoutSrc).toContain('subtotal: afterDiscountSubtotal');
  });

  it('applies free delivery threshold accurately at subtotals 148, 149, and 150 across all modes and night orders', () => {
    expect(FREE_DELIVERY_THRESHOLD).toBe(149);

    for (const [sub, expectedFree] of [[148, false], [149, true], [150, true]] as const) {
      const addr = calculateDynamicDeliveryFee({ deliveryMode: 'address', localityKey: 'gunjan', date: daytime, subtotal: sub });
      const exp = calculateDynamicDeliveryFee({ deliveryMode: 'express', localityKey: 'gunjan', date: daytime, subtotal: sub });
      const pickup = calculateDynamicDeliveryFee({ deliveryMode: 'pickup', localityKey: 'gunjan', date: daytime, subtotal: sub });
      const addrNight = calculateDynamicDeliveryFee({ deliveryMode: 'address', localityKey: 'gunjan', date: night, subtotal: sub });

      expect(addr.freeDeliveryApplied).toBe(expectedFree);
      expect(addr.totalDeliveryFee).toBe(expectedFree ? 0 : 25);
      expect(exp.totalDeliveryFee).toBe(expectedFree ? 0 : 50); // 25 base + 25 express waived at >=149
      expect(pickup.totalDeliveryFee).toBe(0);
      expect(addrNight.lateNightFee).toBe(30);
      expect(addrNight.totalDeliveryFee).toBe(expectedFree ? 30 : 55);
    }

    const nightPickup = calculateDynamicDeliveryFee({ deliveryMode: 'pickup', localityKey: 'chala', date: night, subtotal: 50 });
    expect(nightPickup.totalDeliveryFee).toBe(0);
  });
});
