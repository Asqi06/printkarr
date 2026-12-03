import React, { useMemo, useState } from 'react';
import {
  Alert,
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  Bike,
  CheckCircle2,
  FileDown,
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
  MetricStrip,
  openDocumentUrl,
  openPhoneCall,
  openWhatsApp,
} from '../../src/ui/ActionPrimitives';
import { OrderCard } from '../../src/ui/OrderCard';
import { COLORS, formatINR } from '../../src/ui/tokens';

export default function AdminOrdersScreen() {
  const { session } = useSession();
  const { data, refreshing, error, refresh, mutate } = useFeed();
  const [filter, setFilter] = useState<'all' | 'storefront' | 'active' | 'done'>('active');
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
    Alert.alert(
      `Assign rider for ${order.id}`,
      'Choose who will deliver this print order:',
      [
        ...riders.slice(0, 4).map((r) => ({
          text: `${r.name}${r.role === 'admin' ? ' (You)' : ''}`,
          onPress: () => runAction(order.id, { action: 'assign_rider', orderId: order.id, riderId: r.id }),
        })),
        { text: 'Cancel', style: 'cancel' },
      ]
    );
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <FlatList
        data={filtered}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={COLORS.ink} />
        }
        ListHeaderComponent={
          <View>
            <View style={styles.topHeader}>
              <View>
                <Text style={styles.title}>PrintKarr Admin</Text>
                <Text style={styles.subtitle}>Live storefront &amp; partner orders</Text>
              </View>
              <View style={styles.liveBadge}>
                <View style={styles.liveDot} />
                <Text style={styles.liveText}>LIVE</Text>
              </View>
            </View>

            <MetricStrip
              items={[
                { label: 'Today Rev', value: formatINR(data?.stats?.todayRevenue || 0), tone: 'mint' },
                { label: 'Storefront', value: String(data?.stats?.storefrontPending || 0), tone: 'accent' },
                { label: 'New Leads', value: String(data?.stats?.newLeads || 0) },
              ]}
            />

            {Boolean(error) && (
              <View style={styles.warnBar}>
                <Text style={styles.warnText}>{error}</Text>
              </View>
            )}

            <FilterBar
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
        }
        ListEmptyComponent={
          <EmptyBox
            title="No orders in this view"
            subtitle="New website and shop counter orders will appear here automatically with a loud ring."
          />
        }
        renderItem={({ item }) => {
          const isDone = item.status === 'DELIVERED' || item.status === 'CANCELLED';
          const isBusy = busyId === item.id;
          return (
            <OrderCard order={item} showShopTag showAddress>
              <View style={styles.actionRow}>
                {session && (
                  <ActionChip
                    label="Open PDF"
                    variant="primary"
                    icon={<FileDown size={14} color={COLORS.paper} strokeWidth={2.2} />}
                    onPress={() => openDocumentUrl(getMobileFileUrl(session, item.id))}
                  />
                )}
                {!isDone && (
                  <ActionChip
                    label="Auto-Print"
                    variant="accent"
                    disabled={isBusy}
                    icon={<Printer size={14} color={COLORS.paper} strokeWidth={2.2} />}
                    onPress={() => runAction(item.id, { action: 'send_to_pilot_printer', orderId: item.id })}
                  />
                )}
                {Boolean(item.customerPhone) && (
                  <ActionChip
                    label="Call"
                    icon={<Phone size={14} color={COLORS.ink} strokeWidth={2.1} />}
                    onPress={() => openPhoneCall(item.customerPhone)}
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
                        `Hi ${item.customerName}, your PrintKarr order ${item.id} (${item.document}) is ${item.status.replace(/_/g, ' ')}. Track: https://printkarr.in/track?order=${item.id}`
                      )
                    }
                  />
                )}
              </View>

              {!isDone && (
                <View style={styles.actionRow}>
                  {item.deliveryMode !== 'pickup' && (
                    <ActionChip
                      label={item.riderId ? 'Reassign Rider' : 'Assign Rider'}
                      disabled={isBusy}
                      icon={<Bike size={14} color={COLORS.ink} strokeWidth={2.1} />}
                      onPress={() => assignRiderPrompt(item)}
                    />
                  )}
                  {item.status !== 'OUT_FOR_DELIVERY' && item.deliveryMode !== 'pickup' && (
                    <ActionChip
                      label="Out for Delivery"
                      disabled={isBusy}
                      icon={<Truck size={14} color={COLORS.ink} strokeWidth={2.1} />}
                      onPress={() =>
                        runAction(item.id, { action: 'update_status', orderId: item.id, status: 'OUT_FOR_DELIVERY' })
                      }
                    />
                  )}
                  {item.paymentStatus !== 'paid' && (
                    <ActionChip
                      label="Mark Paid"
                      disabled={isBusy}
                      onPress={() => runAction(item.id, { action: 'mark_paid', orderId: item.id })}
                    />
                  )}
                  <ActionChip
                    label="Delivered"
                    variant="mint"
                    disabled={isBusy}
                    icon={<CheckCircle2 size={14} color={COLORS.mintInk} strokeWidth={2.2} />}
                    onPress={() =>
                      runAction(item.id, { action: 'update_status', orderId: item.id, status: 'DELIVERED' })
                    }
                  />
                </View>
              )}
            </OrderCard>
          );
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: COLORS.paper,
  },
  list: {
    padding: 16,
    paddingBottom: 32,
  },
  topHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    color: COLORS.ink,
    letterSpacing: -0.4,
  },
  subtitle: {
    fontSize: 12.5,
    color: COLORS.muted,
    marginTop: 2,
  },
  liveBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.mint,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  liveDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: COLORS.mintInk,
  },
  liveText: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.mintInk,
    letterSpacing: 0.6,
  },
  warnBar: {
    backgroundColor: COLORS.butter,
    borderRadius: 10,
    padding: 10,
    marginBottom: 10,
  },
  warnText: {
    fontSize: 12,
    color: COLORS.butterInk,
    fontWeight: '600',
  },
  actionRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
  },
});
