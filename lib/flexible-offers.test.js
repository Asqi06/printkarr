import { test } from 'node:test';
import assert from 'node:assert/strict';
import { printPricing, validatePrintOffer, describePrintOffer, offerActive } from '../public/print-pricing.js';
import { blankDb } from './db.js';
import { campaignConfig, validateCampaign, topupTerms, applyTopup, effectivePricing, walletPrintPerks, consumePrintPerks, restorePrintPerks, walletOf } from './campus.js';
import { cartFor, addPrint, cartItems, createPurchase, checkPurchase, confirmPurchase, cancelPurchase } from './store.js';

const DAY = 864e5;

test('flexible print rules support per-side rate, Buy X Get Y Free, bundles, caps, and validation', () => {
  const base = { bw: 2, color: 4, studentBw: 2, studentColor: 4 };

  const rateOffer = validatePrintOffer({ id: 'bw-1', name: 'B&W Rs 1', enabled: true, mode: 'rate', type: 'bw', rate: 1 });
  assert.equal(describePrintOffer(rateOffer), 'B&W ₹1 / side');
  for (const sides of [1, 2, 3, 10, 99]) {
    assert.equal(printPricing({ bw: sides, color: 0 }, { ...base, printOffers: [rateOffer] }).subtotal, sides);
  }
  assert.equal(printPricing({ bw: 10, color: 2 }, { ...base, printOffers: [rateOffer] }).subtotal, 18);
  assert.equal(printPricing({ bw: 10, color: 0 }, { ...base, bw: 0.5, printOffers: [rateOffer] }).subtotal, 5, 'never raises cheaper base');

  const cappedRate = validatePrintOffer({ id: 'bw-cap', name: 'Cap 5', enabled: true, mode: 'rate', type: 'bw', rate: 1, maxSides: 5 });
  assert.equal(printPricing({ bw: 8, color: 0 }, { ...base, printOffers: [cappedRate] }).subtotal, 11, '5 at ₹1 + 3 at ₹2 = ₹11');

  const bogo = validatePrintOffer({ id: 'bogo-bw', name: 'BOGO B&W', enabled: true, mode: 'bogo', type: 'bw', buy: 1, free: 1, repeat: true });
  assert.equal(describePrintOffer(bogo), 'Buy 1 Get 1 Free on B&W sides');
  for (const [sides, expected] of [[1, 2], [2, 2], [3, 4], [4, 4], [5, 6]]) {
    assert.equal(printPricing({ bw: sides, color: 0 }, { ...base, printOffers: [bogo] }).subtotal, expected);
  }

  const b2g1 = validatePrintOffer({ id: 'b2g1', name: 'Buy 2 Get 1 Color', enabled: true, mode: 'bogo', type: 'color', buy: 2, free: 1, repeat: true });
  for (const [sides, expected] of [[1, 4], [2, 8], [3, 8], [4, 12], [6, 16]]) {
    assert.equal(printPricing({ bw: 0, color: sides }, { ...base, printOffers: [b2g1] }).subtotal, expected);
  }

  const onceBogo = validatePrintOffer({ id: 'bogo-once', name: 'Once BOGO', enabled: true, mode: 'bogo', type: 'bw', buy: 1, free: 1, repeat: false });
  assert.equal(printPricing({ bw: 4, color: 0 }, { ...base, printOffers: [onceBogo] }).subtotal, 6, '1 free side total = 3 paid');

  assert.throws(() => validatePrintOffer({ id: 'bad1', name: 'Bad', enabled: true, mode: 'rate', type: 'bw', rate: -1 }));
  assert.throws(() => validatePrintOffer({ id: 'bad2', name: 'Bad', enabled: true, mode: 'bogo', type: 'bw', buy: 0, free: 1, repeat: true }));
  assert.throws(() => validatePrintOffer({ id: 'bad3', name: 'Bad', enabled: true, mode: 'rate', type: 'bw', rate: 1, maxSides: -5 }));

  const p1g1At3 = validatePrintOffer({
    id: 'dec-bogo-bw',
    name: 'Print 1 Get 1 Free (B&W)',
    enabled: true,
    mode: 'bundle',
    type: 'bw',
    sides: 2,
    price: 3,
    repeat: true,
    startsOn: '2026-12-15',
    endsOn: '2026-12-20'
  });
  for (const [sides, expected] of [[1, 2], [2, 3], [3, 5], [4, 6], [10, 15], [100, 150]]) {
    assert.equal(printPricing({ bw: sides, color: 0 }, { ...base, printOffers: [p1g1At3] }).subtotal, expected);
  }
  assert.equal(offerActive(p1g1At3, Date.parse('2026-12-20T18:29:00Z')), true, 'active on Dec 20 IST');
  assert.equal(offerActive(p1g1At3, Date.parse('2026-12-20T18:30:00Z')), false, 'ends after Dec 20 IST');
});

