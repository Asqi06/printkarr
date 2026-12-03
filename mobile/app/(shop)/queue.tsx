import React, { useMemo, useState } from 'react';
import { Alert, FlatList, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  FileDown,
  IndianRupee,
  MessageCircle,
  Printer,
  XCircle,
} from 'lucide-react-native';
import { getMobileFileUrl, useSession } from '../../src/api/client';
import { useFeed } from '../../src/api/FeedContext';
import {
  ActionChip,
  EmptyBox,
  FilterBar,
  MetricStrip,
  openDocumentUrl,
  openWhatsApp,
} from '../../src/ui/ActionPrimitives';
import { OrderCard } from '../../src/ui/OrderCard';
import { COLORS, formatINR, RADIUS } from '../../src/ui/tokens';

export default function ShopQueueScreen() {
  const { session } = useSession();
  const { data, refreshing, error, refresh, mutate } = useFeed();
  const [filter, setFilter] = useState<'active' | 'ready' | 'done'>('active');
  const [busyId, setBusyId] = useState<string | null>(null);

  const orders = data?.orders || [];

  const sortedFiltered = useMemo(() => {
    const base = orders.filter((o) => {
      if (filter === 'active') return ['CONFIRMED', 'PRINT_QUEUE', 'PRINTING'].includes(o.status);
      if (filter === 'ready') return ['PRINTED', 'READY_FOR_PICKUP'].includes(o.status);
      return ['DELIVERED', 'CANCELLED'].includes(o.status);
    });
    return [...base].sort((a, b) => Number(b.priority || 0) - Number(a.priority || 0));
  }, [orders, filter]);

  const run = async (orderId: string, payload: Record<string, unknown>) => {
    setBusyId(orderId);
    try {
      await mutate(payload);
    } catch (e: any) {
      Alert.alert('Action failed', e?.message || 'Retry in a moment.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <FlatList
        data={sortedFiltered}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={COLORS.ink} />
        }
        ListHeaderComponent={
          <View>
            <View style={styles.header}>
              <View style={{ flex: 1 }}>
                <Text style={styles.title} numberOfLines={1}>
                  {data?.shop?.name || session?.profile?.name || 'Shop Counter'}
                </Text>
                <Text style={styles.subtitle}>
                  {data?.entitlements?.planLabel || 'Trial'} ·{' '}
                  {data?.shop?.auto_print ? 'Auto-Print ON' : 'Manual Print'}
                </Text>
              </View>
              <View
                style={[
                  styles.agentPill,
                  data?.agentOnline ? styles.agentOnline : styles.agentOffline,
                ]}
              >
                <View
                  style={[
                    styles.dot,
                    { backgroundColor: data?.agentOnline ? COLORS.mintInk : COLORS.error },
                  ]}
                />
                <Text
                  style={[
                    styles.agentText,
                    { color: data?.agentOnline ? COLORS.mintInk : COLORS.error },
                  ]}
                >
                  {data?.agentOnline ? 'PC ONLINE' : 'PC OFFLINE'}
                </Text>
              </View>
            </View>

            <MetricStrip
              items={[
                { label: 'Queue', value: String(data?.stats?.activeQueue || 0), tone: 'accent' },
                { label: 'Ready', value: String(data?.stats?.readyCount || 0), tone: 'mint' },
                { label: 'Today', value: formatINR(data?.stats?.todayRevenue || 0) },
              ]}
            />

            {Boolean(data?.pausedOrderId) && (
              <View style={styles.pauseBanner}>
                <AlertTriangle size={16} color={COLORS.butterInk} strokeWidth={2.2} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.pauseText}>{data?.pausedReason}</Text>
                </View>
                <ActionChip
                  label="Resume"
                  variant="primary"
                  onPress={() =>
                    run(data!.pausedOrderId!, {
                      action: 'verify_output',
                      orderId: data!.pausedOrderId!,
                    })
                  }
                />
              </View>
            )}

            {Boolean(error) && (
              <View style={styles.warnBar}>
                <Text style={styles.warnText}>{error}</Text>
              </View>
            )}

            <FilterBar
              active={filter}
              onChange={(k) => setFilter(k as any)}
              options={[
                { key: 'active', label: 'Queue', count: data?.stats?.activeQueue || 0 },
                { key: 'ready', label: 'Ready', count: data?.stats?.readyCount || 0 },
                { key: 'done', label: 'History' },
              ]}
            />
          </View>
        }
        ListEmptyComponent={
          <EmptyBox
            title="Queue is clear"
            subtitle="Customers scanning your counter QR will pop up here instantly with a loud ring."
          />
        }
        renderItem={({ item }) => {
          const isBusy = busyId === item.id;
          const isClosed = item.status === 'DELIVERED' || item.status === 'CANCELLED';
          return (
            <OrderCard order={item}>
              <View style={styles.row}>
                {!isClosed && (
                  <ActionChip
                    label={item.printError ? 'Retry Print' : 'Print'}
                    variant="accent"
                    disabled={isBusy}
                    icon={<Printer size={14} color={COLORS.paper} strokeWidth={2.2} />}
                    onPress={() => run(item.id, { action: 'queue_print', orderId: item.id })}
                  />
                )}
                {item.awaitingVerification && (
                  <ActionChip
                    label="Output OK"
                    variant="primary"
                    disabled={isBusy}
                    icon={<Check size={14} color={COLORS.paper} strokeWidth={2.4} />}
                    onPress={() => run(item.id, { action: 'verify_output', orderId: item.id })}
                  />
                )}
                {item.paymentStatus !== 'paid' && !isClosed && (
                  <ActionChip
                    label="Paid"
                    disabled={isBusy}
                    icon={<IndianRupee size={13} color={COLORS.ink} strokeWidth={2.2} />}
                    onPress={() => run(item.id, { action: 'mark_paid', orderId: item.id })}
                  />
                )}
                {!isClosed && item.status !== 'READY_FOR_PICKUP' && (
                  <ActionChip
                    label="Ready"
                    variant="mint"
                    disabled={isBusy}
                    onPress={() => run(item.id, { action: 'mark_ready', orderId: item.id })}
                  />
                )}
                {!isClosed && (
                  <ActionChip
                    label="Handed Over"
                    variant="primary"
                    disabled={isBusy}
                    icon={<CheckCircle2 size={14} color={COLORS.paper} strokeWidth={2.2} />}
                    onPress={() => run(item.id, { action: 'mark_collected', orderId: item.id })}
                  />
                )}
              </View>

              <View style={styles.row}>
                {session && !isClosed && (
                  <ActionChip
                    label="File"
                    icon={<FileDown size={14} color={COLORS.ink} strokeWidth={2} />}
                    onPress={() => openDocumentUrl(getMobileFileUrl(session, item.id))}
                  />
                )}
                {Boolean(item.customerPhone) && (
                  <ActionChip
                    label="WhatsApp Ready"
                    variant="mint"
                    icon={<MessageCircle size={14} color={COLORS.mintInk} strokeWidth={2.1} />}
                    onPress={() =>
                      openWhatsApp(
                        item.customerPhone,
                        `Token ${item.tokenNumber || item.id} READY hai! ${data?.shop?.name || 'PrintKarr Counter'} se apna print collect kar lijiye (${formatINR(item.total)}).`
                      )
                    }
                  />
                )}
                {!isClosed && (
                  <ActionChip
                    label="Cancel"
                    variant="danger"
                    disabled={isBusy}
                    icon={<XCircle size={14} color={COLORS.error} strokeWidth={2} />}
                    onPress={() =>
                      Alert.alert('Cancel print job?', `Cancel ${item.tokenNumber || item.id}?`, [
                        { text: 'Keep', style: 'cancel' },
                        {
                          text: 'Cancel Job',
                          style: 'destructive',
                          onPress: () => run(item.id, { action: 'cancel', orderId: item.id }),
                        },
                      ])
                    }
                  />
                )}
              </View>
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
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    marginBottom: 14,
  },
  title: { fontSize: 21, fontWeight: '800', color: COLORS.ink, letterSpacing: -0.4 },
  subtitle: { fontSize: 12.5, color: COLORS.muted, marginTop: 2 },
  agentPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: RADIUS.pill,
  },
  agentOnline: { backgroundColor: COLORS.mint },
  agentOffline: { backgroundColor: COLORS.errorSoft },
  dot: { width: 7, height: 7, borderRadius: 4 },
  agentText: { fontSize: 10.5, fontWeight: '800', letterSpacing: 0.5 },
  pauseBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: COLORS.butter,
    borderRadius: RADIUS.md,
    padding: 12,
    marginBottom: 12,
  },
  pauseText: { fontSize: 12.5, fontWeight: '700', color: COLORS.butterInk },
  warnBar: {
    backgroundColor: COLORS.butter,
    borderRadius: RADIUS.sm,
    padding: 10,
    marginBottom: 10,
  },
  warnText: { fontSize: 12, color: COLORS.butterInk, fontWeight: '600' },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
});
