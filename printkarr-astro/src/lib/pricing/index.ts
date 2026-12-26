import type { Pricing, PrintOffer } from '../db';
import { toPaise, fromPaise, formatINR, todayInIST } from '../compliance';

export interface PriceQuote {
  bwRate: number;
  colorRate: number;
  bwCost: number;
  colorCost: number;
  subtotal: number;
  regularSubtotal: number;
  bulkDiscount: number;
  bulkDiscountPercent: number;
  firstPrintDiscount: number;
  deliveryFee: number;
  lateNightFee: number;
  surgeFee: number;
  processingFee: number;
  total: number;
  printedSides: number;
  bwSides: number;
  colorSides: number;
  appliedOffer?: { id: string; title: string; saved: number } | null;
}

export const DEFAULT_PRINT_OFFERS: PrintOffer[] = [
  {
    id: 'dec-bogo-bw',
    name: 'Dec 20 Offer: Print 1 Get 1 Free (B&W)',
    title: 'Dec 20 Offer: Print 1 Get 1 Free (B&W)',
    enabled: true,
    type: 'bw',
    mode: 'bogo',
    sides: 2,
    price: 3,
    repeat: true,
    starts_on: '2026-12-15',
    ends_on: '2026-12-20',
    note: '1 B&W side ₹3 -> 2 B&W sides printed for ₹3 until 20 Dec. No wallet recharge needed.',
  },
];

export interface BulkTier {
  min: number;
  max: number;
  bwRate: number;
  colorRate: number;
}

// Updated standard rates: B&W ₹3.00, Colour ₹6.00 per side
export const BULK_TIERS: BulkTier[] = [
  { min: 0, max: 49, bwRate: 3.00, colorRate: 6.00 },
  { min: 50, max: 99, bwRate: 2.50, colorRate: 5.00 },
  { min: 100, max: 199, bwRate: 2.20, colorRate: 4.50 },
  { min: 200, max: 499, bwRate: 1.90, colorRate: 3.80 },
  { min: 500, max: Infinity, bwRate: 1.50, colorRate: 3.20 },
];

export const BASE_BW_PAISE = 300; // ₹3.00
export const BASE_COLOR_PAISE = 600; // ₹6.00
export const GLOSSY_PHOTO_RATE = 17; // ₹17.00 per page (single-sided only, best for photos & images)
export const GLOSSY_PHOTO_PAISE = 1700;
export const CARDSTOCK_250_RATE = 25; // ₹25.00 per page (250 GSM matte cardstock: certificates, invitations, menus)
export const CARDSTOCK_250_PAISE = 2500;
export const STICKER_SHEET_RATE = 69; // ₹69.00 per A4 glossy self-adhesive sticker sheet (single-sided)
export const STICKER_SHEET_PAISE = 6900;
export const PAPER_100GSM_SURCHARGE_RATE = 0.5; // ₹0.50 per side for 100 GSM bond
export const PAPER_100GSM_SURCHARGE_PAISE = 50;
export const DELIVERY_BASE_FEE = 20; // ₹20 up to 2.0 km from Chala Hub
export const DELIVERY_BASE_KM = 2.0;
export const DELIVERY_PER_KM = 6; // +₹6 per km beyond 2.0 km
export const EXPRESS_PRIORITY_FEE = 25; // Waived above FREE_DELIVERY_THRESHOLD
export const NIGHT_RIDER_FEE = 30; // 11:30 PM – 6:00 AM IST on doorstep/express delivery (₹0 on pickup)
export const FREE_DELIVERY_THRESHOLD = 149; // Free delivery above ₹149
export const CHALA_HUB_HOURS = '10:00 AM – 10:00 PM IST';
export const SUPPORT_HOURS = '9:00 AM – 9:00 PM IST';
export const NIGHT_FEE_WINDOW = '11:30 PM – 6:00 AM IST';

export function calculatePaperSurchargePaise(paperGsm: string | null | undefined, printedSides: number): number {
  if (String(paperGsm || '').toLowerCase() !== '100gsm') return 0;
  const safeSides = Math.max(0, Math.floor(printedSides));
  return Math.round(safeSides * PAPER_100GSM_SURCHARGE_PAISE);
}

