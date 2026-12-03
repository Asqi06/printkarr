import React, { useState } from 'react';
import {
  Linking,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  ArrowLeft,
  Check,
  ExternalLink,
  Home,
  Phone,
  Printer,
  Search,
} from 'lucide-react-native';
import { fetchCustomerOrders, type CustomerOrder, useCustomer } from '../../src/api/customer';
import { NeighborhoodMapArtwork } from '../../src/ui/CategoryArt';
import { PressableScale } from '../../src/ui/PressableScale';
import { CARD_SHADOW, COLORS, formatINR, MONO_FONT, RADIUS, relativeTime } from '../../src/ui/tokens';

const TIMELINE = [
  { key: 'PRINTED', label: 'Printed', matches: ['CREATED', 'PAYMENT_PENDING', 'CONFIRMED', 'PRINT_QUEUE', 'PRINTING'] },
  { key: 'PACKED', label: 'Packed', matches: ['PRINTED', 'READY_FOR_PICKUP'] },
  { key: 'ENROUTE', label: 'Enroute', matches: ['RIDER_ASSIGNED', 'OUT_FOR_DELIVERY'] },
  { key: 'DELIVERED', label: 'Delivered', matches: ['DELIVERED'] },
];

function getStepIndex(status: string): number {
  if (status === 'DELIVERED') return 3;
  if (status === 'RIDER_ASSIGNED' || status === 'OUT_FOR_DELIVERY') return 2;
  if (status === 'PRINTED' || status === 'READY_FOR_PICKUP') return 1;
  return 0;
}

function getHeadline(order?: CustomerOrder | null): { title: string; badge: string } {
  if (!order) return { title: 'Track your prints', badge: 'Live' };
  switch (order.status) {
    case 'OUT_FOR_DELIVERY':
      return { title: 'Arriving soon', badge: 'On the way' };
    case 'RIDER_ASSIGNED':
      return { title: 'Rider assigned', badge: 'Picked up' };
    case 'READY_FOR_PICKUP':
    case 'PRINTED':
      return { title: 'Printed & packed', badge: 'Ready' };
    case 'PRINTING':
    case 'PRINT_QUEUE':
      return { title: 'Printing at hub', badge: 'Printing' };
    case 'DELIVERED':
      return { title: 'Order delivered', badge: 'Delivered' };
    case 'CANCELLED':
      return { title: 'Order cancelled', badge: 'Cancelled' };
    default:
      return { title: 'Confirmed at hub', badge: 'Queued' };
  }
}