test('₹99 wallet top-up offer unlocks ₹1/side B&W only for topped-up customers until Dec 20 and preserves benefitDays', () => {
  const db = blankDb();
  db.users = [{ id: 'U1', role: 'customer', name: 'Ankit', phone: '+91 9876543210' }, { id: 'U2', role: 'customer', name: 'Riya', phone: '+91 9876543211' }];
  const cfg = campaignConfig(db);
  cfg.wallets.unshift({
    id: 'dec-bw-99',
    name: 'B&W ₹1 / side · Buy 1 Get 1 Free',
    amount: 99,
    bonus: 0,
    enabled: true,
    firstOnly: false,
    startsOn: '2026-12-15',
    endsOn: '2026-12-20',
    validityDays: 0,
    printOffer: { mode: 'rate', type: 'bw', rate: 1, maxSides: 0, benefitDays: 30, tagline: 'Buy 1 Get 1 Free · B&W ₹1/side' }
  });
  validateCampaign(cfg);

  const dec18 = Date.parse('2026-12-18T10:00:00Z');
  const dec20LateIst = Date.parse('2026-12-20T18:29:00Z'); // 23:59 IST on Dec 20
  const dec21EarlyIst = Date.parse('2026-12-20T18:30:00Z'); // 00:00 IST on Dec 21

  assert.equal(offerActive(cfg.wallets[0], dec18), true);
  assert.equal(offerActive(cfg.wallets[0], dec20LateIst), true);
  assert.equal(offerActive(cfg.wallets[0], dec21EarlyIst), false);

  // Without topping up, U2 still pays regular ₹2/side.
  assert.equal(printPricing({ bw: 15, color: 0 }, effectivePricing(db, 'U2', dec18)).subtotal, 30);

  // U1 tops up ₹99 (even without explicit offerId, dec-bw-99 is selected over trial).
  const terms = topupTerms(db, 'U1', 99);
  assert.equal(terms.offerId, 'dec-bw-99');
  assert.equal(terms.printOffer.rate, 1);

  applyTopup(db, 'U1', terms, 'Top-up', 'pay-dec-1', dec18);
  assert.equal(walletOf(db, 'U1', dec18).balance, 99);
  assert.equal(walletPrintPerks(db, 'U1', dec18).length, 1);

  // U1 gets ₹1/side B&W even after Dec 20 during the 30-day benefit window.
  assert.equal(printPricing({ bw: 15, color: 0 }, effectivePricing(db, 'U1', dec18)).subtotal, 15);
  assert.equal(printPricing({ bw: 99, color: 0 }, effectivePricing(db, 'U1', dec21EarlyIst)).subtotal, 99);
  // U2 still pays ₹2/side.
  assert.equal(printPricing({ bw: 15, color: 0 }, effectivePricing(db, 'U2', dec21EarlyIst)).subtotal, 30);

  // After 30 days, U1's perk expires.
  assert.equal(printPricing({ bw: 15, color: 0 }, effectivePricing(db, 'U1', dec18 + 31 * DAY)).subtotal, 30);
});

test('capped wallet print perks track usage on confirm, restore on cancel, and reprice open purchases after top-up', () => {
  const db = blankDb();
  db.users = [{ id: 'U1', role: 'customer', name: 'Test', phone: '+91 9876543210' }];
  db.addresses = [{ id: 'A1', customerId: 'U1', label: 'Home', address: 'Chala, Vapi', area: 'Vapi', pin: '396191', phone: '+91 9876543210', lat: 20.3897, lng: 72.8899, isDefault: true }];
  const cfg = campaignConfig(db);
  cfg.firstPrint.enabled = false;
  cfg.wallets.unshift({
    id: 'cap-99',
    name: 'Cap 20 B&W',
    amount: 99,
    bonus: 0,
    enabled: true,
    firstOnly: false,
    validityDays: 0,
    printOffer: { mode: 'rate', type: 'bw', rate: 1, maxSides: 20, benefitDays: 30 }
  });

  // Create unpaid order + open purchase BEFORE top-up (at ₹2/side = ₹20 for 10 sides).
  db.orders.push({
    id: 'PK-1', customerId: 'U1', pricingVersion: 1, status: 'CREATED', paymentStatus: 'pending',
    pages: 10, copies: 1, printType: 'bw', sides: 'single', binding: 'none', document: 'notes.pdf',
    subtotal: 20, history: []
  });
  const cart = cartFor(db, 'U1');
  addPrint(db, 'U1', 'PK-1');
  const p = createPurchase(db, cart, 'U1', { addressId: 'A1', deliverySlot: 'express' }, () => ({ ok: true, discount: 0 }));
  assert.equal(p.subtotal, 20);

  // Top up ₹99 -> open purchase automatically reprices to ₹10 on checkPurchase!
  applyTopup(db, 'U1', topupTerms(db, 'U1', 99, 'cap-99'), 'Top-up', 'pay-1');
  checkPurchase(db, p, () => ({ ok: true, discount: 0 }));
  assert.equal(p.subtotal, 10);
  assert.equal(p.total, 10);

  // Confirm purchase -> consumes 10 of 20 capped sides.
  confirmPurchase(db, p, 'wallet', null, () => ({ ok: true, discount: 0 }));
  assert.equal(walletPrintPerks(db, 'U1')[0].usedSides, 10);
  assert.equal(printPricing({ bw: 15, color: 0 }, effectivePricing(db, 'U1')).subtotal, 20, '10 sides at ₹1 + 5 at ₹2 = ₹20');

  // Cancel & refund -> restores the 10 consumed sides.
  cancelPurchase(db, p, 'U1');
  assert.equal(walletPrintPerks(db, 'U1')[0].usedSides, 0);
  assert.equal(printPricing({ bw: 15, color: 0 }, effectivePricing(db, 'U1')).subtotal, 15);
});