// Central Pickup Hub
export const CHALA_HUB = {
  name: 'Sarjan Residency, near Saga Casa, Chala, Vapi',
  address: 'Sarjan Residency, near Saga Casa, Chala, Vapi, Gujarat 396191',
  hours: CHALA_HUB_HOURS,
  lat: 20.3872,
  lng: 72.8885,
};

export interface Locality {
  id: string;
  name: string;
  shortName: string;
  zone: 'vapi' | 'daman';
  pin: string;
  approxKm: number;
  eta: string; // Real OSRM driving ETA + ~10 min print prep buffer
  lat: number;
  lng: number;
}

// Verified road-time ETAs from Sarjan Residency, Chala (20.3872, 72.8885) via OSRM + print prep buffer
export const LOCALITIES: Record<string, Locality> = {
  'chala': { id: 'chala', name: 'Chala / Saga Casa / Sarjan Residency', shortName: 'Chala, Vapi', zone: 'vapi', pin: '396191 / 396145', approxKm: 1.0, eta: '15–25 mins', lat: 20.3872, lng: 72.8885 },
  'rofel': { id: 'rofel', name: 'ROFEL Campus / Namdha / College Hostels', shortName: 'ROFEL / Namdha', zone: 'vapi', pin: '396191', approxKm: 2.2, eta: '15–30 mins', lat: 20.3950, lng: 72.8990 },
  'gunjan': { id: 'gunjan', name: 'Gunjan / Koparli Road / Galaxy High St', shortName: 'Gunjan / Koparli', zone: 'vapi', pin: '396191', approxKm: 2.8, eta: '20–30 mins', lat: 20.3780, lng: 72.9050 },
  'station': { id: 'station', name: 'Vapi Railway Station / Imran Nagar / Bazar', shortName: 'Vapi Station / Bazar', zone: 'vapi', pin: '396191', approxKm: 3.6, eta: '20–30 mins', lat: 20.3715, lng: 72.9105 },
  'gidc_ph1_2': { id: 'gidc_ph1_2', name: 'GIDC Phase 1 & 2 / VIA Club / 3rd Phase', shortName: 'Vapi GIDC / VIA', zone: 'vapi', pin: '396195', approxKm: 4.5, eta: '20–35 mins', lat: 20.3620, lng: 72.9190 },
  'morarji': { id: 'morarji', name: 'Morarji Circle / National Highway 48 / CM Circle', shortName: 'Morarji Circle', zone: 'vapi', pin: '396195', approxKm: 5.2, eta: '20–35 mins', lat: 20.3550, lng: 72.9240 },
  'chanod': { id: 'chanod', name: 'Chanod Colony / Dungra Road', shortName: 'Chanod / Dungra', zone: 'vapi', pin: '396195', approxKm: 6.2, eta: '20–35 mins', lat: 20.3480, lng: 72.9350 },
  'salvav': { id: 'salvav', name: 'Salvav / Dungra / GIDC 4th Phase', shortName: 'Salvav / GIDC Ph 4', zone: 'vapi', pin: '396195 / 396193', approxKm: 7.5, eta: '25–40 mins', lat: 20.3390, lng: 72.9420 },
  'daman_kachigam': { id: 'daman_kachigam', name: 'Daman - Kachigam / Dabhel / Somnath', shortName: 'Kachigam / Dabhel', zone: 'daman', pin: '396210', approxKm: 7.8, eta: '25–40 mins', lat: 20.4050, lng: 72.8650 },
  'daman_nani': { id: 'daman_nani', name: 'Daman - Nani Daman / Seaface / Kathiria', shortName: 'Nani Daman', zone: 'daman', pin: '396210', approxKm: 11.5, eta: '30–45 mins', lat: 20.4140, lng: 72.8320 },
  'daman_moti': { id: 'daman_moti', name: 'Daman - Moti Daman / Fort / Collectorate', shortName: 'Moti Daman', zone: 'daman', pin: '396220', approxKm: 14.0, eta: '30–45 mins', lat: 20.3980, lng: 72.8250 },
  'other_vapi': { id: 'other_vapi', name: 'Other Vapi Locality', shortName: 'Other Vapi', zone: 'vapi', pin: '396191', approxKm: 3.5, eta: '20–35 mins', lat: 20.3750, lng: 72.9000 },
  'other_daman': { id: 'other_daman', name: 'Other Daman Locality', shortName: 'Other Daman', zone: 'daman', pin: '396210', approxKm: 12.0, eta: '30–45 mins', lat: 20.4100, lng: 72.8400 },
};

