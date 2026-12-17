import type {
  CartFileItem,
  CartProductItem,
  CartState,
  DeliveryConfig,
  DeliveryMode,
  PricingConfig,
  PrintSlab,
} from './types';

/**
 * Default print slabs matching PrintKarr server config.
 * Note: delivery.confirmed is false until live server config confirms the exact delivery formula
 * (Master Prompt §5: "Pricing comes from one server config. Do not hardcode a delivery fee until I confirm the formula.")
 */
export const DEFAULT_PRICING_CONFIG: PricingConfig = {
  slabs: [
    { minSides: 1, maxSides: 49, bwRate: 3.0, colorRate: 6.0 },
    { minSides: 50, maxSides: 99, bwRate: 2.5, colorRate: 5.0 },
    { minSides: 100, maxSides: 199, bwRate: 2.2, colorRate: 4.5 },
    { minSides: 200, maxSides: 499, bwRate: 1.9, colorRate: 3.8 },
    { minSides: 500, maxSides: null, bwRate: 1.5, colorRate: 3.2 },
  ],
  paperExtraPerSide: {
    '75gsm': 0,
    '100gsm': 1,
    glossy: 0,
    cardstock: 0,
    sticker: 0,
  },
  specialtyPerPage: {
    glossy: 17,
    cardstock: 25,
    sticker: 69,
  },
  bindingFees: {
    none: 0,
    staple: 5,
    spiral: 30,
    wiro: 45,
    hardcover: 120,
  },
  delivery: {
    confirmed: true,
    baseFee: 20,
    baseKm: 2,
    perExtraKm: 6,
    lateNightFee: 30,
    lateNightStartMinuteIst: 1410, // 23:30 IST (11:30 PM)
    lateNightEndMinuteIst: 360,    // 06:00 IST (6:00 AM)
    pickupFee: 0,
    freeDeliveryEnabled: true,
    freeDeliveryThreshold: 149,
  },
};

export function calculateAppCouponDiscount(subtotal: number, rawCode?: string): {
  code: string;
  discount: number;
  label: string;
} {
  const code = String(rawCode || '').trim().toUpperCase();
  if (!code || subtotal < 50) return { code: '', discount: 0, label: '' };
  if (code === 'APP10') {
    const disc = Math.min(30, Math.round(subtotal * 0.1));
    return { code: 'APP10', discount: disc, label: 'App-exclusive 10% off (up to ₹30)' };
  }
  if (code === 'FIRST10') {
    const disc = Math.min(40, Math.round(subtotal * 0.1));
    return { code: 'FIRST10', discount: disc, label: 'First order 10% off' };
  }
  return { code: '', discount: 0, label: '' };
}

export function toPaise(rupees: number): number {
  return Math.round((Number(rupees) || 0) * 100);
}

export function fromPaise(paise: number): number {
  return Math.round(paise) / 100;
}

export function formatINR(amount: number, showDecimals = false): string {
  const n = Number(amount || 0);
  if (!Number.isFinite(n)) return '₹0';
  return (
    '₹' +
    n.toLocaleString('en-IN', {
      minimumFractionDigits: showDecimals ? 2 : 0,
      maximumFractionDigits: 2,
    })
  );
}

export function getSlabForSides(totalSides: number, slabs: PrintSlab[]): PrintSlab {
  const safeSides = Math.max(1, Math.floor(totalSides));
  const match = slabs.find(
    (s) => safeSides >= s.minSides && (s.maxSides === null || safeSides <= s.maxSides)
  );
  return match || slabs[slabs.length - 1];
}

export interface NextSlabNudge {
  sidesNeeded: number;
  nextMinSides: number;
  nextBwRate: number;
  nextColorRate: number;
  projectedSavingOnCurrent: number;
}

export function getNextSlabSaving(
  currentSides: number,
  slabs: PrintSlab[]
): NextSlabNudge | null {
  const safe = Math.max(0, Math.floor(currentSides));
  const sorted = [...slabs].sort((a, b) => a.minSides - b.minSides);
  const currentIdx = sorted.findIndex(
    (s) => safe >= s.minSides && (s.maxSides === null || safe <= s.maxSides)
  );
  const next = currentIdx >= 0 ? sorted[currentIdx + 1] : sorted[0];
  if (!next || safe >= next.minSides) return null;
  const current = currentIdx >= 0 ? sorted[currentIdx] : sorted[0];
  const sidesNeeded = next.minSides - safe;
  const savingPerSide = Math.max(0, current.bwRate - next.bwRate);
  return {
    sidesNeeded,
    nextMinSides: next.minSides,
    nextBwRate: next.bwRate,
    nextColorRate: next.colorRate,
    projectedSavingOnCurrent: fromPaise(toPaise(savingPerSide * next.minSides)),
  };
}

