import { describe, it, expect } from 'vitest';
import {
  toPaise,
  fromPaise,
  formatINR,
  isValidIndianPin,
  lookupPinRegion,
  validateIndianPhone,
  isValidGstin,
  calculateGstBreakdown,
  validateCouponForCart,
  canTransitionOrderStatus,
  isVerifiedBuyer,
  verifyUploadMagicBytes,
  isValidContactPhone,
  isSpamOrHtmlProbe,
} from './index';

describe('Indian compliance & e-commerce utilities', () => {
  it('avoids floating point drift with paise arithmetic and formats en-IN currency', () => {
    expect(fromPaise(toPaise(19.99) * 3)).toBe(59.97);
    expect(formatINR(124999)).toBe('₹1,24,999');
    expect(formatINR(148.5)).toBe('₹148.50');
  });

  it('validates Indian PIN codes, phones, and 15-digit GSTINs', () => {
    expect(isValidIndianPin('396191')).toBe(true);
    expect(isValidIndianPin('096191')).toBe(false);
    expect(lookupPinRegion('396191')).toMatchObject({ valid: true, city: 'Vapi', stateCode: '24', serviceable: true });
    expect(lookupPinRegion('396210')).toMatchObject({ valid: true, city: 'Nani Daman', stateCode: '26', serviceable: true });

    expect(validateIndianPhone('+91 90167 03180')).toEqual({ valid: true, normalized: '+919016703180' });
    expect(validateIndianPhone('1234567890')).toEqual({ valid: false });

    expect(isValidGstin('24ABCDE1234F1Z5')).toBe(true);
    expect(isValidGstin('INVALID123')).toBe(false);
  });

  it('splits GST into CGST/SGST for Gujarat and IGST for inter-state Daman', () => {
    const intra = calculateGstBreakdown(118, '24');
    expect(intra.taxableValue).toBe(100);
    expect(intra.cgst).toBe(9);
    expect(intra.sgst).toBe(9);
    expect(intra.igst).toBe(0);

    const inter = calculateGstBreakdown(118, '26');
    expect(inter.taxableValue).toBe(100);
    expect(inter.cgst).toBe(0);
    expect(inter.sgst).toBe(0);
    expect(inter.igst).toBe(18);
  });

  it('enforces coupon expiry in IST, min order threshold, order state machine, verified buyer, and magic bytes', () => {
    const now = new Date('2026-11-26T10:00:00Z');
    const coupon = { code: 'SAVE10', type: 'percent' as const, value: 10, min_order: 100, expiry: '2026-12-31', active: true };
    expect(validateCouponForCart(coupon, 50, now).valid).toBe(false);
    expect(validateCouponForCart(coupon, 200, now)).toEqual({ valid: true, discount: 20 });
    expect(validateCouponForCart({ ...coupon, expiry: '2026-11-01' }, 200, now).valid).toBe(false);

    expect(canTransitionOrderStatus('CANCELLED', 'DELIVERED')).toBe(false);
    expect(canTransitionOrderStatus('REFUNDED', 'DELIVERED')).toBe(false);
    expect(canTransitionOrderStatus('OUT_FOR_DELIVERY', 'DELIVERED')).toBe(true);

    expect(isVerifiedBuyer({ customer_id: 'u1', status: 'DELIVERED' }, 'u1')).toBe(true);
    expect(isVerifiedBuyer({ customer_id: 'u1', status: 'CANCELLED' }, 'u1')).toBe(false);
    expect(isVerifiedBuyer({ customer_id: 'u2', status: 'DELIVERED' }, 'u1')).toBe(false);

    expect(verifyUploadMagicBytes(new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d]), 'application/pdf')).toBe(true);
    expect(verifyUploadMagicBytes(new Uint8Array([0x3c, 0x73, 0x76, 0x67]), 'application/pdf')).toBe(false);
  });

  it('blocks HTML injection probes, spam URLs, and invalid bot phone numbers while allowing genuine enquiries', () => {
    expect(isValidContactPhone('+91 90167 03180')).toBe(true);
    expect(isValidContactPhone('02602401234')).toBe(true);
    expect(isValidContactPhone('290335542766')).toBe(false);

    expect(
      isSpamOrHtmlProbe({
        topic: 'GENERAL QUESTION',
        name: '*** <a href="https://myxa.cc/">SCAM SERVICE 24/7</a> *** hs=fa86fba9c43e4c461d2195c5978f0ca6* xxx*',
        email: '2ry-e95v0d4d2y@merepost.com',
        message: 'ueeolk',
      })
    ).toBe(true);

    expect(
      isSpamOrHtmlProbe({
        topic: 'GENERAL QUESTION',
        name: '*** SCAM SERVICE 24/7: https://myxa.cc/ ***',
        email: 'bot@example.com',
        message: 'hello',
      })
    ).toBe(true);

    expect(
      isSpamOrHtmlProbe({
        topic: 'BROCHURES PRINTING QUOTE (CALL / WHATSAPP)',
        name: 'Anirudh Patel',
        email: 'anirudh@gmail.com',
        message: 'Need 500 tri-fold brochures delivered in Vapi GIDC tomorrow.',
      })
    ).toBe(false);
  });
});