export function getLocalityFee(localityKey: string): number {
  const loc = LOCALITIES[localityKey];
  const km = loc ? loc.approxKm : 3.5;
  return DELIVERY_BASE_FEE + Math.round(Math.max(0, km - DELIVERY_BASE_KM) * DELIVERY_PER_KM);
}

export function getBulkTier(totalSides: number): BulkTier {
  return BULK_TIERS.find(t => totalSides >= t.min && totalSides <= t.max) || BULK_TIERS[BULK_TIERS.length - 1];
}

export function calculateBulkRates(totalSides: number): { bwRate: number; colorRate: number } {
  const tier = getBulkTier(totalSides);
  return { bwRate: tier.bwRate, colorRate: tier.colorRate };
}

function bestSideCostWithOffersPaise(
  sidesCount: number,
  baseRatePaise: number,
  scope: 'bw' | 'color',
  offers: PrintOffer[],
  todayIst: string
): { costPaise: number; appliedOffer: PrintOffer | null } {
  let bestCostPaise = sidesCount * baseRatePaise;
  let bestOffer: PrintOffer | null = null;
  if (sidesCount <= 0) return { costPaise: 0, appliedOffer: null };

  for (const offer of offers) {
    if (!offer || !offer.enabled) continue;
    if (offer.starts_on && todayIst < offer.starts_on.slice(0, 10)) continue;
    if (offer.ends_on && todayIst > offer.ends_on.slice(0, 10)) continue;
    if (offer.type !== scope && offer.type !== 'both') continue;

    const offerSides = Math.max(1, Math.round(Number(offer.sides || 0)));
    const offerPricePaise = toPaise(Number(offer.price || 0));
    if (offerPricePaise <= 0 || sidesCount < offerSides) continue;

    const isRepeatingBundle = offer.mode === 'bogo' || (offer.repeat === true && offerSides > 1);
    const candidatePaise = isRepeatingBundle
      ? Math.floor(sidesCount / offerSides) * offerPricePaise + (sidesCount % offerSides) * baseRatePaise
      : Math.min(bestCostPaise, Math.round((sidesCount * offerPricePaise) / offerSides));

    if (candidatePaise < bestCostPaise) {
      bestCostPaise = candidatePaise;
      bestOffer = offer;
    }
  }

  return { costPaise: bestCostPaise, appliedOffer: bestOffer };
}