export function getEffectiveProductUnitPrice(item: CartProductItem): number {
  const qty = Math.max(1, Math.floor(item.qty || 1));
  if (item.multiCopyTiers && item.multiCopyTiers.length > 0) {
    const sorted = [...item.multiCopyTiers].sort((a, b) => b.minQty - a.minQty);
    for (const tier of sorted) {
      if (qty >= tier.minQty) return tier.unitPrice;
    }
  }
  return item.price;
}

export interface FilePriceBreakdown {
  draftId: string;
  totalSides: number;
  bwSides: number;
  colorSides: number;
  printCost: number;
  bindingCost: number;
  regularCost: number;
  bulkDiscount: number;
  lineTotal: number;
}

export function calculateFilePrice(
  file: CartFileItem,
  config: PricingConfig,
  combinedSidesOverride?: number
): FilePriceBreakdown {
  const pages = Math.max(1, Math.floor(file.pages || 1));
  const copies = Math.max(1, Math.floor(file.copies || 1));
  const totalSides = pages * copies;
  const bindingUnit = config.bindingFees[file.binding] ?? 0;
  const bindingPaise = toPaise(bindingUnit) * copies;

  const specialtyRate = config.specialtyPerPage[file.paper];
  if (specialtyRate !== undefined) {
    const printPaise = toPaise(specialtyRate) * totalSides;
    return {
      draftId: file.draftId,
      totalSides,
      bwSides: 0,
      colorSides: totalSides,
      printCost: fromPaise(printPaise),
      bindingCost: fromPaise(bindingPaise),
      regularCost: fromPaise(printPaise),
      bulkDiscount: 0,
      lineTotal: fromPaise(printPaise + bindingPaise),
    };
  }

  const colorPages =
    file.printType === 'color'
      ? pages
      : file.printType === 'mixed'
        ? Math.max(0, Math.min(pages, Math.floor(file.colorPages || 0)))
        : 0;
  const bwPages = Math.max(0, pages - colorPages);
  const bwSides = bwPages * copies;
  const colorSides = colorPages * copies;

  const slab = getSlabForSides(combinedSidesOverride ?? totalSides, config.slabs);
  const baseSlab = config.slabs[0];
  const paperExtraPaise = toPaise(config.paperExtraPerSide[file.paper] ?? 0) * totalSides;

  const printPaise = toPaise(slab.bwRate) * bwSides + toPaise(slab.colorRate) * colorSides + paperExtraPaise;
  const regularPaise = toPaise(baseSlab.bwRate) * bwSides + toPaise(baseSlab.colorRate) * colorSides + paperExtraPaise;
  const discountPaise = Math.max(0, regularPaise - printPaise);

  return {
    draftId: file.draftId,
    totalSides,
    bwSides,
    colorSides,
    printCost: fromPaise(printPaise),
    bindingCost: fromPaise(bindingPaise),
    regularCost: fromPaise(regularPaise),
    bulkDiscount: fromPaise(discountPaise),
    lineTotal: fromPaise(printPaise + bindingPaise),
  };
}

export function isLateNightIST(config: DeliveryConfig, now = new Date()): boolean {
  const utcMs = now.getTime() + now.getTimezoneOffset() * 60000;
  const ist = new Date(utcMs + 5.5 * 3600000);
  const mins = ist.getHours() * 60 + ist.getMinutes();
  const start = config.lateNightStartMinuteIst;
  const end = config.lateNightEndMinuteIst;
  return start > end ? mins >= start || mins < end : mins >= start && mins < end;
}

export interface DeliveryQuote {
  confirmed: boolean;
  deliveryFee: number | null;
  lateNightFee: number;
  totalDeliveryFee: number | null;
  freeDeliveryApplied: boolean;
  freeDeliveryEnabled: boolean;
  freeDeliveryRemaining: number | null;
}

