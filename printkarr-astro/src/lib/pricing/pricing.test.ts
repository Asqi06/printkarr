import { describe, expect, it } from 'vitest';
import { calculateDynamicDeliveryFee, calculatePrintPrice, DEFAULT_PRINT_OFFERS } from './index';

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