export function calculatePrintPrice(
  bwPages: number,
  colorPages: number,
  copies: number,
  pricing: Pricing,
  isStudent = false,
  activeOffers: PrintOffer[] = [],
  packDiscount = 0,
  asOfDateIst?: string
): PriceQuote {
  const safeBw = Math.max(0, Math.floor(bwPages));
  const safeColor = Math.max(0, Math.floor(colorPages));
  const safeCopies = Math.max(1, Math.floor(copies));

  const bwSides = safeBw * safeCopies;
  const colorSides = safeColor * safeCopies;
  const totalSides = bwSides + colorSides;

  const { bwRate, colorRate } = calculateBulkRates(totalSides);
  const finalBwRate = isStudent ? Math.min(bwRate, pricing.student_bw || 2.0) : bwRate;
  const finalColorRate = isStudent ? Math.min(colorRate, pricing.student_color || 4.5) : colorRate;

  const todayIst = (asOfDateIst || todayInIST()).slice(0, 10);
  const bwUnitPaise = toPaise(finalBwRate);
  const colorUnitPaise = toPaise(finalColorRate);

  const bwEval = bestSideCostWithOffersPaise(bwSides, bwUnitPaise, 'bw', activeOffers, todayIst);
  const colorEval = bestSideCostWithOffersPaise(colorSides, colorUnitPaise, 'color', activeOffers, todayIst);

  const bwCostPaise = bwEval.costPaise;
  const colorCostPaise = colorEval.costPaise;
  const effBwRatePaise = bwSides > 0 ? Math.round(bwCostPaise / bwSides) : bwUnitPaise;
  const effColorRatePaise = colorSides > 0 ? Math.round(colorCostPaise / colorSides) : colorUnitPaise;

  const tierCostPaise = bwSides * bwUnitPaise + colorSides * colorUnitPaise;
  const offerSavedPaise = Math.max(0, tierCostPaise - (bwCostPaise + colorCostPaise));
  const winningOffer = bwEval.appliedOffer || colorEval.appliedOffer;

  const packDiscountPaise = Math.min(bwCostPaise + colorCostPaise, Math.max(0, toPaise(packDiscount)));
  const subtotalPaise = bwCostPaise + colorCostPaise - packDiscountPaise;

  const regularSubtotalPaise = bwSides * BASE_BW_PAISE + colorSides * BASE_COLOR_PAISE;
  const bulkDiscountPaise = Math.max(0, regularSubtotalPaise - (bwCostPaise + colorCostPaise));
  const bulkDiscountPercent = regularSubtotalPaise > 0
    ? Math.round((bulkDiscountPaise / regularSubtotalPaise) * 10000) / 100
    : 0;

  return {
    bwRate: fromPaise(effBwRatePaise),
    colorRate: fromPaise(effColorRatePaise),
    bwCost: fromPaise(bwCostPaise),
    colorCost: fromPaise(colorCostPaise),
    subtotal: fromPaise(subtotalPaise),
    regularSubtotal: fromPaise(regularSubtotalPaise),
    bulkDiscount: fromPaise(bulkDiscountPaise),
    bulkDiscountPercent,
    firstPrintDiscount: 0,
    deliveryFee: 0,
    lateNightFee: 0,
    surgeFee: 0,
    processingFee: 0,
    total: fromPaise(subtotalPaise),
    printedSides: totalSides,
    bwSides,
    colorSides,
    appliedOffer: winningOffer && offerSavedPaise > 0
      ? { id: winningOffer.id, title: winningOffer.title || winningOffer.name, saved: fromPaise(offerSavedPaise) }
      : null,
  };
}

// Distance & Delivery Calculations
export function calculateHaversineDistanceKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371; // Earth's radius in km
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 10) / 10;
}

export function isLateNightIST(date = new Date()): boolean {
  const utc = date.getTime() + date.getTimezoneOffset() * 60000;
  const istTime = new Date(utc + 3600000 * 5.5);
  const hours = istTime.getHours();
  const minutes = istTime.getMinutes();
  const timeInMinutes = hours * 60 + minutes;
  // 11:30 PM (1410 min) to 6:00 AM (360 min)
  return timeInMinutes >= 1410 || timeInMinutes < 360;
}

export function getLateNightFee(deliveryMode: string, date = new Date()): number {
  if (deliveryMode === 'pickup') return 0;
  return isLateNightIST(date) ? NIGHT_RIDER_FEE : 0;
}

export interface DynamicDeliveryQuote {
  distanceKm: number;
  baseDeliveryFee: number;
  lateNightFee: number;
  surgeFee: number;
  surgeReason: string;
  expressFee: number;
  totalDeliveryFee: number;
  freeDeliveryApplied?: boolean;
  pickupHub: string;
}

