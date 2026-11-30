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
}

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

// Central Pickup Hub
export const CHALA_HUB = {
  name: 'Sarjan Residency, near Saga Casa, Chala, Vapi',
  address: 'Sarjan Residency, near Saga Casa, Chala, Vapi, Gujarat 396191',
  lat: 20.3872,
  lng: 72.8885,
};

export interface Locality {
  id: string;
  name: string;
  zone: 'vapi' | 'daman';
  approxKm: number;
  lat: number;
  lng: number;
}

export const LOCALITIES: Record<string, Locality> = {
  'chala': { id: 'chala', name: 'Chala / Saga Casa / Sarjan Residency', zone: 'vapi', approxKm: 1.0, lat: 20.3872, lng: 72.8885 },
  'gunjan': { id: 'gunjan', name: 'Gunjan / Koparli Road / Galaxy High St', zone: 'vapi', approxKm: 2.8, lat: 20.3780, lng: 72.9050 },
  'station': { id: 'station', name: 'Vapi Railway Station / Imran Nagar / Bazar', zone: 'vapi', approxKm: 3.6, lat: 20.3715, lng: 72.9105 },
  'gidc_ph1_2': { id: 'gidc_ph1_2', name: 'GIDC Phase 1 & 2 / VIA Club / 3rd Phase', zone: 'vapi', approxKm: 4.5, lat: 20.3620, lng: 72.9190 },
  'morarji': { id: 'morarji', name: 'Morarji Circle / National Highway 48 / CM Circle', zone: 'vapi', approxKm: 5.2, lat: 20.3550, lng: 72.9240 },
  'chanod': { id: 'chanod', name: 'Chanod Colony / Dungra Road', zone: 'vapi', approxKm: 6.2, lat: 20.3480, lng: 72.9350 },
  'salvav': { id: 'salvav', name: 'Salvav / Dungra / GIDC 4th Phase', zone: 'vapi', approxKm: 7.5, lat: 20.3390, lng: 72.9420 },
  'rofel': { id: 'rofel', name: 'ROFEL Campus / Namdha / College Hostels', zone: 'vapi', approxKm: 2.2, lat: 20.3950, lng: 72.8990 },
  'daman_kachigam': { id: 'daman_kachigam', name: 'Daman - Kachigam / Dabhel / Somnath', zone: 'daman', approxKm: 7.8, lat: 20.4050, lng: 72.8650 },
  'daman_nani': { id: 'daman_nani', name: 'Daman - Nani Daman / Seaface / Kathiria', zone: 'daman', approxKm: 11.5, lat: 20.4140, lng: 72.8320 },
  'daman_moti': { id: 'daman_moti', name: 'Daman - Moti Daman / Fort / Collectorate', zone: 'daman', approxKm: 14.0, lat: 20.3980, lng: 72.8250 },
  'other_vapi': { id: 'other_vapi', name: 'Other Vapi Locality', zone: 'vapi', approxKm: 3.5, lat: 20.3750, lng: 72.9000 },
  'other_daman': { id: 'other_daman', name: 'Other Daman Locality', zone: 'daman', approxKm: 12.0, lat: 20.4100, lng: 72.8400 },
};

export function getBulkTier(totalSides: number): BulkTier {
  return BULK_TIERS.find(t => totalSides >= t.min && totalSides <= t.max) || BULK_TIERS[BULK_TIERS.length - 1];
}

export function calculateBulkRates(totalSides: number): { bwRate: number; colorRate: number } {
  const tier = getBulkTier(totalSides);
  return { bwRate: tier.bwRate, colorRate: tier.colorRate };
}

