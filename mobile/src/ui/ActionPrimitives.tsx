import React from 'react';
import { Linking, ScrollView, StyleSheet, Text, View } from 'react-native';
import * as WebBrowser from 'expo-web-browser';
import { PressableScale } from './PressableScale';
import { cleanPhone10, COLORS, RADIUS } from './tokens';

export function openPhoneCall(phone?: string | null) {
  const p = cleanPhone10(phone);
  if (!p) return;
  Linking.openURL(`tel:+91${p}`).catch(() => {});
}

export function openWhatsApp(phone?: string | null, message?: string) {
  const p = cleanPhone10(phone);
  if (!p) return;
  const text = message ? `?text=${encodeURIComponent(message)}` : '';
  Linking.openURL(`https://wa.me/91${p}${text}`).catch(() => {});
}

export function openGoogleMapsDirections(query: string) {
  const clean = query.trim();
  if (!clean) return;
  Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(clean)}`).catch(() => {});
}

export function openDocumentUrl(url: string) {
  WebBrowser.openBrowserAsync(url, {
    toolbarColor: COLORS.ink,
    controlsColor: COLORS.paper,
  }).catch(() => {
    Linking.openURL(url).catch(() => {});
  });
}

export function MetricStrip({
  items,
}: {
  items: Array<{ label: string; value: string; tone?: 'default' | 'accent' | 'mint' }>;
}) {
  return (
    <View style={styles.metricRow}>
      {items.map((item) => (
        <View
          key={item.label}
          style={[
            styles.metricCard,
            item.tone === 'accent' && styles.metricAccent,
            item.tone === 'mint' && styles.metricMint,
          ]}
        >
          <Text style={styles.metricLabel} numberOfLines={1}>
            {item.label}
          </Text>
          <Text
            style={[
              styles.metricVal,
              item.tone === 'accent' && { color: COLORS.accent },
              item.tone === 'mint' && { color: COLORS.mintInk },
            ]}
            numberOfLines={1}
          >
            {item.value}
          </Text>
        </View>
      ))}
    </View>
  );
}

export function ActionChip({
  label,
  icon,
  variant = 'neutral',
  onPress,
  disabled,
}: {
  label: string;
  icon?: React.ReactNode;
  variant?: 'neutral' | 'primary' | 'accent' | 'mint' | 'danger';
  onPress: () => void;
  disabled?: boolean;
}) {
  const bg =
    variant === 'primary'
      ? COLORS.ink
      : variant === 'accent'
        ? COLORS.accent
        : variant === 'mint'
          ? COLORS.mint
          : variant === 'danger'
            ? COLORS.errorSoft
            : COLORS.tray;

  const fg =
    variant === 'primary' || variant === 'accent'
      ? COLORS.paper
      : variant === 'mint'
        ? COLORS.mintInk
        : variant === 'danger'
          ? COLORS.error
          : COLORS.ink;

  return (
    <PressableScale
      onPress={onPress}
      disabled={disabled}
      style={[styles.chip, { backgroundColor: bg }]}
    >
      {icon}
      <Text style={[styles.chipText, { color: fg }]}>{label}</Text>
    </PressableScale>
  );
}

export function FilterBar({
  options,
  active,
  onChange,
}: {
  options: Array<{ key: string; label: string; count?: number }>;
  active: string;
  onChange: (key: string) => void;
}) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.filterRow}
    >
      {options.map((o) => {
        const selected = o.key === active;
        return (
          <PressableScale
            key={o.key}
            onPress={() => onChange(o.key)}
            style={[styles.filterPill, selected && styles.filterPillActive]}
          >
            <Text style={[styles.filterText, selected && styles.filterTextActive]}>
              {o.label}
              {typeof o.count === 'number' ? ` (${o.count})` : ''}
            </Text>
          </PressableScale>
        );
      })}
    </ScrollView>
  );
}

export function EmptyBox({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <View style={styles.emptyBox}>
      <Text style={styles.emptyTitle}>{title}</Text>
      <Text style={styles.emptySub}>{subtitle}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  metricRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 14,
  },
  metricCard: {
    flex: 1,
    backgroundColor: COLORS.sheet,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.line,
    paddingHorizontal: 11,
    paddingVertical: 10,
  },
  metricAccent: {
    borderColor: COLORS.accent,
    backgroundColor: COLORS.accentSoft,
  },
  metricMint: {
    borderColor: COLORS.mint,
    backgroundColor: COLORS.mint,
  },
  metricLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.muted,
    marginBottom: 3,
  },
  metricVal: {
    fontSize: 17,
    fontWeight: '800',
    color: COLORS.ink,
    fontVariant: ['tabular-nums'],
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: RADIUS.md,
    minHeight: 40,
  },
  chipText: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  filterRow: {
    gap: 8,
    paddingBottom: 12,
  },
  filterPill: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.tray,
    borderWidth: 1,
    borderColor: COLORS.line,
  },
  filterPillActive: {
    backgroundColor: COLORS.ink,
    borderColor: COLORS.ink,
  },
  filterText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: COLORS.ink2,
  },
  filterTextActive: {
    color: COLORS.paper,
  },
  emptyBox: {
    backgroundColor: COLORS.sheet,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: COLORS.lineStrong,
    padding: 28,
    alignItems: 'center',
    marginTop: 8,
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.ink,
    marginBottom: 4,
  },
  emptySub: {
    fontSize: 13,
    color: COLORS.muted,
    textAlign: 'center',
    lineHeight: 18,
  },
});
