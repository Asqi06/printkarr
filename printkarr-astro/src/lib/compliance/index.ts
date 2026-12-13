// Indian E-Commerce, DPDP Act 2023, GST & Security Compliance Utilities

export const POLICY_VERSION = '2026-11-26';

export const SELLER_INFO = {
  legalName: 'PrintKarr Technologies Private Limited',
  brandName: 'PrintKarr',
  countryOfOrigin: 'India',
  city: 'Vapi',
  state: 'Gujarat',
  stateCode: '24',
  pin: '396191',
  address: 'Vapi, Gujarat 396191, India',
  hsnCode: '4911', // Printed matter / A4 document printing
  sacCode: '998912', // Printing and reproduction services
  gstRatePercent: 18,
  grievanceOfficer: {
    name: 'Anirudh Verma',
    designation: 'Grievance Officer (E-Commerce Rules, 2020)',
    email: 'grievance@printkarr.in',
    supportEmail: 'team@printkarr.in',
    phone: '+91 90167 03180',
    hours: 'Mon–Sat, 9:00 AM – 6:00 PM IST',
    ackWindow: '48 hours',
    resolveWindow: '30 days',
  },
} as const;

// Integer-paise math to eliminate JS floating-point drift (e.g. 19.99 * 3)
export function toPaise(rupees: number): number {
  if (!Number.isFinite(rupees)) return 0;
  return Math.round(rupees * 100);
}

export function fromPaise(paise: number): number {
  if (!Number.isFinite(paise)) return 0;
  return Math.round(paise) / 100;
}

// Indian numbering system formatter (₹1,24,999 or ₹1,24,999.50)
const inrIntegerFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
});

const inrDecimalFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function formatINR(rupees: number, forceDecimals = false): string {
  const clean = fromPaise(toPaise(rupees));
  if (!forceDecimals && Number.isInteger(clean)) {
    return inrIntegerFormatter.format(clean);
  }
  return inrDecimalFormatter.format(clean);
}

// 6-digit Indian PIN code validation + local PrintKarr zone lookup
const PIN_REGEX = /^[1-9][0-9]{5}$/;

export function isValidIndianPin(pin: string): boolean {
  return PIN_REGEX.test(pin.trim());
}

export function lookupPinRegion(pin: string): { valid: boolean; city?: string; state?: string; stateCode?: string; serviceable?: boolean } {
  const clean = pin.trim();
  if (!isValidIndianPin(clean)) return { valid: false };

  const localMap: Record<string, { city: string; state: string; stateCode: string; serviceable: boolean }> = {
    '396191': { city: 'Vapi', state: 'Gujarat', stateCode: '24', serviceable: true },
    '396193': { city: 'Vapi', state: 'Gujarat', stateCode: '24', serviceable: true },
    '396195': { city: 'Vapi GIDC', state: 'Gujarat', stateCode: '24', serviceable: true },
    '396145': { city: 'Vapi / Chala', state: 'Gujarat', stateCode: '24', serviceable: true },
    '396155': { city: 'Sarigam', state: 'Gujarat', stateCode: '24', serviceable: true },
    '396105': { city: 'Bhilad', state: 'Gujarat', stateCode: '24', serviceable: true },
    '396210': { city: 'Nani Daman', state: 'Dadra & Nagar Haveli and Daman & Diu', stateCode: '26', serviceable: true },
    '396220': { city: 'Moti Daman', state: 'Dadra & Nagar Haveli and Daman & Diu', stateCode: '26', serviceable: true },
  };

  if (localMap[clean]) return { valid: true, ...localMap[clean] };
  if (clean.startsWith('396')) return { valid: true, city: 'Valsad / Daman region', state: 'Gujarat', stateCode: '24', serviceable: false };
  if (clean.startsWith('36') || clean.startsWith('37') || clean.startsWith('38') || clean.startsWith('39')) {
    return { valid: true, state: 'Gujarat', stateCode: '24', serviceable: false };
  }
  return { valid: true, serviceable: false };
}

