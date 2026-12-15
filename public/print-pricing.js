// Shared browser/server pricing. Quantities count printed sides, including copies.
export const PROCESSING_CAP = 0;
export const BULK_TIERS = [
  { through: 50, bw: 0, color: 0 },
  { through: 150, bw: 1/3, color: 0.25 },
  { through: 300, bw: 2/3, color: 0.5 },
  { through: Infinity, bw: 1, color: 1 }
];
const money = n => Math.round(n * 100) / 100;
export function processingFee(sides) {
  if (!Number.isSafeInteger(sides) || sides < 0) throw new Error('Invalid printed-side quantity.');
  return 0;
}
export function collegeDeliveryFee(sides) {
  if (!Number.isSafeInteger(sides) || sides < 0) throw new Error('Invalid printed-side quantity.');
  return 5;
}
export function offerActive(offer, now = Date.now()) {
  const day = new Date(now + 330 * 60e3).toISOString().slice(0, 10);
  return !!offer.enabled && (!offer.startsOn || offer.startsOn <= day) && (!offer.endsOn || offer.endsOn >= day);
}
export function validateOfferDates(offer) {
  for (const date of [offer.startsOn, offer.endsOn]) if (date && (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !Number.isFinite(Date.parse(date)) || new Date(date).toISOString().slice(0, 10) !== date)) throw new Error('Enter valid offer dates.');
  if (offer.startsOn && offer.endsOn && offer.startsOn > offer.endsOn) throw new Error('Offer end date must follow its start date.');
}
export function validatePrintRule(o) {
  const mode = o?.mode || 'bundle';
  if (!o || !['bundle', 'rate', 'bogo'].includes(mode) || !['bw', 'color'].includes(o.type)) {
    throw new Error('Choose a valid offer rule and print type (B&W or Colour).');
  }
  if (o.maxSides != null && (!Number.isSafeInteger(o.maxSides) || o.maxSides < 0 || o.maxSides > 100000)) {
    throw new Error('Max covered sides must be a whole number from 0 to 1,00,000.');
  }
  if (o.tagline != null && (typeof o.tagline !== 'string' || o.tagline.length > 120)) {
    throw new Error('Offer highlight label must be 120 characters or less.');
  }
  if (mode === 'rate') {
    if (!Number.isFinite(o.rate) || o.rate < 0 || o.rate > 10000 || Math.abs(o.rate * 100 - Math.round(o.rate * 100)) > 1e-6) {
      throw new Error('Enter a valid per-side rate (up to two decimals).');
    }
  } else if (mode === 'bogo') {
    if (!Number.isSafeInteger(o.buy) || o.buy < 1 || o.buy > 1000 || !Number.isSafeInteger(o.free) || o.free < 1 || o.free > 1000 || (o.repeat != null && typeof o.repeat !== 'boolean')) {
      throw new Error('Enter whole Buy and Free quantities (at least 1).');
    }
  } else {
    if (!Number.isSafeInteger(o.sides) || o.sides < 1 || o.sides > 10000 || !Number.isFinite(o.price) || o.price < 0 || o.price > 10000 || Math.abs(o.price * 100 - Math.round(o.price * 100)) > 1e-6 || typeof o.repeat !== 'boolean') {
      throw new Error('Enter a whole bundle quantity and valid bundle price.');
    }
  }
  return o;
}
export function validatePrintOffer(o) {
  validateOfferDates(o);
  if (!/^[a-z0-9-]{1,32}$/.test(o.id) || typeof o.name !== 'string' || !o.name.trim() || o.name.length > 120 || typeof o.enabled !== 'boolean') {
    throw new Error('Enter a valid offer name.');
  }
  return validatePrintRule(o);
}
export function describePrintOffer(o) {
  if (!o) return '';
  const kind = o.type === 'color' ? 'Colour' : 'B&W';
  const cap = o.maxSides > 0 ? ` (up to ${o.maxSides} sides)` : '';
  if (o.mode === 'rate') return `${kind} ₹${money(o.rate)} / side${cap}`;
  if (o.mode === 'bogo') return `Buy ${o.buy} Get ${o.free} Free on ${kind} sides${o.repeat === false ? ' (once)' : ''}${cap}`;
  return `${o.sides} ${kind} sides for ₹${money(o.price)}${o.repeat ? '' : ' (first bundle)'}${cap}`;
}
function offerCostFor(offer, n, baseRate) {
  if (n <= 0) return Infinity;
  const cap = offer.maxSides > 0 ? Math.min(n, offer.maxSides) : n;
  const extra = n - cap;
  const mode = offer.mode || 'bundle';
  if (mode === 'rate') return cap * offer.rate + extra * baseRate;
  if (mode === 'bogo') {
    const cycle = offer.buy + offer.free;
    const repeat = offer.repeat !== false;
    const cycles = repeat ? Math.floor(cap / cycle) : Number(cap >= cycle);
    const rem = cap - cycles * cycle;
    const paidSides = cycles * offer.buy + (repeat ? Math.min(rem, offer.buy) : rem);
    return (paidSides + extra) * baseRate;
  }
  const bundles = offer.repeat ? Math.floor(cap / offer.sides) : Number(cap >= offer.sides);
  return bundles ? bundles * offer.price + (cap - bundles * offer.sides + extra) * baseRate : Infinity;
}
export function printPricing(counts, pricing, student = false, basketSides = counts.bw + counts.color, basketCounts = counts) {
  const quantity = counts.bw + counts.color;
  if (![counts.bw, counts.color, basketSides].every(n => Number.isSafeInteger(n) && n >= 0) || basketSides < quantity) throw new Error('Invalid printed-side quantity.');
  const base = { bw: Number(student ? pricing.studentBw : pricing.bw), color: Number(student ? pricing.studentColor : pricing.color) };
  if (!Object.values(base).every(n => Number.isFinite(n) && n >= 0)) throw new Error('Print pricing is unavailable.');
  let before = 0, bw = 0, color = 0;
  for (const tier of BULK_TIERS) {
    const amount = Math.max(0, Math.min(basketSides, tier.through) - before);
    bw += amount * (base.bw - Math.max(0,base.bw-1.4)*tier.bw);
    color += amount * (base.color - Math.max(0,base.color-3)*tier.color);
    before = tier.through;
  }
  const rates = { bw: basketSides ? bw / basketSides : base.bw, color: basketSides ? color / basketSides : base.color };
  if (!['bw','color'].every(k => Number.isSafeInteger(basketCounts[k]) && basketCounts[k] >= counts[k]) || basketCounts.bw + basketCounts.color > basketSides) throw new Error('Invalid basket quantities.');
  for (const offer of (pricing.printOffers || []).filter(o => offerActive(o))) {
    const n = basketCounts[offer.type];
    const total = offerCostFor(offer, n, base[offer.type]);
    if (Number.isFinite(total)) rates[offer.type] = Math.min(rates[offer.type], total / n);
  }
  const subtotal = money(counts.bw * rates.bw + counts.color * rates.color);
  const regularSubtotal = money(counts.bw * base.bw + counts.color * base.color);
  return { subtotal, regularSubtotal, bulkDiscount: money(regularSubtotal - subtotal), printedSides: quantity,
    bwRate: rates.bw, colorRate: rates.color };
}
