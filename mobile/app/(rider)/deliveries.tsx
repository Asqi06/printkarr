import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Alert, RefreshControl, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Location from 'expo-location';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import {
  Check,
  Clock,
  FileText,
  MapPin,
  Navigation,
  Phone,
  Radio,
} from 'lucide-react-native';
import { useSession } from '../../src/api/client';
import { useFeed } from '../../src/api/FeedContext';
import {
  ActionChip,
  EmptyBox,
  openGoogleMapsDirections,
  openPhoneCall,
} from '../../src/ui/ActionPrimitives';
import { SwipeAction } from '../../src/ui/SwipeAction';
import { CARD_SHADOW, COLORS, formatINR, getSlaInfo, MONO_FONT, RADIUS } from '../../src/ui/tokens';

function RouteMapBanner({ liveGps, lastPing }: { liveGps: boolean; lastPing: string }) {
  return (
    <View style={styles.mapWrap}>
      <Svg width="100%" height="100%" viewBox="0 0 360 160" preserveAspectRatio="xMidYMid slice">
        <Rect x="0" y="0" width="360" height="160" fill="#EEF2F8" />
        {/* Crisp city road grid */}
        <Path d="M0 36 H360 M0 88 H360 M0 132 H360" stroke="#DCE3EE" strokeWidth="8" />
        <Path d="M58 0 V160 M162 0 V160 M274 0 V160" stroke="#DCE3EE" strokeWidth="8" />
        <Path d="M0 36 H360 M0 88 H360 M58 0 V160 M274 0 V160" stroke="#FFFFFF" strokeWidth="2.5" />
        {/* Active delivery route polyline */}
        <Path
          d="M 68 124 C 110 124, 128 88, 178 88 C 232 88, 240 44, 290 44"
          stroke="#0C831F"
          strokeWidth="4.5"
          strokeLinecap="round"
          strokeDasharray="9 6"
          fill="none"
        />
        {/* Hub pickup pin */}
        <Circle cx="68" cy="124" r="11" fill="#E8F5E9" />
        <Circle cx="68" cy="124" r="6" fill="#0C831F" />
        {/* Customer drop pin */}
        <Circle cx="290" cy="44" r="13" fill="#FFF8E1" />
        <Circle cx="290" cy="44" r="7" fill="#F8CB46" stroke="#1C1C1C" strokeWidth="2" />
      </Svg>

      <View style={styles.mapPill}>
        <Radio size={13} color={liveGps ? COLORS.success : COLORS.muted} strokeWidth={2.4} />
        <Text style={styles.mapPillText}>
          {liveGps ? (lastPing ? `GPS Live • ${lastPing}` : 'GPS Broadcasting') : 'Vapi & Daman Route'}
        </Text>
      </View>
    </View>
  );
}

