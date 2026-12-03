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
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { ExternalLink, MapPin, MessageCircle, Search } from 'lucide-react-native';
import { fetchCustomerOrders, type CustomerOrder, useCustomer } from '../../src/api/customer';
import { PressableScale } from '../../src/ui/PressableScale';
import { CARD_SHADOW, COLORS, formatINR, MONO_FONT, RADIUS, relativeTime } from '../../src/ui/tokens';

const STEPS = [
  { key: 'CONFIRMED', label: 'Confirmed', matches: ['CREATED', 'PAYMENT_PENDING', 'CONFIRMED'] },
  { key: 'PRINTING', label: 'Printing', matches: ['PRINT_QUEUE', 'PRINTING', 'PRINTED', 'READY_FOR_PICKUP'] },
  { key: 'OUT_FOR_DELIVERY', label: 'On the way', matches: ['RIDER_ASSIGNED', 'OUT_FOR_DELIVERY'] },
  { key: 'DELIVERED', label: 'Delivered', matches: ['DELIVERED'] },
];

function getStepIndex(status: string): number {
  const idx = STEPS.findIndex((s) => s.matches.includes(status));
  return idx >= 0 ? idx : 0;
}

export default function CustomerTrackScreen() {
  const insets = useSafeAreaInsets();
  const { profile, orders, refreshOrders, saveProfile } = useCustomer();
  const [query, setQuery] = useState(profile.phone || profile.lastOrderId || '');
  const [customResults, setCustomResults] = useState<CustomerOrder[] | null>(null);
  const [searching, setSearching] = useState(false);

  const displayed = customResults ?? orders;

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

  return (
    <View style={styles.root}>
      {/* Obsidian Live Tracking Header */}
      <View style={[styles.header, { paddingTop: Math.max(insets.top + 10, 42) }]}>
        <View style={styles.headerRow}>
          <View style={styles.headerIcon}>
            <MapPin size={18} color={COLORS.onPrimary} strokeWidth={2.4} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.headerTitle}>Live Order Tracking</Text>
            <Text style={styles.headerSub}>Track by Order ID or 10-digit mobile number</Text>
          </View>
        </View>

        <View style={styles.searchBar}>
          <Search size={16} color={COLORS.muted} strokeWidth={2.2} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="PK-XXXXXX or 10-digit mobile"
            placeholderTextColor={COLORS.muted}
            style={styles.searchInput}
            returnKeyType="search"
            onSubmitEditing={doSearch}
          />
          <PressableScale style={styles.searchBtn} onPress={doSearch}>
            <Text style={styles.searchBtnText}>Check</Text>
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
              if (query.trim()) {
                setCustomResults(await fetchCustomerOrders(query.trim()));
              } else {
                await refreshOrders();
              }
              setSearching(false);
            }}
            tintColor={COLORS.secondary}
          />
        }
      >
        {displayed.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyTitle}>No orders loaded yet</Text>
            <Text style={styles.emptySub}>
              Enter the 10-digit mobile number you used on printkarr.in or in this app to track every order live.
            </Text>
          </View>
        ) : (
          displayed.map((order) => {
            const idx = getStepIndex(order.status);
            const isCancelled = order.status === 'CANCELLED' || order.status === 'PAYMENT_FAILED';
            const hasRiderGps =
              order.status === 'OUT_FOR_DELIVERY' &&
              typeof order.riderLat === 'number' &&
              typeof order.riderLng === 'number';

            return (
              <View key={order.id} style={styles.card}>
                <View style={styles.cardTop}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.orderId}>#{order.tokenNumber || order.id}</Text>
                    <Text style={styles.docTitle} numberOfLines={1}>
                      {order.document}
                    </Text>
                    <Text style={styles.meta}>
                      {order.pages} pp × {order.copies} • {order.printType.toUpperCase()} •{' '}
                      {relativeTime(order.createdAt)}
                    </Text>
                  </View>
                  <View
                    style={[
                      styles.statusPill,
                      { backgroundColor: isCancelled ? COLORS.errorSoft : COLORS.successSoft },
                    ]}
                  >
                    <Text
                      style={[
                        styles.statusText,
                        { color: isCancelled ? COLORS.errorInk : COLORS.successInk },
                      ]}
                    >
                      {order.status.replace(/_/g, ' ')}
                    </Text>
                  </View>
                </View>

                {/* 4-Step Progress Stepper */}
                {!isCancelled && (
                  <View style={styles.stepperRow}>
                    {STEPS.map((s, i) => {
                      const active = i === idx;
                      const done = i < idx;
                      return (
                        <View
                          key={s.key}
                          style={[
                            styles.stepPill,
                            done && styles.stepDone,
                            active && styles.stepActive,
                          ]}
                        >
                          <Text
                            style={[
                              styles.stepText,
                              done && { color: COLORS.successInk },
                              active && { color: COLORS.onSecondary },
                            ]}
                            numberOfLines={1}
                          >
                            {s.label}
                          </Text>
                        </View>
                      );
                    })}
                  </View>
                )}

                {/* Live Rider GPS Banner when Out For Delivery */}
                {order.status === 'OUT_FOR_DELIVERY' && (
                  <View style={styles.riderBox}>
                    <View style={styles.miniMap}>
                      <Svg width="100%" height="74" viewBox="0 0 320 74">
                        <Rect x="0" y="0" width="320" height="74" fill="#EEF2F8" rx="10" />
                        <Path d="M0 37 H320 M90 0 V74 M230 0 V74" stroke="#DCE3EE" strokeWidth="6" />
                        <Path
                          d="M 42 52 C 110 52, 130 22, 276 22"
                          stroke="#0C831F"
                          strokeWidth="4"
                          strokeDasharray="7 5"
                          fill="none"
                        />
                        <Circle cx="42" cy="52" r="7" fill="#0C831F" />
                        <Circle cx="276" cy="22" r="8" fill="#F8CB46" stroke="#1C1C1C" strokeWidth="2" />
                      </Svg>
                    </View>
                    <View style={styles.riderFoot}>
                      <Text style={styles.riderMsg}>
                        {hasRiderGps ? 'Rider GPS live right now' : 'Rider is on the way to your doorstep'}
                      </Text>
                      {hasRiderGps && (
                        <PressableScale
                          style={styles.mapBtn}
                          onPress={() =>
                            Linking.openURL(
                              `https://www.openstreetmap.org/?mlat=${order.riderLat}&mlon=${order.riderLng}#map=16/${order.riderLat}/${order.riderLng}`
                            ).catch(() => {})
                          }
                        >
                          <Text style={styles.mapBtnText}>Open Map</Text>
                          <ExternalLink size={12} color={COLORS.onSecondary} strokeWidth={2.3} />
                        </PressableScale>
                      )}
                    </View>
                  </View>
                )}

                <View style={styles.cardFoot}>
                  <Text style={styles.totalText}>
                    {formatINR(order.total)}{' '}
                    <Text style={styles.paySub}>
                      ({order.paymentStatus === 'paid' ? 'Paid' : order.paymentMethod.toUpperCase()})
                    </Text>
                  </Text>
                  <PressableScale
                    style={styles.helpBtn}
                    onPress={() =>
                      Linking.openURL(
                        `https://wa.me/919016703180?text=${encodeURIComponent(
                          `Hi PrintKarr, I need help with Order #${order.id}`
                        )}`
                      ).catch(() => {})
                    }
                  >
                    <MessageCircle size={13} color={COLORS.successInk} strokeWidth={2.2} />
                    <Text style={styles.helpText}>WhatsApp Help</Text>
                  </PressableScale>
                </View>
              </View>
            );
          })
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.canvas },
  header: {
    backgroundColor: COLORS.obsidian,
    borderBottomLeftRadius: RADIUS.xl,
    borderBottomRightRadius: RADIUS.xl,
    paddingHorizontal: 16,
    paddingBottom: 16,
    gap: 14,
  },
  headerRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  headerIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: { fontSize: 15.5, fontWeight: '700', color: COLORS.onSecondary },
  headerSub: { fontSize: 12.5, color: COLORS.obsidianSub, marginTop: 1 },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.md,
    paddingLeft: 12,
    paddingRight: 5,
    paddingVertical: 5,
    gap: 8,
  },
  searchInput: { flex: 1, fontFamily: MONO_FONT, fontSize: 13, color: COLORS.ink, paddingVertical: 6 },
  searchBtn: {
    backgroundColor: COLORS.primary,
    borderRadius: RADIUS.sm,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  searchBtnText: { fontSize: 12.5, fontWeight: '700', color: COLORS.onPrimary },
  body: { padding: 16, paddingBottom: 112, gap: 12 },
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
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.outline,
    padding: 16,
    gap: 12,
    ...CARD_SHADOW,
  },
  cardTop: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8 },
  orderId: { fontFamily: MONO_FONT, fontSize: 14, fontWeight: '700', color: COLORS.ink },
  docTitle: { fontSize: 14.5, fontWeight: '600', color: COLORS.ink, marginTop: 3 },
  meta: { fontSize: 12, color: COLORS.muted, marginTop: 2 },
  statusPill: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: RADIUS.pill },
  statusText: { fontSize: 11, fontWeight: '700' },
  stepperRow: { flexDirection: 'row', gap: 6 },
  stepPill: {
    flex: 1,
    backgroundColor: COLORS.surfaceLow,
    borderWidth: 1,
    borderColor: COLORS.outline,
    borderRadius: RADIUS.sm,
    paddingVertical: 7,
    paddingHorizontal: 4,
    alignItems: 'center',
  },
  stepDone: { backgroundColor: COLORS.successSoft, borderColor: COLORS.successSoft },
  stepActive: { backgroundColor: COLORS.obsidian, borderColor: COLORS.obsidian },
  stepText: { fontSize: 10.5, fontWeight: '700', color: COLORS.muted },
  riderBox: {
    backgroundColor: COLORS.primarySoft,
    borderRadius: RADIUS.md,
    padding: 10,
    gap: 8,
  },
  miniMap: { borderRadius: RADIUS.sm, overflow: 'hidden' },
  riderFoot: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  riderMsg: { fontSize: 12, fontWeight: '700', color: COLORS.onPrimary, flex: 1 },
  mapBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.secondary,
    borderRadius: RADIUS.pill,
    paddingHorizontal: 11,
    paddingVertical: 6,
  },
  mapBtnText: { fontSize: 11.5, fontWeight: '700', color: COLORS.onSecondary },
  cardFoot: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: COLORS.outline,
    paddingTop: 10,
  },
  totalText: { fontFamily: MONO_FONT, fontSize: 15, fontWeight: '700', color: COLORS.ink },
  paySub: { fontSize: 12, fontWeight: '500', color: COLORS.muted },
  helpBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: COLORS.successSoft,
    borderRadius: RADIUS.pill,
    paddingHorizontal: 11,
    paddingVertical: 6,
  },
  helpText: { fontSize: 12, fontWeight: '700', color: COLORS.successInk },
});