export default function CustomerTrackScreen() {
  const insets = useSafeAreaInsets();
  const { profile, orders, refreshOrders, saveProfile } = useCustomer();
  const [query, setQuery] = useState(profile.phone || profile.lastOrderId || '');
  const [customResults, setCustomResults] = useState<CustomerOrder[] | null>(null);
  const [searching, setSearching] = useState(false);

  const displayed = customResults ?? orders;
  const featured = displayed[0] || null;
  const rest = displayed.slice(1);
  const headline = getHeadline(featured);

  const doSearch = async () => {
    const clean = query.trim();
    if (!clean) return;
    setSearching(true);
    try {
      const list = await fetchCustomerOrders(clean);
      setCustomResults(list);
      const digits = clean.replace(/\D/g, '');
      if (digits.length >= 10 && !/^PK-/i.test(clean)) {
        await saveProfile({ phone: digits.slice(-10) });
      } else if (/^PK-/i.test(clean)) {
        await saveProfile({ lastOrderId: clean.toUpperCase() });
      }
    } finally {
      setSearching(false);
    }
  };

  const activeIdx = featured ? getStepIndex(featured.status) : 0;
  const hasGps =
    featured &&
    featured.status === 'OUT_FOR_DELIVERY' &&
    typeof featured.riderLat === 'number' &&
    typeof featured.riderLng === 'number';

  return (
    <View style={styles.root}>
      <StatusBar style="dark" />

      {/* Stitch Blinkit Yellow Live ETA Header */}
      <View style={[styles.header, { paddingTop: Math.max(insets.top + 10, 42) }]}>
        <View style={styles.headerRow}>
          <PressableScale
            style={styles.backBtn}
            onPress={() => router.push('/(tabs)/home')}
            accessibilityLabel="Back to home"
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <ArrowLeft size={18} color={COLORS.ink} strokeWidth={2.2} />
          </PressableScale>

          <View style={{ flex: 1 }}>
            <Text style={styles.headerTitle} numberOfLines={1}>
              {headline.title}
            </Text>
            <Text style={styles.headerSub} numberOfLines={1}>
              {featured ? `Order #${featured.tokenNumber || featured.id} • ${featured.shopName}` : 'Enter Order ID or mobile'}
            </Text>
          </View>

          <View style={styles.statusChip}>
            <Text style={styles.statusChipText}>{headline.badge}</Text>
          </View>
        </View>

        {/* Compact Lookup Bar */}
        <View style={styles.searchRow}>
          <Search size={16} color={COLORS.muted} strokeWidth={2.2} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Order ID (PK-...) or 10-digit mobile"
            placeholderTextColor={COLORS.muted}
            style={styles.searchInput}
            returnKeyType="search"
            onSubmitEditing={doSearch}
          />
          <PressableScale style={styles.findBtn} onPress={doSearch}>
            <Text style={styles.findBtnText}>Track</Text>
          </PressableScale>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={styles.body}
        refreshControl={
          <RefreshControl
            refreshing={searching}
            onRefresh={async () => {
              setSearching(true);
              if (query.trim()) setCustomResults(await fetchCustomerOrders(query.trim()));
              else await refreshOrders();
              setSearching(false);
            }}
            tintColor={COLORS.secondary}
          />
        }
      >
        {!featured ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyTitle}>No orders tracked yet</Text>
            <Text style={styles.emptySub}>
              Enter the 10-digit mobile number you used on printkarr.in or in this app to see real-time printing and rider status.
            </Text>
          </View>
        ) : (
          <>
            {/* Stitch Neighborhood Map Card */}
            <View style={styles.mapCard}>
              <View style={styles.mapInner}>
                <NeighborhoodMapArtwork />
                <View style={styles.hubBadge}>
                  <Printer size={13} color={COLORS.onSecondary} strokeWidth={2.2} />
                  <Text style={styles.hubBadgeText}>Chala Hub</Text>
                </View>

                {hasGps ? (
                  <PressableScale
                    style={styles.liveMapBtn}
                    onPress={() =>
                      Linking.openURL(
                        `https://www.openstreetmap.org/?mlat=${featured.riderLat}&mlon=${featured.riderLng}#map=16/${featured.riderLat}/${featured.riderLng}`
                      ).catch(() => {})
                    }
                  >
                    <Text style={styles.liveMapBtnText}>Live GPS Map</Text>
                    <ExternalLink size={12} color={COLORS.onSecondary} strokeWidth={2.3} />
                  </PressableScale>
                ) : (
                  <View style={styles.homeBadge}>
                    <Home size={13} color={COLORS.secondary} strokeWidth={2.3} />
                    <Text style={styles.homeBadgeText}>
                      {featured.deliveryMode === 'pickup' ? 'Desk Pickup' : 'Home'}
                    </Text>
                  </View>
                )}
              </View>
            </View>

            {/* Stitch 4-Step Minimal Timeline */}
            <View style={styles.card}>
              <View style={styles.stepGrid}>
                {TIMELINE.map((step, i) => {
                  const isDone = i < activeIdx || (featured.status === 'DELIVERED' && i === 3);
                  const isActive = i === activeIdx && featured.status !== 'DELIVERED';
                  return (
                    <View key={step.key} style={styles.stepItem}>
                      <View
                        style={[
                          styles.stepDot,
                          isDone && styles.stepDotDone,
                          isActive && styles.stepDotActive,
                        ]}
                      >
                        {isDone ? (
                          <Check size={13} color={COLORS.onSecondary} strokeWidth={2.8} />
                        ) : (
                          <Text
                            style={[
                              styles.stepNum,
                              isActive && { color: COLORS.onPrimary },
                            ]}
                          >
                            {isActive ? '•' : i + 1}
                          </Text>
                        )}
                      </View>
                      <Text
                        style={[
                          styles.stepLabel,
                          (isDone || isActive) && { color: COLORS.ink, fontWeight: '700' },
                        ]}
                      >
                        {step.label}
                      </Text>
                    </View>
                  );
                })}
              </View>
            </View>

            {/* Stitch Rider / Support Dispatch Card */}
            <View style={styles.riderCard}>
              <View style={styles.riderAvatar}>
                <Text style={styles.riderAvatarText}>PK</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.riderName}>PrintKarr Express Desk</Text>
                <Text style={styles.riderSub} numberOfLines={1}>
                  Vapi &amp; Daman • {relativeTime(featured.createdAt)}
                </Text>
              </View>
              <PressableScale
                style={styles.callCircle}
                onPress={() => Linking.openURL('tel:+919016703180').catch(() => {})}
                accessibilityLabel="Call PrintKarr desk"
              >
                <Phone size={18} color={COLORS.successInk} strokeWidth={2.2} />
              </PressableScale>
            </View>

            {/* Stitch Order Summary & 1-Tap Reprint Card */}
            <View style={styles.summaryCard}>
              <View style={{ flex: 1 }}>
                <Text style={styles.docTitle} numberOfLines={1}>
                  {featured.document}
                </Text>
                <Text style={styles.docSub}>
                  {featured.pages} pp × {featured.copies} •{' '}
                  {featured.paymentStatus === 'paid' ? 'Paid' : featured.paymentMethod.toUpperCase()}{' '}
                  {formatINR(featured.total)}
                </Text>
              </View>
              <PressableScale
                style={styles.reprintBtn}
                onPress={() => router.push('/(tabs)/print')}
              >
                <Text style={styles.reprintText}>Reprint</Text>
              </PressableScale>
            </View>

            {/* Previous Orders */}
            {rest.length > 0 && (
              <View style={{ gap: 8, marginTop: 4 }}>
                <Text style={styles.prevHead}>Previous orders ({rest.length})</Text>
                {rest.map((o) => (
                  <View key={o.id} style={styles.summaryCard}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.prevId}>
                        #{o.tokenNumber || o.id} • {o.status.replace(/_/g, ' ')}
                      </Text>
                      <Text style={styles.docSub} numberOfLines={1}>
                        {o.document} ({o.pages} pp)
                      </Text>
                    </View>
                    <Text style={styles.prevAmt}>{formatINR(o.total)}</Text>
                  </View>
                ))}
              </View>
            )}
          </>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.canvas },
  header: {
    backgroundColor: COLORS.primary,
    borderBottomLeftRadius: RADIUS.xl,
    borderBottomRightRadius: RADIUS.xl,
    paddingHorizontal: 16,
    paddingBottom: 16,
    gap: 12,
  },
  headerRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.outline,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: { fontSize: 19, fontWeight: '800', color: COLORS.onPrimary, letterSpacing: -0.2 },
  headerSub: { fontFamily: MONO_FONT, fontSize: 11.5, color: '#3B3418', marginTop: 1 },
  statusChip: {
    backgroundColor: COLORS.secondary,
    borderRadius: RADIUS.pill,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  statusChipText: { color: COLORS.onSecondary, fontSize: 11.5, fontWeight: '700' },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.md,
    paddingLeft: 12,
    paddingRight: 5,
    paddingVertical: 4,
    ...CARD_SHADOW,
  },
  searchInput: { flex: 1, fontFamily: MONO_FONT, fontSize: 12.5, color: COLORS.ink, paddingVertical: 6 },
  findBtn: {
    backgroundColor: COLORS.obsidian,
    borderRadius: RADIUS.sm,
    paddingHorizontal: 13,
    paddingVertical: 7,
  },
  findBtnText: { color: COLORS.onSecondary, fontSize: 12, fontWeight: '700' },
  body: { padding: 16, paddingBottom: 34, gap: 14 },
  emptyCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.outline,
    padding: 28,
    alignItems: 'center',
    ...CARD_SHADOW,
  },
  emptyTitle: { fontSize: 15.5, fontWeight: '700', color: COLORS.ink, marginBottom: 4 },
  emptySub: { fontSize: 13, color: COLORS.muted, textAlign: 'center', lineHeight: 19 },
  mapCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.outline,
    overflow: 'hidden',
    ...CARD_SHADOW,
  },
  mapInner: { height: 205, position: 'relative' },
  hubBadge: {
    position: 'absolute',
    top: 12,
    left: 12,
    backgroundColor: COLORS.obsidian,
    borderRadius: RADIUS.pill,
    paddingHorizontal: 11,
    paddingVertical: 6,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  hubBadgeText: { color: COLORS.onSecondary, fontSize: 11.5, fontWeight: '700' },
  homeBadge: {
    position: 'absolute',
    bottom: 12,
    right: 12,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    borderColor: COLORS.outline,
    paddingHorizontal: 11,
    paddingVertical: 6,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    ...CARD_SHADOW,
  },
  homeBadgeText: { color: COLORS.ink, fontSize: 11.5, fontWeight: '700' },
  liveMapBtn: {
    position: 'absolute',
    bottom: 12,
    right: 12,
    backgroundColor: COLORS.secondary,
    borderRadius: RADIUS.pill,
    paddingHorizontal: 12,
    paddingVertical: 7,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  liveMapBtnText: { color: COLORS.onSecondary, fontSize: 12, fontWeight: '700' },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.outline,
    padding: 14,
    ...CARD_SHADOW,
  },
  stepGrid: { flexDirection: 'row', justifyContent: 'space-between' },
  stepItem: { flex: 1, alignItems: 'center', gap: 5 },
  stepDot: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: COLORS.surfaceContainer,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepDotDone: { backgroundColor: COLORS.secondary },
  stepDotActive: { backgroundColor: COLORS.primary },
  stepNum: { fontSize: 12, fontWeight: '700', color: COLORS.muted },
  stepLabel: { fontSize: 11.5, color: COLORS.muted, fontWeight: '500' },
  riderCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.outline,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    ...CARD_SHADOW,
  },
  riderAvatar: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: COLORS.primarySoft,
    borderWidth: 1.5,
    borderColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  riderAvatarText: { fontSize: 14, fontWeight: '800', color: COLORS.onPrimary },
  riderName: { fontSize: 15, fontWeight: '700', color: COLORS.ink },
  riderSub: { fontSize: 12.5, color: COLORS.muted, marginTop: 2 },
  callCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.secondarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  summaryCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.outline,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    ...CARD_SHADOW,
  },
  docTitle: { fontSize: 14.5, fontWeight: '700', color: COLORS.ink },
  docSub: { fontSize: 12.5, color: COLORS.muted, marginTop: 2 },
  reprintBtn: {
    borderWidth: 1,
    borderColor: COLORS.secondary,
    backgroundColor: COLORS.secondarySoft,
    borderRadius: RADIUS.md,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  reprintText: { fontSize: 12.5, fontWeight: '700', color: COLORS.successInk },
  prevHead: { fontSize: 14, fontWeight: '700', color: COLORS.ink },
  prevId: { fontFamily: MONO_FONT, fontSize: 12.5, fontWeight: '700', color: COLORS.ink },
  prevAmt: { fontFamily: MONO_FONT, fontSize: 14, fontWeight: '700', color: COLORS.ink },
});