export default function RiderActiveDeliveryScreen() {
  const insets = useSafeAreaInsets();
  const { session } = useSession();
  const { data, refreshing, error, refresh, mutate } = useFeed();
  const [liveGps, setLiveGps] = useState(false);
  const [lastPing, setLastPing] = useState('');
  const watchRef = useRef<Location.LocationSubscription | null>(null);

  useEffect(() => {
    let active = true;
    const stopWatch = () => {
      watchRef.current?.remove();
      watchRef.current = null;
    };
    if (!liveGps) {
      stopWatch();
      return;
    }

    (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (!active) return;
      if (status !== 'granted') {
        setLiveGps(false);
        Alert.alert('Location needed', 'Enable location permission to stream live rider GPS.');
        return;
      }
      watchRef.current = await Location.watchPositionAsync(
        { accuracy: Location.Accuracy.Balanced, timeInterval: 8000, distanceInterval: 20 },
        (pos) => {
          mutate({
            action: 'update_location',
            lat: pos.coords.latitude,
            lng: pos.coords.longitude,
          })
            .then(() => setLastPing(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })))
            .catch(() => {});
        }
      );
    })();

    return () => {
      active = false;
      stopWatch();
    };
  }, [liveGps, mutate]);

  const activeOrder = useMemo(() => {
    const orders = data?.orders || [];
    return (
      orders.find((o) => o.status === 'OUT_FOR_DELIVERY') ||
      orders.find((o) => o.status === 'RIDER_ASSIGNED') ||
      orders.find((o) => !['DELIVERED', 'CANCELLED', 'REFUNDED'].includes(o.status)) ||
      null
    );
  }, [data]);

  const initials = (session?.profile?.name || 'PK')
    .split(' ')
    .map((s) => s[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const sla = activeOrder ? getSlaInfo(activeOrder.createdAt, activeOrder.status) : null;
  const needsCod = activeOrder
    ? activeOrder.paymentStatus !== 'paid' && activeOrder.paymentMethod === 'cod'
    : false;
  const mapQuery = activeOrder
    ? [activeOrder.customerAddress, activeOrder.customerArea, activeOrder.customerPin, 'India']
        .filter(Boolean)
        .join(', ')
    : '';

  return (
    <View style={styles.root}>
      {/* Stitch Obsidian Rider Top Bar */}
      <View style={[styles.header, { paddingTop: Math.max(insets.top + 10, 42) }]}>
        <View style={styles.headerLeft}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{initials}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <View style={styles.nameRow}>
              <Text style={styles.headerName} numberOfLines={1}>
                {session?.profile?.name || 'PrintKarr Rider'}
              </Text>
              <View style={styles.onlinePill}>
                <Text style={styles.onlineText}>Online</Text>
              </View>
            </View>
            <Text style={styles.headerSub} numberOfLines={1}>
              Vapi &amp; Daman • {data?.stats?.deliveredToday || 0} trips today
            </Text>
          </View>
        </View>

        <View style={styles.headerRight}>
          <Text style={styles.todayLabel}>COD Today</Text>
          <Text style={styles.todayVal}>{formatINR(data?.stats?.codCollectedToday || 0)}</Text>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={styles.body}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={COLORS.secondary} />
        }
      >
        {Boolean(error) && (
          <View style={styles.warnBar}>
            <Text style={styles.warnText}>{error}</Text>
          </View>
        )}

        {!activeOrder ? (
          <View style={{ gap: 14 }}>
            <EmptyBox
              title="No active delivery right now"
              subtitle="Check the Pickup Queue tab to accept ready print orders in Vapi & Daman."
            />
            <ActionChip
              label="Open Pickup Queue"
              variant="primary"
              onPress={() => router.push('/(rider)/queue')}
            />
          </View>
        ) : (
          <>
            {/* Stitch Warm Yellow SLA Countdown Strip */}
            <View style={styles.slaStrip}>
              <View style={styles.slaLeft}>
                <Clock size={16} color={COLORS.successInk} strokeWidth={2.2} />
                <Text style={styles.slaTitle} numberOfLines={1}>
                  Order #{activeOrder.id} • 10-min SLA
                </Text>
              </View>
              <Text
                style={[
                  styles.slaTimer,
                  sla?.tone === 'over' && { color: COLORS.error },
                ]}
              >
                {sla?.label || 'Active'}
              </Text>
            </View>

            {/* Stitch Route Map + 2-Stop Timeline Card */}
            <View style={styles.routeCard}>
              <RouteMapBanner liveGps={liveGps} lastPing={lastPing} />

              <View style={styles.routeBody}>
                {/* GPS Broadcast Toggle Strip */}
                <View style={styles.gpsRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.gpsLabel}>Share Live Customer GPS</Text>
                    <Text style={styles.gpsSub}>Updates printkarr.in/track every 8s</Text>
                  </View>
                  <Switch
                    value={liveGps}
                    trackColor={{ false: COLORS.outlineStrong, true: COLORS.secondary }}
                    thumbColor={COLORS.surface}
                    onValueChange={setLiveGps}
                  />
                </View>

                {/* Stop 1: Pickup */}
                <View style={styles.stopRow}>
                  <View style={styles.stopCheck}>
                    <Check size={14} color={COLORS.successInk} strokeWidth={2.6} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.stopKickerGreen}>
                      {activeOrder.status === 'OUT_FOR_DELIVERY' ? 'Picked up' : 'Pickup hub'}
                    </Text>
                    <Text style={styles.stopTitle} numberOfLines={1}>
                      {activeOrder.deliveryZone || 'PrintKarr Chala Hub, Vapi'}
                    </Text>
                  </View>
                </View>

                {/* Stop 2: Drop-off */}
                <View style={styles.stopRow}>
                  <View style={styles.stopPin}>
                    <MapPin size={14} color={COLORS.onPrimary} strokeWidth={2.4} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.stopKicker}>
                      Drop-off • {needsCod ? `Collect ${formatINR(activeOrder.total)} Cash` : 'Prepaid'}
                    </Text>
                    <Text style={styles.stopTitle}>{activeOrder.customerName}</Text>
                    <Text style={styles.stopAddr}>
                      {[activeOrder.customerAddress, activeOrder.customerArea, activeOrder.customerPin]
                        .filter(Boolean)
                        .join(', ') || activeOrder.deliveryZone}
                    </Text>
                  </View>
                </View>

                {/* Stitch 2-Column Rounded-Full Outline Actions */}
                <View style={styles.twoCol}>
                  <ActionChip
                    label="Call"
                    variant="outline"
                    fullWidth
                    icon={<Phone size={15} color={COLORS.successInk} strokeWidth={2.2} />}
                    onPress={() => openPhoneCall(activeOrder.customerPhone)}
                  />
                  <ActionChip
                    label="Navigate"
                    variant="outline"
                    fullWidth
                    icon={<Navigation size={15} color={COLORS.successInk} strokeWidth={2.2} />}
                    onPress={() => openGoogleMapsDirections(mapQuery)}
                  />
                </View>
              </View>
            </View>

            {/* Stitch Package Manifest Card */}
            <View style={{ gap: 8 }}>
              <Text style={styles.sectionTitle}>Package details</Text>
              <View style={styles.manifestCard}>
                <View style={styles.manifestIcon}>
                  <FileText size={20} color={COLORS.ink} strokeWidth={2} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.manifestTitle} numberOfLines={1}>
                    {activeOrder.pages} pp {activeOrder.printType.toUpperCase()} • {activeOrder.copies}x
                  </Text>
                  <Text style={styles.manifestSub} numberOfLines={1}>
                    {activeOrder.document}
                  </Text>
                </View>
                <View
                  style={[
                    styles.payBadge,
                    { backgroundColor: needsCod ? COLORS.warningSoft : COLORS.successSoft },
                  ]}
                >
                  <Text
                    style={[
                      styles.payBadgeText,
                      { color: needsCod ? COLORS.warningInk : COLORS.successInk },
                    ]}
                  >
                    {needsCod ? `COD ${formatINR(activeOrder.total)}` : 'Prepaid'}
                  </Text>
                </View>
              </View>
            </View>

            {/* Primary Action: Start Delivery OR Blinkit Yellow Swipe to Mark Delivered */}
            {activeOrder.status !== 'OUT_FOR_DELIVERY' ? (
              <ActionChip
                label="Picked Up • Start Delivery"
                variant="primary"
                onPress={async () => {
                  await mutate({ action: 'pickup_order', orderId: activeOrder.id });
                }}
              />
            ) : (
              <SwipeAction
                label={
                  needsCod
                    ? `Slide • Collect ${formatINR(activeOrder.total)} & Deliver`
                    : 'Slide • Mark Order Delivered'
                }
                doneLabel="Delivered"
                accentColor={COLORS.primary}
                textColor={COLORS.onPrimary}
                onConfirm={async () => {
                  await mutate({
                    action: 'deliver_order',
                    orderId: activeOrder.id,
                    codCollected: true,
                  });
                }}
              />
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
    backgroundColor: COLORS.obsidian,
    borderBottomLeftRadius: RADIUS.xl,
    borderBottomRightRadius: RADIUS.xl,
    paddingHorizontal: 16,
    paddingBottom: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.obsidianCard,
    borderWidth: 2,
    borderColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { fontSize: 13.5, fontWeight: '800', color: COLORS.primary },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  headerName: { fontSize: 15.5, fontWeight: '700', color: COLORS.onSecondary, flexShrink: 1 },
  onlinePill: {
    backgroundColor: COLORS.primary,
    borderRadius: RADIUS.pill,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  onlineText: { fontSize: 10.5, fontWeight: '700', color: COLORS.onPrimary },
  headerSub: { fontSize: 12.5, color: COLORS.obsidianSub, marginTop: 2 },
  headerRight: { alignItems: 'flex-end' },
  todayLabel: { fontSize: 11, color: COLORS.obsidianSub },
  todayVal: {
    fontFamily: MONO_FONT,
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.onSecondary,
    fontVariant: ['tabular-nums'],
  },
  body: { padding: 16, paddingBottom: 112, gap: 16 },
  warnBar: { backgroundColor: COLORS.warningSoft, borderRadius: RADIUS.md, padding: 10 },
  warnText: { fontSize: 12, fontWeight: '600', color: COLORS.warningInk },
  slaStrip: {
    backgroundColor: COLORS.primarySoft,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.outline,
    paddingHorizontal: 12,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  slaLeft: { flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 },
  slaTitle: { fontSize: 12.5, fontWeight: '700', color: COLORS.successInk, flex: 1 },
  slaTimer: {
    fontFamily: MONO_FONT,
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.successInk,
    fontVariant: ['tabular-nums'],
  },
  routeCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.outline,
    overflow: 'hidden',
    ...CARD_SHADOW,
  },
  mapWrap: {
    height: 158,
    width: '100%',
    backgroundColor: COLORS.surfaceLow,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.outline,
    position: 'relative',
  },
  mapPill: {
    position: 'absolute',
    top: 12,
    left: 12,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    borderColor: COLORS.outline,
    paddingHorizontal: 11,
    paddingVertical: 6,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    ...CARD_SHADOW,
  },
  mapPillText: { fontFamily: MONO_FONT, fontSize: 11.5, fontWeight: '600', color: COLORS.ink },
  routeBody: { padding: 16, gap: 14 },
  gpsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.surfaceLow,
    borderRadius: RADIUS.md,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  gpsLabel: { fontSize: 12.5, fontWeight: '700', color: COLORS.ink },
  gpsSub: { fontSize: 11, color: COLORS.muted },
  stopRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  stopCheck: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: COLORS.successSoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  stopPin: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  stopKickerGreen: { fontSize: 11.5, fontWeight: '600', color: COLORS.success },
  stopKicker: { fontSize: 11.5, fontWeight: '600', color: COLORS.successInk },
  stopTitle: { fontSize: 15, fontWeight: '600', color: COLORS.ink, marginTop: 1 },
  stopAddr: { fontSize: 13, color: COLORS.muted, marginTop: 2, lineHeight: 18 },
  twoCol: { flexDirection: 'row', gap: 8, paddingTop: 2 },
  sectionTitle: { fontSize: 17, fontWeight: '700', color: COLORS.ink },
  manifestCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.outline,
    padding: 15,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    ...CARD_SHADOW,
  },
  manifestIcon: {
    width: 44,
    height: 44,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.surfaceLow,
    borderWidth: 1,
    borderColor: COLORS.outline,
    alignItems: 'center',
    justifyContent: 'center',
  },
  manifestTitle: { fontSize: 14, fontWeight: '700', color: COLORS.ink },
  manifestSub: { fontSize: 12.5, color: COLORS.muted, marginTop: 2 },
  payBadge: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: RADIUS.pill },
  payBadgeText: { fontSize: 11.5, fontWeight: '700' },
});