// 10-digit Indian mobile number validation (+91 optional)
export function validateIndianPhone(raw: string): { valid: boolean; normalized?: string } {
  const digits = raw.replace(/[\s\-()+]/g, '');
  const local = digits.startsWith('91') && digits.length === 12 ? digits.slice(2) : digits;
  if (!/^[6-9][0-9]{9}$/.test(local)) return { valid: false };
  return { valid: true, normalized: `+91${local}` };
}

// 15-character Indian GSTIN validation
const GSTIN_REGEX = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/;

export function isValidGstin(gstin: string): boolean {
  return GSTIN_REGEX.test(gstin.trim().toUpperCase());
}

// GST Invoice Tax Split (MRP / Selling price is inclusive of GST)
export interface GstBreakdown {
  grossTotal: number;
  taxableValue: number;
  gstRatePercent: number;
  cgst: number;
  sgst: number;
  igst: number;
  totalTax: number;
  isIntraState: boolean;
  hsnCode: string;
}

export function calculateGstBreakdown(inclusiveTotalRupees: number, buyerStateCode = SELLER_INFO.stateCode): GstBreakdown {
  const grossPaise = Math.max(0, toPaise(inclusiveTotalRupees));
  const rate = SELLER_INFO.gstRatePercent;
  const taxablePaise = Math.round((grossPaise * 100) / (100 + rate));
  const totalTaxPaise = grossPaise - taxablePaise;
  const isIntraState = buyerStateCode === SELLER_INFO.stateCode;

  const cgstPaise = isIntraState ? Math.floor(totalTaxPaise / 2) : 0;
  const sgstPaise = isIntraState ? totalTaxPaise - cgstPaise : 0;
  const igstPaise = isIntraState ? 0 : totalTaxPaise;

  return {
    grossTotal: fromPaise(grossPaise),
    taxableValue: fromPaise(taxablePaise),
    gstRatePercent: rate,
    cgst: fromPaise(cgstPaise),
    sgst: fromPaise(sgstPaise),
    igst: fromPaise(igstPaise),
    totalTax: fromPaise(totalTaxPaise),
    isIntraState,
    hsnCode: SELLER_INFO.hsnCode,
  };
}

// IST (Asia/Kolkata, UTC+05:30) date comparison so coupons/offers never expire 5.5h early/late
export function todayInIST(now: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now);
  return parts; // YYYY-MM-DD
}

export function isExpiredInIST(expiryDate: string, now: Date = new Date()): boolean {
  if (!expiryDate) return false;
  if (/^\d{4}-\d{2}-\d{2}$/.test(expiryDate)) {
    return todayInIST(now) > expiryDate;
  }
  const parsed = Date.parse(expiryDate);
  if (Number.isNaN(parsed)) return true;
  return now.getTime() > parsed;
}

// Coupon validation & automatic removal when cart drops below min_order
export function validateCouponForCart(
  coupon: { code: string; type: 'percent' | 'fixed'; value: number; min_order: number; expiry: string; active: boolean } | null,
  eligibleAmount: number,
  now: Date = new Date()
): { valid: boolean; discount: number; reason?: string } {
  if (!coupon || !coupon.active) {
    return { valid: false, discount: 0, reason: 'Coupon is inactive or does not exist.' };
  }
  if (isExpiredInIST(coupon.expiry, now)) {
    return { valid: false, discount: 0, reason: 'This coupon has expired.' };
  }
  const eligiblePaise = toPaise(eligibleAmount);
  const minPaise = toPaise(coupon.min_order);
  if (eligiblePaise < minPaise) {
    return {
      valid: false,
      discount: 0,
      reason: `Minimum order of ${formatINR(coupon.min_order)} required for ${coupon.code}.`,
    };
  }

  const rawDiscountPaise = coupon.type === 'percent'
    ? Math.round((eligiblePaise * coupon.value) / 100)
    : toPaise(coupon.value);
  const discountPaise = Math.min(eligiblePaise, Math.max(0, rawDiscountPaise));
  return { valid: true, discount: fromPaise(discountPaise) };
}

