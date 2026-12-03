import React, { useEffect, useRef, useState } from 'react';
import { Alert, FlatList, RefreshControl, StyleSheet, Switch, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as Location from 'expo-location';
import { MessageCircle, Navigation, PackageCheck, Phone, Radio } from 'lucide-react-native';
import { useFeed } from '../../src/api/FeedContext';
import {
  ActionChip,
  EmptyBox,
  MetricStrip,
  openGoogleMapsDirections,
  openPhoneCall,
  openWhatsApp,
} from '../../src/ui/ActionPrimitives';
import { OrderCard } from '../../src/ui/OrderCard';
import { SwipeAction } from '../../src/ui/SwipeAction';
import { COLORS, formatINR, RADIUS } from '../../src/ui/tokens';

export default function RiderDeliveriesScreen() {
  const { data, refreshing, error, refresh, mutate } = useFeed();
  const [liveGps, setLiveGps] = useState(false);
  const [lastPing, setLastPing] = useState<string>('');
  const [busyId, setBusyId] = useState<string | null>(null);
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
        Alert.alert('Location permission required', 'Allow location access to share live GPS with customers.');
        return;
      }

      watchRef.current = await Location.watchPositionAsync(
        {
          accuracy: Location.Accuracy.Balanced,
          timeInterval: 8000,
          distanceInterval: 20,
        },
        (pos) => {
          mutate({
            action: 'update_location',
            lat: pos.coords.latitude,
            lng: pos.coords.longitude,
          })
            .then(() => setLastPing(new Date().toLocaleTimeString()))
            .catch(() => {});
        }
      );
    })();

    return () => {
      active = false;
      stopWatch();
    };
  }, [liveGps, mutate]);

  const orders = (data?.orders || []).filter((o) => o.status !== 'CANCELLED' && o.status !== 'REFUNDED');

  const pickupOrder = async (orderId: string) => {
    setBusyId(orderId);
    try {
      let coords: { lat?: number; lng?: number } = {};
      try {
        const perm = await Location.getForegroundPermissionsAsync();
        if (perm.granted) {
          const cur = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
          coords = { lat: cur.coords.latitude, lng: cur.coords.longitude };
        }
      } catch {}
      await mutate({ action: 'pickup_order', orderId, ...coords });
    } catch (e: any) {
      Alert.alert('Could not start delivery', e?.message || 'Retry');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <FlatList
        data={orders}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={COLORS.ink} />
        }
        ListHeaderComponent={
          <View>
            <Text style={styles.title}>Delivery Dispatch</Text>
            <Text style={styles.subtitle}>Vapi &amp; Daman print deliveries</Text>

            <MetricStrip
              items={[
                { label: 'Active', value: String(data?.stats?.activeDeliveries || 0), tone: 'accent' },
                { label: 'Delivered', value: String(data?.stats?.deliveredToday || 0), tone: 'mint' },
                { label: 'COD Cash', value: formatINR(data?.stats?.codCollectedToday || 0) },
              ]}
            />

            <View style={styles.gpsCard}>
              <Radio size={18} color={liveGps ? COLORS.mintInk : COLORS.muted} strokeWidth={2.2} />
              <View style={{ flex: 1 }}>
                <Text style={styles.gpsTitle}>
                  {liveGps ? 'Sharing Live GPS' : 'Live GPS Tracking Off'}
                </Text>
                <Text style={styles.gpsSub}>
                  {liveGps
                    ? lastPing
                      ? `Updated at ${lastPing}`
                      : 'Sending coordinates every 8s…'
                    : 'Turn on while delivering so customers see live rider location'}
                </Text>
              </View>
              <Switch
                value={liveGps}
                trackColor={{ false: COLORS.lineStrong, true: COLORS.mintInk }}
                thumbColor={COLORS.sheet}
                onValueChange={setLiveGps}
              />
            </View>

            {Boolean(error) && (
              <View style={styles.warnBar}>
                <Text style={styles.warnText}>{error}</Text>
              </View>
            )}
          </View>
        }
        ListEmptyComponent={
          <EmptyBox
            title="No active deliveries"
            subtitle="Assigned print orders for Vapi & Daman will appear here automatically."
          />
        }
        renderItem={({ item }) => {
          const isDelivered = item.status === 'DELIVERED';
          const isOut = item.status === 'OUT_FOR_DELIVERY';
          const needsCod = item.paymentStatus !== 'paid' && item.paymentMethod === 'cod';
          const mapQuery = [item.customerAddress, item.customerArea, item.customerPin, 'India']
            .filter(Boolean)
            .join(', ');

          return (
            <OrderCard order={item} showAddress>
              {needsCod && !isDelivered && (
                <View style={styles.codBanner}>
                  <Text style={styles.codText}>
                    COLLECT CASH ON DELIVERY: {formatINR(item.total)}
                  </Text>
                </View>
              )}

              <View style={styles.row}>
                {Boolean(item.customerPhone) && (
                  <ActionChip
                    label="Call"
                    variant="primary"
                    icon={<Phone size={14} color={COLORS.paper} strokeWidth={2.2} />}
                    onPress={() => openPhoneCall(item.customerPhone)}
                  />
                )}
                {Boolean(mapQuery) && (
                  <ActionChip
                    label="Navigate"
                    variant="accent"
                    icon={<Navigation size={14} color={COLORS.paper} strokeWidth={2.2} />}
                    onPress={() => openGoogleMapsDirections(mapQuery)}
                  />
                )}
                {Boolean(item.customerPhone) && (
                  <ActionChip
                    label="WhatsApp"
                    variant="mint"
                    icon={<MessageCircle size={14} color={COLORS.mintInk} strokeWidth={2.1} />}
                    onPress={() =>
                      openWhatsApp(
                        item.customerPhone,
                        `Hello ${item.customerName}, I am on the way with your PrintKarr order ${item.id}.`
                      )
                    }
                  />
                )}
              </View>

              {!isDelivered && !isOut && (
                <ActionChip
                  label={busyId === item.id ? 'Starting…' : 'Picked Up · Start Delivery'}
                  variant="primary"
                  disabled={busyId === item.id}
                  icon={<PackageCheck size={15} color={COLORS.paper} strokeWidth={2.2} />}
                  onPress={() => pickupOrder(item.id)}
                />
              )}

              {isOut && (
                <SwipeAction
                  label={needsCod ? `Slide · Collect ${formatINR(item.total)} & Deliver` : 'Slide to Mark Delivered'}
                  doneLabel="Delivered"
                  accentColor={COLORS.mintInk}
                  onConfirm={async () => {
                    await mutate({
                      action: 'deliver_order',
                      orderId: item.id,
                      codCollected: true,
                    });
                  }}
                />
              )}
            </OrderCard>
          );
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.paper },
  list: { padding: 16, paddingBottom: 32 },
  title: { fontSize: 22, fontWeight: '800', color: COLORS.ink, letterSpacing: -0.4 },
  subtitle: { fontSize: 12.5, color: COLORS.muted, marginTop: 2, marginBottom: 14 },
  gpsCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: COLORS.sheet,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.line,
    padding: 12,
    marginBottom: 14,
  },
  gpsTitle: { fontSize: 13.5, fontWeight: '800', color: COLORS.ink },
  gpsSub: { fontSize: 11.5, color: COLORS.muted, marginTop: 2 },
  warnBar: {
    backgroundColor: COLORS.butter,
    borderRadius: RADIUS.sm,
    padding: 10,
    marginBottom: 10,
  },
  warnText: { fontSize: 12, color: COLORS.butterInk, fontWeight: '600' },
  codBanner: {
    backgroundColor: COLORS.butter,
    borderRadius: RADIUS.sm,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  codText: { fontSize: 12.5, fontWeight: '800', color: COLORS.butterInk },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
});