export function calculatePrintPrice(
  bwPages: number,
  colorPages: number,
  copies: number,
  pricing: Pricing,
  isStudent = false,
  activeOffers: PrintOffer[] = [],
  packDiscount = 0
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

  let offerBwRate = finalBwRate;
  let offerColorRate = finalColorRate;
  const todayIst = todayInIST();

  for (const offer of activeOffers) {
    if (!offer.enabled) continue;
    if (offer.starts_on && todayIst < offer.starts_on.slice(0, 10)) continue;
    if (offer.ends_on && todayIst > offer.ends_on.slice(0, 10)) continue;

    if ((offer.type === 'bw' || offer.type === 'both') && bwSides >= offer.sides && offer.sides > 0) {
      offerBwRate = Math.min(offerBwRate, offer.price / offer.sides);
    }
    if ((offer.type === 'color' || offer.type === 'both') && colorSides >= offer.sides && offer.sides > 0) {
      offerColorRate = Math.min(offerColorRate, offer.price / offer.sides);
    }
  }

  // Integer-paise calculations to eliminate float drift
  const bwCostPaise = Math.round(bwSides * toPaise(offerBwRate));
  const colorCostPaise = Math.round(colorSides * toPaise(offerColorRate));
  const packDiscountPaise = Math.min(bwCostPaise + colorCostPaise, Math.max(0, toPaise(packDiscount)));
  const subtotalPaise = bwCostPaise + colorCostPaise - packDiscountPaise;

  const regularSubtotalPaise = bwSides * BASE_BW_PAISE + colorSides * BASE_COLOR_PAISE;
  const tierSubtotalPaise = bwSides * toPaise(finalBwRate) + colorSides * toPaise(finalColorRate);
  const bulkDiscountPaise = Math.max(0, regularSubtotalPaise - tierSubtotalPaise);
  const bulkDiscountPercent = regularSubtotalPaise > 0
    ? Math.round((bulkDiscountPaise / regularSubtotalPaise) * 10000) / 100
    : 0;

  return {
    bwRate: fromPaise(toPaise(offerBwRate)),
    colorRate: fromPaise(toPaise(offerColorRate)),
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
  return isLateNightIST(date) ? 30 : 0;
}

export function getSurgeFee(deliveryMode: string, date = new Date()): { fee: number; reason: string } {
  if (deliveryMode === 'pickup') return { fee: 0, reason: '' };
  const utc = date.getTime() + date.getTimezoneOffset() * 60000;
  const istTime = new Date(utc + 3600000 * 5.5);
  const hours = istTime.getHours();
  // Peak rush hours in Vapi & Daman: 10:00 - 13:00, 17:30 - 20:30 IST
  const isPeak = (hours >= 10 && hours < 13) || (hours >= 17 && hours < 21);
  if (isPeak) {
    return { fee: 15, reason: 'Peak rush hour delivery' };
  }
  return { fee: 0, reason: '' };
}

export interface DynamicDeliveryQuote {
  distanceKm: number;
  baseDeliveryFee: number;
  lateNightFee: number;
  surgeFee: number;
  surgeReason: string;
  expressFee: number;
  totalDeliveryFee: number;
  pickupHub: string;
}

export function calculateDynamicDeliveryFee(params: {
  deliveryMode: 'address' | 'pickup' | 'express';
  km?: number;
  localityKey?: string;
  userLat?: number;
  userLng?: number;
  date?: Date;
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
  // Base ₹20 up to 2.0 km + ₹6/km for each km beyond 2.0 km
  const extraKm = Math.max(0, distanceKm - 2.0);
  const baseDeliveryFee = 20 + Math.round(extraKm * 6);

  const expressFee = deliveryMode === 'express' ? 25 : 0;
  const lateNightFee = getLateNightFee(deliveryMode, date);
  const { fee: surgeFee, reason: surgeReason } = getSurgeFee(deliveryMode, date);
  const totalDeliveryFee = baseDeliveryFee + expressFee + lateNightFee + surgeFee;

  return {
    distanceKm,
    baseDeliveryFee,
    lateNightFee,
    surgeFee,
    surgeReason,
    expressFee,
    totalDeliveryFee,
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
    deliveryMode: deliveryMode === 'pickup' ? 'pickup' : deliveryMode === 'express' ? 'express' : 'address',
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
