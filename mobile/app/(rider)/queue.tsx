import React, { useState } from 'react';
import { Alert, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useSession } from '../../src/api/client';
import { useFeed } from '../../src/api/FeedContext';
import { ActionChip, EmptyBox } from '../../src/ui/ActionPrimitives';
import { CARD_SHADOW, COLORS, formatINR, MONO_FONT, RADIUS, statusTone } from '../../src/ui/tokens';

export default function RiderPickupQueueScreen() {
  const insets = useSafeAreaInsets();
  const { session } = useSession();
  const { data, refreshing, refresh, mutate } = useFeed();
  const [busyId, setBusyId] = useState<string | null>(null);

  const pickups = (data?.orders || []).filter(
    (o) => !['DELIVERED', 'CANCELLED', 'REFUNDED'].includes(o.status)
  );

  const initials = (session?.profile?.name || 'PK')
    .split(' ')
    .map((s) => s[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const acceptPickup = async (orderId: string) => {
    setBusyId(orderId);
    try {
      await mutate({ action: 'pickup_order', orderId });
      router.push('/(rider)/deliveries');
    } catch (e: any) {
      Alert.alert('Could not accept pickup', e?.message || 'Retry');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <View style={styles.root}>
      {/* Stitch Obsidian Rider Header */}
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
              Nearby print pickups • Vapi &amp; Daman
            </Text>
          </View>
        </View>
        <View style={styles.headerRight}>
          <Text style={styles.todayLabel}>Active</Text>
          <Text style={styles.todayVal}>{pickups.length} jobs</Text>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={styles.body}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={COLORS.secondary} />
        }
      >
        <View style={styles.sectionHead}>
          <Text style={styles.sectionTitle}>Nearby print pickups</Text>
          <Text style={styles.readyCount}>{pickups.length} ready</Text>
        </View>

        {pickups.length === 0 ? (
          <EmptyBox
            title="No pickups waiting"
            subtitle="New Vapi & Daman doorstep deliveries appear here automatically."
          />
        ) : (
          pickups.map((order) => {
            const tone = statusTone(order.status);
            const isPacked = ['PRINTED', 'READY_FOR_PICKUP', 'RIDER_ASSIGNED', 'OUT_FOR_DELIVERY'].includes(
              order.status
            );
            return (
              <View key={order.id} style={styles.card}>
                <View style={styles.cardTop}>
                  <View style={{ flex: 1 }}>
                    <View style={styles.idRow}>
                      <Text style={styles.orderId}>#{order.id}</Text>
                      <View style={[styles.pill, { backgroundColor: tone.bg }]}>
                        <Text style={[styles.pillText, { color: tone.fg }]}>{tone.label}</Text>
                      </View>
                    </View>
                    <Text style={styles.routeTitle} numberOfLines={1}>
                      Chala Hub → {order.customerArea || order.deliveryZone}
                    </Text>
                    <Text style={styles.routeSub} numberOfLines={1}>
                      {order.customerName} • {order.pages} pp ({order.printType.toUpperCase()})
                    </Text>
                  </View>
                  <View style={styles.rightCol}>
                    <Text style={styles.amt}>{formatINR(order.total)}</Text>
                    <Text style={styles.amtLabel}>
                      {order.paymentStatus === 'paid' ? 'Prepaid' : 'COD'}
                    </Text>
                  </View>
                </View>

                <ActionChip
                  label={
                    order.status === 'OUT_FOR_DELIVERY'
                      ? 'Open Active Delivery'
                      : isPacked
                        ? 'Accept Pickup'
                        : 'Pre-claim Order'
                  }
                  variant={isPacked ? 'primary' : 'outline'}
                  disabled={busyId === order.id}
                  onPress={() =>
                    order.status === 'OUT_FOR_DELIVERY'
                      ? router.push('/(rider)/deliveries')
                      : acceptPickup(order.id)
                  }
                />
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
  body: { padding: 16, paddingBottom: 112, gap: 12 },
  sectionHead: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' },
  sectionTitle: { fontSize: 17, fontWeight: '700', color: COLORS.ink },
  readyCount: { fontFamily: MONO_FONT, fontSize: 12.5, fontWeight: '700', color: COLORS.successInk },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.outline,
    padding: 16,
    gap: 14,
    ...CARD_SHADOW,
  },
  cardTop: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 10 },
  idRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  orderId: { fontFamily: MONO_FONT, fontSize: 12.5, fontWeight: '700', color: COLORS.muted },
  pill: { paddingHorizontal: 8, paddingVertical: 2.5, borderRadius: RADIUS.pill },
  pillText: { fontSize: 11, fontWeight: '700' },
  routeTitle: { fontSize: 15, fontWeight: '600', color: COLORS.ink, marginTop: 5 },
  routeSub: { fontSize: 13, color: COLORS.muted, marginTop: 2 },
  rightCol: { alignItems: 'flex-end' },
  amt: {
    fontFamily: MONO_FONT,
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.ink,
    fontVariant: ['tabular-nums'],
  },
  amtLabel: { fontSize: 11.5, color: COLORS.muted, marginTop: 1 },
});