// Admin order state-machine safety: never allow accidental CANCELLED/REFUNDED -> DELIVERED
const TERMINAL_ORDER_STATES = new Set(['CANCELLED', 'REFUNDED']);

export function canTransitionOrderStatus(fromStatus: string, toStatus: string, explicitAdminOverride = false): boolean {
  if (fromStatus === toStatus) return true;
  if (TERMINAL_ORDER_STATES.has(fromStatus) && !explicitAdminOverride) {
    return false;
  }
  if (fromStatus === 'DELIVERED' && toStatus !== 'REFUNDED' && !explicitAdminOverride) {
    return false;
  }
  return true;
}

// Verified buyer check: strictly delivered order belonging to that user
export function isVerifiedBuyer(order: { customer_id: string; status: string } | null, userId: string): boolean {
  return Boolean(order && order.customer_id === userId && order.status === 'DELIVERED');
}

// File upload magic-byte verification (prevents MIME-spoofed HTML/SVG/JS uploads)
export function verifyUploadMagicBytes(bytes: Uint8Array, declaredMime: string): boolean {
  if (bytes.length < 4) return false;

  if (declaredMime === 'application/pdf') {
    // %PDF-
    return bytes[0] === 0x25 && bytes[1] === 0x50 && bytes[2] === 0x44 && bytes[3] === 0x46;
  }
  if (declaredMime === 'image/jpeg' || declaredMime === 'image/jpg') {
    // FF D8 FF
    return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  }
  if (declaredMime === 'image/png') {
    // 89 50 4E 47
    return bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47;
  }
  return false;
}

// Idempotency key normalizer for order/payment deduplication
export function normalizeIdempotencyKey(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (trimmed.length < 8 || trimmed.length > 128 || !/^[A-Za-z0-9_\-:]+$/.test(trimmed)) {
    return null;
  }
  return trimmed;
}

const HTML_TAG_RE = /<\s*\/?\s*[a-z][^>]*>/i;
const URL_RE = /(?:https?:\/\/|www\.)[^\s<>"']+/gi;
const SPAM_TRACKER_RE = /\bhs=[0-9a-f]{16,}\b|\b(scam service|free crypto|casino|viagra|cialis|porn|xxx)\b/i;

export function isValidContactPhone(raw: string): boolean {
  if (validateIndianPhone(raw).valid) return true;
  const digits = String(raw || '').replace(/[\s\-()+]/g, '');
  // Allow Indian landline STD numbers (0 + 10 digits) alongside 10-digit Indian mobile numbers
  return /^0[1-9][0-9]{9}$/.test(digits);
}

export function isSpamOrHtmlProbe(input: {
  name?: string;
  topic?: string;
  email?: string;
  message?: string;
}): boolean {
  const name = String(input.name || '');
  const topic = String(input.topic || '');
  const email = String(input.email || '');
  const message = String(input.message || '');

  // Reject HTML injection / URLs in name or topic fields (classic spam-bot probe signature)
  if (HTML_TAG_RE.test(name) || HTML_TAG_RE.test(topic) || HTML_TAG_RE.test(message)) return true;
  if (/javascript:/i.test(`${name} ${topic} ${message}`)) return true;
  if (URL_RE.test(name) || URL_RE.test(topic)) return true;
  URL_RE.lastIndex = 0;

  if (SPAM_TRACKER_RE.test(`${name} ${message}`)) return true;

  // Reject spam messages stuffed with 2+ external URLs
  const msgUrls = message.match(URL_RE);
  if (msgUrls && msgUrls.length >= 2) return true;

  // Reject header injection characters in email/name
  if (/[\r\n]/.test(email) || /[\r\n]/.test(name)) return true;

  return false;
}
