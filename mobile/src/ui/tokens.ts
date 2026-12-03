import { Platform } from 'react-native';

// Stitch Hyperlocal Ops Palette + Impeccable optical contrast refinements
export const COLORS = {
  // Brand & Surfaces
  primary: '#F8CB46',          // Blinkit signature yellow
  onPrimary: '#1C1C1C',        // High-contrast obsidian on yellow (12.6:1)
  primarySoft: '#FFF8E1',      // Warm SLA / highlight tint
  secondary: '#0C831F',        // Action green CTA
  onSecondary: '#FFFFFF',
  secondarySoft: '#E8F5E9',    // Success container
  onSecondarySoft: '#0A6618',

  obsidian: '#1C1C1C',         // Sticky ops header & inverse surface
  obsidianSub: '#B8BDC4',      // Accessible muted text on obsidian (8.2:1)
  obsidianCard: '#26282C',     // Subtle dark pill/container on obsidian

  canvas: '#F4F6FB',           // Crisp cool ops background
  surface: '#FFFFFF',          // Elevated pure white card
  surfaceLow: '#F7F9FC',       // Recessed spec sheet / input fill
  surfaceContainer: '#EFF2F7', // Segmented control track / neutral chip
  surfaceHigh: '#E8EBF0',      // Progress bar track
  outline: '#E8EBF0',          // Crisp hairline border
  outlineStrong: '#D8DCE3',    // Input border

  ink: '#1C1C1C',              // Primary text
  ink2: '#434850',             // Secondary body
  muted: '#5C6168',            // Metadata & labels

  // Semantic
  success: '#0C831F',
  successSoft: '#E8F5E9',
  successInk: '#0A6618',
  warning: '#B45309',
  warningSoft: '#FEF3C7',
  warningInk: '#78350F',
  error: '#B91C1C',
  errorSoft: '#FEE2E2',
  errorInk: '#991B1B',
} as const;

export const RADIUS = {
  sm: 10,
  md: 14,
  lg: 20,
  xl: 24,
  pill: 999,
} as const;

export const SPACE = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
} as const;

export const MONO_FONT = Platform.select({
  ios: 'Menlo',
  android: 'monospace',
  default: 'monospace',
});

export const CARD_SHADOW = Platform.select({
  ios: {
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
  },
  android: {
    elevation: 2,
  },
  default: {},
});

export const FLOAT_SHADOW = Platform.select({
  ios: {
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.14,
    shadowRadius: 20,
  },
  android: {
    elevation: 10,
  },
  default: {},
});

export function statusTone(status: string): { bg: string; fg: string; label: string } {
  switch (status) {
    case 'CONFIRMED':
    case 'CREATED':
      return { bg: COLORS.surfaceContainer, fg: COLORS.muted, label: 'New' };
    case 'PAYMENT_PENDING':
      return { bg: COLORS.warningSoft, fg: COLORS.warningInk, label: 'Pay Pending' };
    case 'PRINT_QUEUE':
      return { bg: COLORS.primarySoft, fg: COLORS.warningInk, label: 'Queued' };
    case 'PRINTING':
      return { bg: COLORS.warningSoft, fg: COLORS.warningInk, label: 'Printing' };
    case 'PRINTED':
    case 'READY_FOR_PICKUP':
      return { bg: COLORS.successSoft, fg: COLORS.successInk, label: 'Packed' };
    case 'RIDER_ASSIGNED':
      return { bg: COLORS.primarySoft, fg: COLORS.onPrimary, label: 'Rider Enroute' };
    case 'OUT_FOR_DELIVERY':
      return { bg: COLORS.obsidian, fg: COLORS.onSecondary, label: 'On The Way' };
    case 'DELIVERED':
      return { bg: COLORS.successSoft, fg: COLORS.successInk, label: 'Delivered' };
    case 'CANCELLED':
    case 'PAYMENT_FAILED':
    case 'REFUNDED':
      return { bg: COLORS.errorSoft, fg: COLORS.errorInk, label: status.replace(/_/g, ' ') };
    default:
      return { bg: COLORS.surfaceContainer, fg: COLORS.ink2, label: status.replace(/_/g, ' ') };
  }
}

export function getSlaInfo(createdAt?: string | null, status?: string): {
  label: string;
  tone: 'ok' | 'warn' | 'over';
  overdueMins: number;
} {
  if (!createdAt || status === 'DELIVERED' || status === 'CANCELLED') {
    return { label: 'Closed', tone: 'ok', overdueMins: 0 };
  }
  const elapsedSec = Math.max(0, Math.floor((Date.now() - new Date(createdAt).getTime()) / 1000));
  const slaSec = 10 * 60; // 10-min hyperlocal print SLA
  const remaining = slaSec - elapsedSec;

  if (remaining <= 0) {
    const overMins = Math.max(1, Math.ceil(Math.abs(remaining) / 60));
    return { label: `+${overMins}m Over`, tone: 'over', overdueMins: overMins };
  }
  const m = String(Math.floor(remaining / 60)).padStart(2, '0');
  const s = String(remaining % 60).padStart(2, '0');
  return {
    label: `${m}:${s} SLA`,
    tone: remaining < 300 ? 'warn' : 'ok',
    overdueMins: 0,
  };
}

export function formatINR(amount: number): string {
  const n = Number(amount || 0);
  if (!Number.isFinite(n)) return '₹0';
  return `₹${Number.isInteger(n) ? n.toLocaleString('en-IN') : n.toFixed(2)}`;
}

export function relativeTime(iso?: string | null): string {
  if (!iso) return '';
  const diffSec = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  if (diffSec < 60) return `${diffSec}s ago`;
  const min = Math.floor(diffSec / 60);
  if (min < 60) return `${min}m ago`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `${hr}h ago`;
  return `${Math.floor(hr / 24)}d ago`;
}

export function cleanPhone10(phone?: string | null): string {
  return String(phone || '').replace(/\D/g, '').slice(-10);
}
