import React, { useEffect } from 'react';
import { Linking, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import * as WebBrowser from 'expo-web-browser';
import { PressableScale } from './PressableScale';
import { CARD_SHADOW, cleanPhone10, COLORS, RADIUS } from './tokens';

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
    toolbarColor: COLORS.obsidian,
    controlsColor: COLORS.primary,
  }).catch(() => {
    Linking.openURL(url).catch(() => {});
  });
}

export function LivePulseBadge({
  label = 'Live',
  online = true,
}: {
  label?: string;
  online?: boolean;
}) {
  const opacity = useSharedValue(1);

  useEffect(() => {
    if (!online) {
      opacity.value = 1;
      return;
    }
    opacity.value = withRepeat(
      withTiming(0.35, { duration: 900, easing: Easing.inOut(Easing.quad) }),
      -1,
      true
    );
  }, [online, opacity]);

  const dotStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
  }));

  return (
    <View
      style={[
        styles.livePill,
        { backgroundColor: online ? COLORS.successSoft : COLORS.errorSoft },
      ]}
    >
      <Animated.View
        style={[
          styles.liveDot,
          { backgroundColor: online ? COLORS.success : COLORS.error },
          dotStyle,
        ]}
      />
      <Text
        style={[
          styles.liveText,
          { color: online ? COLORS.successInk : COLORS.errorInk },
        ]}
      >
        {label}
      </Text>
    </View>
  );
}

export function ProgressBar({
  percent,
  color = COLORS.success,
}: {
  percent: number;
  color?: string;
}) {
  const clamped = Math.max(0, Math.min(100, Math.round(percent)));
  return (
    <View style={styles.progressTrack}>
      <View style={[styles.progressFill, { width: `${clamped}%`, backgroundColor: color }]} />
    </View>
  );
}

export function MetricStrip({
  items,
}: {
  items: Array<{ label: string; value: string; sub?: string; tone?: 'default' | 'success' | 'warning' | 'error' }>;
}) {
  return (
    <View style={styles.metricRow}>
      {items.map((item) => (
        <View key={item.label} style={styles.metricCard}>
          <Text style={styles.metricLabel} numberOfLines={1}>
            {item.label}
          </Text>
          <Text
            style={[
              styles.metricVal,
              item.tone === 'success' && { color: COLORS.successInk },
              item.tone === 'warning' && { color: COLORS.warning },
              item.tone === 'error' && { color: COLORS.error },
            ]}
            numberOfLines={1}
          >
            {item.value}
          </Text>
          {Boolean(item.sub) && (
            <Text style={styles.metricSub} numberOfLines={1}>
              {item.sub}
            </Text>
          )}
        </View>
      ))}
    </View>
  );
}

export function ActionChip({
  label,
  icon,
  variant = 'outline',
  fullWidth = false,
  onPress,
  disabled,
}: {
  label: string;
  icon?: React.ReactNode;
  variant?: 'outline' | 'primary' | 'yellow' | 'obsidian' | 'soft' | 'danger';
  fullWidth?: boolean;
  onPress: () => void;
  disabled?: boolean;
}) {
  const bg =
    variant === 'primary'
      ? COLORS.secondary
      : variant === 'yellow'
        ? COLORS.primary
        : variant === 'obsidian'
          ? COLORS.obsidian
          : variant === 'soft'
            ? COLORS.secondarySoft
            : variant === 'danger'
              ? COLORS.errorSoft
              : COLORS.surface;

  const fg =
    variant === 'primary' || variant === 'obsidian'
      ? COLORS.onSecondary
      : variant === 'yellow'
        ? COLORS.onPrimary
        : variant === 'soft'
          ? COLORS.onSecondarySoft
          : variant === 'danger'
            ? COLORS.errorInk
            : COLORS.ink;

  const isPill = variant === 'outline' || variant === 'yellow';
  const hasBorder = variant === 'outline';

  return (
    <PressableScale
      onPress={onPress}
      disabled={disabled}
      style={[
        styles.chip,
        {
          backgroundColor: bg,
          borderRadius: isPill ? RADIUS.pill : RADIUS.md,
          borderWidth: hasBorder ? 1 : 0,
          borderColor: COLORS.outlineStrong,
          flex: fullWidth ? 1 : undefined,
        },
        hasBorder && CARD_SHADOW,
      ]}
    >
      {icon}
      <Text style={[styles.chipText, { color: fg }]} numberOfLines={1}>
        {label}
      </Text>
    </PressableScale>
  );
}

export function FilterBar({
  options,
  active,
  onChange,
  onDark = false,
}: {
  options: Array<{ key: string; label: string; count?: number }>;
  active: string;
  onChange: (key: string) => void;
  onDark?: boolean;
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
            style={[
              styles.filterPill,
              onDark ? styles.filterPillOnDark : styles.filterPillOnLight,
              selected && (onDark ? styles.filterSelectedYellow : styles.filterSelectedDark),
            ]}
          >
            <Text
              style={[
                styles.filterText,
                onDark ? { color: COLORS.ink } : { color: COLORS.muted },
                selected && (onDark ? { color: COLORS.onPrimary } : { color: COLORS.onSecondary }),
              ]}
            >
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
  livePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADIUS.pill,
  },
  liveDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  liveText: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.1,
  },
  progressTrack: {
    width: '100%',
    height: 6,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.surfaceHigh,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: RADIUS.pill,
  },
  metricRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 14,
  },
  metricCard: {
    flex: 1,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.outline,
    paddingHorizontal: 12,
    paddingVertical: 12,
    ...CARD_SHADOW,
  },
  metricLabel: {
    fontSize: 11.5,
    fontWeight: '500',
    color: COLORS.muted,
    marginBottom: 4,
  },
  metricVal: {
    fontSize: 20,
    fontWeight: '700',
    color: COLORS.ink,
    fontVariant: ['tabular-nums'],
    letterSpacing: -0.3,
  },
  metricSub: {
    fontSize: 11.5,
    fontWeight: '600',
    color: COLORS.muted,
    marginTop: 3,
    fontVariant: ['tabular-nums'],
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 11,
    minHeight: 42,
  },
  chipText: {
    fontSize: 13,
    fontWeight: '600',
  },
  filterRow: {
    gap: 8,
  },
  filterPill: {
    paddingHorizontal: 15,
    paddingVertical: 9,
    borderRadius: RADIUS.pill,
  },
  filterPillOnDark: {
    backgroundColor: COLORS.surface,
  },
  filterPillOnLight: {
    backgroundColor: COLORS.surfaceContainer,
    borderWidth: 1,
    borderColor: COLORS.outline,
  },
  filterSelectedYellow: {
    backgroundColor: COLORS.primary,
  },
  filterSelectedDark: {
    backgroundColor: COLORS.obsidian,
    borderColor: COLORS.obsidian,
  },
  filterText: {
    fontSize: 12.5,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  emptyBox: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.outline,
    padding: 28,
    alignItems: 'center',
    marginTop: 8,
    ...CARD_SHADOW,
  },
  emptyTitle: {
    fontSize: 15.5,
    fontWeight: '700',
    color: COLORS.ink,
    marginBottom: 4,
  },
  emptySub: {
    fontSize: 13,
    color: COLORS.muted,
    textAlign: 'center',
    lineHeight: 19,
  },
});
