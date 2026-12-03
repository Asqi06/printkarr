import React, { useMemo, useState } from 'react';
import { Alert, FlatList, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  Bike,
  CheckCircle2,
  ClipboardList,
  Download,
  MessageCircle,
  Phone,
  Printer,
  Truck,
} from 'lucide-react-native';
import { getMobileFileUrl, type MobileOrder, useSession } from '../../src/api/client';
import { useFeed } from '../../src/api/FeedContext';
import {
  ActionChip,
  EmptyBox,
  FilterBar,
  LivePulseBadge,
  openDocumentUrl,
  openPhoneCall,
  openWhatsApp,
} from '../../src/ui/ActionPrimitives';
import { OrderCard } from '../../src/ui/OrderCard';
import { COLORS, RADIUS } from '../../src/ui/tokens';

export default function AdminOrdersScreen() {
  const insets = useSafeAreaInsets();
  const { session } = useSession();
  const { data, refreshing, error, refresh, mutate } = useFeed();
  const [filter, setFilter] = useState<'active' | 'storefront' | 'all' | 'done'>('active');
  const [busyId, setBusyId] = useState<string | null>(null);

  const orders = data?.orders || [];
  const riders = data?.riders || [];

  const counts = useMemo(() => {
    const storefront = orders.filter((o) => !o.shopId).length;
    const active = orders.filter(
      (o) => !['DELIVERED', 'CANCELLED', 'REFUNDED', 'PAYMENT_FAILED'].includes(o.status)
    ).length;
    const done = orders.filter((o) => o.status === 'DELIVERED').length;
    return { all: orders.length, storefront, active, done };
  }, [orders]);

  const filtered = useMemo(() => {
    if (filter === 'storefront') return orders.filter((o) => !o.shopId);
    if (filter === 'active') {
      return orders.filter(
        (o) => !['DELIVERED', 'CANCELLED', 'REFUNDED', 'PAYMENT_FAILED'].includes(o.status)
      );
    }
    if (filter === 'done') return orders.filter((o) => o.status === 'DELIVERED');
    return orders;
  }, [orders, filter]);

  const runAction = async (orderId: string, payload: Record<string, unknown>) => {
    setBusyId(orderId);
    try {
      await mutate(payload);
    } catch (e: any) {
      Alert.alert('Action failed', e?.message || 'Please retry.');
    } finally {
      setBusyId(null);
    }
  };

  const assignRiderPrompt = (order: MobileOrder) => {
    if (!riders.length) {
      Alert.alert('No riders found', 'Sign in with a Rider account or assign yourself.');
      return;
    }
    Alert.alert(`Assign rider for #${order.id}`, 'Choose delivery partner:', [
      ...riders.slice(0, 4).map((r) => ({
        text: `${r.name}${r.role === 'admin' ? ' (You)' : ''}`,
        onPress: () => runAction(order.id, { action: 'assign_rider', orderId: order.id, riderId: r.id }),
      })),
      { text: 'Cancel', style: 'cancel' },
    ]);
  };

  return (
    <View style={styles.root}>
      {/* Sticky Obsidian Header with Embedded Yellow/White Filter Pills */}
      <View style={[styles.header, { paddingTop: Math.max(insets.top + 10, 42) }]}>
        <View style={styles.headerRow}>
          <View style={styles.headerLeft}>
            <View style={styles.headerIcon}>
              <ClipboardList size={18} color={COLORS.onPrimary} strokeWidth={2.4} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.headerTitle}>Live Orders</Text>
              <Text style={styles.headerSub}>Storefront &amp; partner hubs</Text>
            </View>
          </View>
          <LivePulseBadge label="Live" online={!error} />
        </View>

        <FilterBar
          onDark
          active={filter}
          onChange={(k) => setFilter(k as any)}
          options={[
            { key: 'active', label: 'Active', count: counts.active },
            { key: 'storefront', label: 'Website', count: counts.storefront },
            { key: 'all', label: 'All', count: counts.all },
            { key: 'done', label: 'Done', count: counts.done },
          ]}
        />
      </View>

      <FlatList
        data={filtered}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={COLORS.secondary} />
        }
        ListEmptyComponent={
          <EmptyBox
            title="No orders in this view"
            subtitle="New website and shop counter orders appear here in real time with a loud alert."
          />
        }
        renderItem={({ item }) => {
          const isDone = item.status === 'DELIVERED' || item.status === 'CANCELLED';
          const isBusy = busyId === item.id;
          return (
            <OrderCard order={item} showShopTag showAddress>
              {/* Primary 2-col row matching Stitch button hierarchy */}
              <View style={styles.twoCol}>
                {session && (
                  <ActionChip
                    label="Print PDF"
                    variant="outline"
                    fullWidth
                    icon={<Download size={15} color={COLORS.successInk} strokeWidth={2.2} />}
                    onPress={() => openDocumentUrl(getMobileFileUrl(session, item.id))}
                  />
                )}
                {!isDone && (
                  <ActionChip
                    label="Auto-Print"
                    variant="primary"
                    fullWidth
                    disabled={isBusy}
                    icon={<Printer size={15} color={COLORS.onSecondary} strokeWidth={2.2} />}
                    onPress={() => runAction(item.id, { action: 'send_to_pilot_printer', orderId: item.id })}
                  />
                )}
              </View>

              {/* Secondary quick ops row */}
              <View style={styles.wrapRow}>
                {Boolean(item.customerPhone) && (
                  <ActionChip
                    label="Call"
                    variant="outline"
                    icon={<Phone size={14} color={COLORS.successInk} strokeWidth={2.1} />}
                    onPress={() => openPhoneCall(item.customerPhone)}
                  />
                )}
                {Boolean(item.customerPhone) && (
                  <ActionChip
                    label="WhatsApp"
                    variant="soft"
                    icon={<MessageCircle size={14} color={COLORS.successInk} strokeWidth={2.1} />}
                    onPress={() =>
                      openWhatsApp(
                        item.customerPhone,
                        `Hi ${item.customerName}, your PrintKarr order ${item.id} (${item.document}) is ${item.status.replace(/_/g, ' ')}. Track: https://printkarr.in/track?order=${item.id}`
                      )
                    }
                  />
                )}
                {!isDone && item.deliveryMode !== 'pickup' && (
                  <ActionChip
                    label={item.riderId ? 'Reassign' : 'Assign Rider'}
                    variant="outline"
                    disabled={isBusy}
                    icon={<Bike size={14} color={COLORS.ink} strokeWidth={2.1} />}
                    onPress={() => assignRiderPrompt(item)}
                  />
                )}
                {!isDone && item.status !== 'OUT_FOR_DELIVERY' && item.deliveryMode !== 'pickup' && (
                  <ActionChip
                    label="Dispatch"
                    variant="outline"
                    disabled={isBusy}
                    icon={<Truck size={14} color={COLORS.ink} strokeWidth={2.1} />}
                    onPress={() =>
                      runAction(item.id, { action: 'update_status', orderId: item.id, status: 'OUT_FOR_DELIVERY' })
                    }
                  />
                )}
                {!isDone && item.paymentStatus !== 'paid' && (
                  <ActionChip
                    label="Mark Paid"
                    variant="outline"
                    disabled={isBusy}
                    onPress={() => runAction(item.id, { action: 'mark_paid', orderId: item.id })}
                  />
                )}
                {!isDone && (
                  <ActionChip
                    label="Delivered"
                    variant="soft"
                    disabled={isBusy}
                    icon={<CheckCircle2 size={14} color={COLORS.successInk} strokeWidth={2.2} />}
                    onPress={() =>
                      runAction(item.id, { action: 'update_status', orderId: item.id, status: 'DELIVERED' })
                    }
                  />
                )}
              </View>
            </OrderCard>
          );
        }}
      />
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
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 },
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
  list: { padding: 16, paddingBottom: 112 },
  twoCol: { flexDirection: 'row', gap: 8 },
  wrapRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
});