export function calculateDynamicDeliveryFee(params: {
  deliveryMode: 'address' | 'pickup' | 'express' | 'same_day';
  km?: number;
  localityKey?: string;
  userLat?: number;
  userLng?: number;
  date?: Date;
  subtotal?: number;
}): DynamicDeliveryQuote {
  const { deliveryMode, date = new Date() } = params;

  if (deliveryMode === 'pickup') {
    return {
      distanceKm: 0,
      baseDeliveryFee: 0,
      lateNightFee: 0,
      surgeFee: 0,
      surgeReason: '',
      expressFee: 0,
      totalDeliveryFee: 0,
      pickupHub: CHALA_HUB.name,
    };
  }

  let km = params.km;
  if (km === undefined || km === null || isNaN(km) || km <= 0) {
    if (params.userLat && params.userLng) {
      km = calculateHaversineDistanceKm(CHALA_HUB.lat, CHALA_HUB.lng, params.userLat, params.userLng);
    } else if (params.localityKey && LOCALITIES[params.localityKey]) {
      km = LOCALITIES[params.localityKey].approxKm;
    } else {
      km = 3.5;
    }
  }

  const distanceKm = Math.max(0.5, Math.round(km * 10) / 10);

  // Dynamic distance rate from Sarjan Residency, Chala, Vapi:
  // Base ₹20 up to 2.0 km + ₹6/km for each km beyond 2.0 km. Free delivery above ₹149.
  // Any legacy 'same_day' requests fall back to standard distance delivery pricing.
  const extraKm = Math.max(0, distanceKm - DELIVERY_BASE_KM);
  const rawBaseFee = DELIVERY_BASE_FEE + Math.round(extraKm * DELIVERY_PER_KM);
  const freeDeliveryApplied =
    typeof params.subtotal === 'number' && params.subtotal >= FREE_DELIVERY_THRESHOLD;
  const baseDeliveryFee = freeDeliveryApplied ? 0 : rawBaseFee;

  const expressFee = deliveryMode === 'express' && !freeDeliveryApplied ? EXPRESS_PRIORITY_FEE : 0;
  const lateNightFee = getLateNightFee(deliveryMode, date);
  const totalDeliveryFee = baseDeliveryFee + expressFee + lateNightFee;

  return {
    distanceKm,
    baseDeliveryFee,
    lateNightFee,
    surgeFee: 0,
    surgeReason: '',
    expressFee,
    totalDeliveryFee,
    freeDeliveryApplied,
    pickupHub: CHALA_HUB.name,
  };
}

export function calculateDeliveryFee(
  zone: string,
  deliveryMode: string,
  _pricing: Pricing,
  _campaign: any,
  _subtotal: number
): number {
  const quote = calculateDynamicDeliveryFee({
    deliveryMode:
      deliveryMode === 'pickup'
        ? 'pickup'
        : deliveryMode === 'express'
          ? 'express'
          : deliveryMode === 'same_day'
            ? 'same_day'
            : 'address',
    localityKey: zone === 'daman' ? 'other_daman' : 'other_vapi',
  });
  return quote.totalDeliveryFee;
}

export function calculateWalletDiscount(
  walletBalance: number,
  total: number
): { walletUsed: number; bonusUsed: number; remaining: number } {
  const balancePaise = Math.max(0, toPaise(walletBalance));
  const totalPaise = Math.max(0, toPaise(total));
  const usedPaise = Math.min(balancePaise, totalPaise);
  return {
    walletUsed: fromPaise(usedPaise),
    bonusUsed: 0,
    remaining: fromPaise(balancePaise - usedPaise),
  };
}

export function calculateReferralDiscount(
  subtotal: number,
  packDiscount: number,
  firstPrintDiscount: number,
  couponDiscount: number,
  referralPercent = 5,
  maxReferralDiscount = 50
): number {
  const eligiblePaise = toPaise(subtotal) - toPaise(packDiscount) - toPaise(firstPrintDiscount) - toPaise(couponDiscount);
  if (eligiblePaise <= 0) return 0;
  const discountPaise = Math.min(Math.round((eligiblePaise * referralPercent) / 100), toPaise(maxReferralDiscount));
  return fromPaise(discountPaise);
}

export function calculateCouponDiscount(
  subtotal: number,
  packDiscount: number,
  firstPrintDiscount: number,
  coupon: { type: 'percent' | 'fixed'; value: number; min_order: number }
): number {
  const eligiblePaise = toPaise(subtotal) - toPaise(packDiscount) - toPaise(firstPrintDiscount);
  if (eligiblePaise < toPaise(coupon.min_order)) return 0;
  const rawPaise = coupon.type === 'percent'
    ? Math.round((eligiblePaise * coupon.value) / 100)
    : toPaise(coupon.value);
  return fromPaise(Math.min(eligiblePaise, Math.max(0, rawPaise)));
}

export function getActiveOffers(pricing: Pricing): PrintOffer[] {
  const todayIst = todayInIST();
  return (pricing.print_offers || []).filter(offer => {
    if (!offer.enabled) return false;
    if (offer.starts_on && todayIst < offer.starts_on.slice(0, 10)) return false;
    if (offer.ends_on && todayIst > offer.ends_on.slice(0, 10)) return false;
    return true;
  });
}

export function formatPrice(amount: number): string {
  return formatINR(amount);
}

export function formatRate(rate: number): string {
  return `${formatINR(rate, true)} / side`;
}
