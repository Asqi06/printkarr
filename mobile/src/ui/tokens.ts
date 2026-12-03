import { Platform } from 'react-native';

export const COLORS = {
  paper: '#FBF9F4',
  sheet: '#FFFFFF',
  tray: '#F3EFE6',
  line: '#E6DFD3',
  lineStrong: '#CFC5B4',
  ink: '#14261A',
  ink2: '#3F4E44',
  muted: '#67756C',
  accent: '#D44819',
  accentSoft: '#FCEBE4',
  mint: '#E4F4EA',
  mintInk: '#17663A',
  butter: '#FEF3D2',
  butterInk: '#7A5208',
  error: '#C9322B',
  errorSoft: '#FDECEC',
} as const;

export const RADIUS = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  pill: 999,
} as const;

export const SPACE = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 28,
} as const;

export const MONO_FONT = Platform.select({
  ios: 'Menlo',
  android: 'monospace',
  default: 'monospace',
});

export function statusTone(status: string): { bg: string; fg: string; label: string } {
  switch (status) {
    case 'CONFIRMED':
    case 'CREATED':
      return { bg: COLORS.butter, fg: COLORS.butterInk, label: 'NEW' };
    case 'PAYMENT_PENDING':
      return { bg: COLORS.butter, fg: COLORS.butterInk, label: 'PAY PENDING' };
    case 'PRINT_QUEUE':
      return { bg: COLORS.accentSoft, fg: COLORS.accent, label: 'IN QUEUE' };
    case 'PRINTING':
      return { bg: COLORS.accent, fg: COLORS.sheet, label: 'PRINTING' };
    case 'PRINTED':
    case 'READY_FOR_PICKUP':
      return { bg: COLORS.mint, fg: COLORS.mintInk, label: 'READY' };
    case 'RIDER_ASSIGNED':
      return { bg: COLORS.tray, fg: COLORS.ink, label: 'ASSIGNED' };
    case 'OUT_FOR_DELIVERY':
      return { bg: COLORS.ink, fg: COLORS.paper, label: 'ON THE WAY' };
    case 'DELIVERED':
      return { bg: COLORS.mint, fg: COLORS.mintInk, label: 'DONE' };
    case 'CANCELLED':
    case 'PAYMENT_FAILED':
    case 'REFUNDED':
      return { bg: COLORS.errorSoft, fg: COLORS.error, label: status.replace(/_/g, ' ') };
    default:
      return { bg: COLORS.tray, fg: COLORS.ink2, label: status.replace(/_/g, ' ') };
  }
}

export function formatINR(amount: number): string {
  const n = Number(amount || 0);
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
