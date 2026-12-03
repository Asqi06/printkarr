import { Platform } from 'react-native';

export const COLORS = {
  primary: '#F8CB46',
  onPrimary: '#1C1C1C',
  primarySoft: '#FFF8E1',
  secondary: '#0C831F',
  onSecondary: '#FFFFFF',
  secondarySoft: '#E8F5E9',
  onSecondarySoft: '#0A6618',

  obsidian: '#1C1C1C',
  obsidianSub: '#B8BDC4',
  obsidianCard: '#26282C',

  canvas: '#F4F6FB',
  surface: '#FFFFFF',
  surfaceLow: '#F7F9FC',
  surfaceContainer: '#EFF2F7',
  surfaceHigh: '#E8EBF0',
  outline: '#E8EBF0',
  outlineStrong: '#D8DCE3',

  ink: '#1C1C1C',
  ink2: '#434850',
  muted: '#5C6168',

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
  android: { elevation: 2 },
  default: {},
});

export const FLOAT_SHADOW = Platform.select({
  ios: {
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.14,
    shadowRadius: 20,
  },
  android: { elevation: 10 },
  default: {},
});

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