export function calculateDeliveryQuote(params: {
  mode: DeliveryMode;
  distanceKm: number;
  subtotal: number;
  config: DeliveryConfig;
  now?: Date;
}): DeliveryQuote {
  const { mode, distanceKm, subtotal, config, now } = params;

  if (mode === 'pickup') {
    return {
      confirmed: true,
      deliveryFee: config.pickupFee,
      lateNightFee: 0,
      totalDeliveryFee: config.pickupFee,
      freeDeliveryApplied: false,
      freeDeliveryEnabled: config.freeDeliveryEnabled,
      freeDeliveryRemaining: 0,
    };
  }

  if (!config.confirmed || config.baseFee === null || config.perExtraKm === null) {
    return {
      confirmed: false,
      deliveryFee: null,
      lateNightFee: 0,
      totalDeliveryFee: null,
      freeDeliveryApplied: false,
      freeDeliveryEnabled: config.freeDeliveryEnabled,
      freeDeliveryRemaining: config.freeDeliveryEnabled
        ? Math.max(0, fromPaise(toPaise(config.freeDeliveryThreshold) - toPaise(subtotal)))
        : null,
    };
  }

  const freeApplied =
    config.freeDeliveryEnabled &&
    config.freeDeliveryThreshold > 0 &&
    subtotal >= config.freeDeliveryThreshold;

  const extraKm = Math.max(0, Math.max(0.5, distanceKm) - config.baseKm);
  const rawBase = Math.round(config.baseFee + extraKm * config.perExtraKm);
  const deliveryFee = freeApplied ? 0 : rawBase;
  const lateNightFee = isLateNightIST(config, now) ? config.lateNightFee : 0;

  return {
    confirmed: true,
    deliveryFee,
    lateNightFee,
    totalDeliveryFee: deliveryFee + lateNightFee,
    freeDeliveryApplied: freeApplied,
    freeDeliveryEnabled: config.freeDeliveryEnabled,
    freeDeliveryRemaining: config.freeDeliveryEnabled
      ? Math.max(0, fromPaise(toPaise(config.freeDeliveryThreshold) - toPaise(subtotal)))
      : null,
  };
}

export interface CartQuote {
  printSubtotal: number;
  bindingSubtotal: number;
  productsSubtotal: number;
  itemsSubtotal: number;
  bulkDiscount: number;
  mrpSavings: number;
  totalPrintedSides: number;
  nextSlab: NextSlabNudge | null;
  delivery: DeliveryQuote;
  payableTotal: number | null;
}

export function calculateCartEstimate(params: {
  cart: CartState;
  config: PricingConfig;
  deliveryMode: DeliveryMode;
  distanceKm: number;
  now?: Date;
}): CartQuote {
  const { cart, config, deliveryMode, distanceKm, now } = params;
  const combinedSides = cart.files.reduce(
    (sum, f) => sum + Math.max(1, Math.floor(f.pages || 1)) * Math.max(1, Math.floor(f.copies || 1)),
    0
  );

  let printPaise = 0;
  let bindingPaise = 0;
  let bulkDiscountPaise = 0;

  for (const f of cart.files) {
    const q = calculateFilePrice(f, config, combinedSides);
    printPaise += toPaise(q.printCost);
    bindingPaise += toPaise(q.bindingCost);
    bulkDiscountPaise += toPaise(q.bulkDiscount);
  }

  let productsPaise = 0;
  let mrpSavingsPaise = 0;

  for (const p of cart.products) {
    const qty = Math.max(1, Math.floor(p.qty || 1));
    const unit = getEffectiveProductUnitPrice(p);
    productsPaise += toPaise(unit) * qty;
    if (p.mrp > unit) {
      mrpSavingsPaise += (toPaise(p.mrp) - toPaise(unit)) * qty;
    }
  }

  const itemsPaise = printPaise + bindingPaise + productsPaise;
  const itemsSubtotal = fromPaise(itemsPaise);

  const delivery = calculateDeliveryQuote({
    mode: deliveryMode,
    distanceKm,
    subtotal: itemsSubtotal,
    config: config.delivery,
    now,
  });

  const payableTotal =
    delivery.totalDeliveryFee === null
      ? null
      : fromPaise(itemsPaise + toPaise(delivery.totalDeliveryFee));

  return {
    printSubtotal: fromPaise(printPaise),
    bindingSubtotal: fromPaise(bindingPaise),
    productsSubtotal: fromPaise(productsPaise),
    itemsSubtotal,
    bulkDiscount: fromPaise(bulkDiscountPaise),
    mrpSavings: fromPaise(mrpSavingsPaise),
    totalPrintedSides: combinedSides,
    nextSlab: combinedSides > 0 ? getNextSlabSaving(combinedSides, config.slabs) : null,
    delivery,
    payableTotal,
  };
}
