import React, { useMemo, useState } from 'react';
import { Alert, FlatList, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Download,
  IndianRupee,
  MessageCircle,
  Printer,
  Store,
  XCircle,
} from 'lucide-react-native';
import { getMobileFileUrl, useSession } from '../../src/api/client';
import { useFeed } from '../../src/api/FeedContext';
import {
  ActionChip,
  EmptyBox,
  LivePulseBadge,
  openDocumentUrl,
  openWhatsApp,
} from '../../src/ui/ActionPrimitives';
import { OrderCard } from '../../src/ui/OrderCard';
import { PressableScale } from '../../src/ui/PressableScale';
import { CARD_SHADOW, COLORS, formatINR, RADIUS } from '../../src/ui/tokens';

export default function ShopQueueScreen() {
  const insets = useSafeAreaInsets();
  const { session } = useSession();
  const { data, refreshing, error, refresh, mutate } = useFeed();
  const [filter, setFilter] = useState<'new' | 'printing' | 'ready'>('new');
  const [busyId, setBusyId] = useState<string | null>(null);

  const orders = data?.orders || [];

  const buckets = useMemo(() => {
    const newJobs = orders.filter((o) => ['CONFIRMED', 'CREATED', 'PAYMENT_PENDING'].includes(o.status));
    const printingJobs = orders.filter((o) => ['PRINT_QUEUE', 'PRINTING'].includes(o.status));
    const readyJobs = orders.filter((o) => ['PRINTED', 'READY_FOR_PICKUP'].includes(o.status));
    return { newJobs, printingJobs, readyJobs };
  }, [orders]);

  const displayed = useMemo(() => {
    const list =
      filter === 'new'
        ? [...buckets.newJobs, ...buckets.printingJobs]
        : filter === 'printing'
          ? buckets.printingJobs
          : buckets.readyJobs;
    return [...list].sort((a, b) => Number(b.priority || 0) - Number(a.priority || 0));
  }, [buckets, filter]);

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
    <View style={styles.root}>
      {/* Stitch Obsidian Shop Partner Header */}
      <View style={[styles.header, { paddingTop: Math.max(insets.top + 10, 42) }]}>
        <View style={styles.headerRow}>
          <View style={styles.headerLeft}>
            <View style={styles.headerIcon}>
              <Store size={19} color={COLORS.onPrimary} strokeWidth={2.3} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.headerTitle} numberOfLines={1}>
                {data?.shop?.name || session?.profile?.name || 'PrintKarr Hub'}
              </Text>
              <Text style={styles.headerSub} numberOfLines={1}>
                {data?.shop?.area || 'Vapi'} • {data?.entitlements?.planLabel || '15-Day Trial'}
              </Text>
            </View>
          </View>
          <LivePulseBadge label="Open • Live" online={!error} />
        </View>

        {/* Exact Stitch 3-column Queue Filter Pills */}
        <View style={styles.pillGrid}>
          {(
            [
              { key: 'new', label: `Active (${buckets.newJobs.length + buckets.printingJobs.length})` },
              { key: 'printing', label: `Printing (${buckets.printingJobs.length})` },
              { key: 'ready', label: `Ready (${buckets.readyJobs.length})` },
            ] as const
          ).map((t) => {
            const active = filter === t.key;
            return (
              <PressableScale
                key={t.key}
                onPress={() => setFilter(t.key)}
                style={[styles.filterBtn, active && styles.filterBtnActive]}
              >
                <Text style={[styles.filterText, active && styles.filterTextActive]}>
                  {t.label}
                </Text>
              </PressableScale>
            );
          })}
        </View>
      </View>

      <FlatList
        data={displayed}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={COLORS.secondary} />
        }
        ListHeaderComponent={
          <View style={{ gap: 10, marginBottom: 12 }}>
            {/* Stitch Printer Status Strip */}
            <View style={styles.printerStrip}>
              <View style={styles.printerLeft}>
                <CheckCircle2
                  size={17}
                  color={data?.agentOnline ? COLORS.success : COLORS.error}
                  strokeWidth={2.3}
                />
                <Text style={styles.printerName} numberOfLines={1}>
                  Windows Auto-Print Agent ({data?.shop?.auto_print ? 'Auto ON' : 'Manual'})
                </Text>
              </View>
              <Text
                style={[
                  styles.printerStatus,
                  { color: data?.agentOnline ? COLORS.success : COLORS.error },
                ]}
              >
                {data?.agentOnline ? 'Online' : 'Offline'}
              </Text>
            </View>

            {Boolean(data?.pausedOrderId) && (
              <View style={styles.pauseBanner}>
                <AlertTriangle size={17} color={COLORS.warningInk} strokeWidth={2.2} />
                <Text style={styles.pauseText}>{data?.pausedReason}</Text>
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
          </View>
        }
        ListEmptyComponent={
          <EmptyBox
            title="Print queue is clear"
            subtitle="Customers scanning your counter QR will ring loudly and land here automatically."
          />
        }
        renderItem={({ item }) => {
          const isBusy = busyId === item.id;
          const isReady = item.status === 'PRINTED' || item.status === 'READY_FOR_PICKUP';

          return (
            <OrderCard order={item}>
              {/* Exact Stitch 2-button Primary Row */}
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
                {isReady ? (
                  <ActionChip
                    label="Handed Over"
                    variant="primary"
                    fullWidth
                    disabled={isBusy}
                    icon={<CheckCircle2 size={15} color={COLORS.onSecondary} strokeWidth={2.2} />}
                    onPress={() => run(item.id, { action: 'mark_collected', orderId: item.id })}
                  />
                ) : item.status === 'PRINTING' || item.status === 'PRINT_QUEUE' ? (
                  <ActionChip
                    label="Mark Packed"
                    variant="primary"
                    fullWidth
                    disabled={isBusy}
                    onPress={() => run(item.id, { action: 'mark_ready', orderId: item.id })}
                  />
                ) : (
                  <ActionChip
                    label={item.printError ? 'Retry Print' : 'Start Printing'}
                    variant="primary"
                    fullWidth
                    disabled={isBusy}
                    icon={<Printer size={15} color={COLORS.onSecondary} strokeWidth={2.2} />}
                    onPress={() => run(item.id, { action: 'queue_print', orderId: item.id })}
                  />
                )}
              </View>

              {/* Secondary quick counter actions */}
              <View style={styles.wrapRow}>
                {item.awaitingVerification && (
                  <ActionChip
                    label="Verify Output"
                    variant="yellow"
                    disabled={isBusy}
                    icon={<Check size={14} color={COLORS.onPrimary} strokeWidth={2.4} />}
                    onPress={() => run(item.id, { action: 'verify_output', orderId: item.id })}
                  />
                )}
                {item.paymentStatus !== 'paid' && (
                  <ActionChip
                    label="Mark Paid"
                    variant="outline"
                    disabled={isBusy}
                    icon={<IndianRupee size={13} color={COLORS.ink} strokeWidth={2.2} />}
                    onPress={() => run(item.id, { action: 'mark_paid', orderId: item.id })}
                  />
                )}
                {Boolean(item.customerPhone) && (
                  <ActionChip
                    label="WhatsApp Ready"
                    variant="soft"
                    icon={<MessageCircle size={14} color={COLORS.successInk} strokeWidth={2.1} />}
                    onPress={() =>
                      openWhatsApp(
                        item.customerPhone,
                        `Token ${item.tokenNumber || item.id} READY hai! ${data?.shop?.name || 'PrintKarr Counter'} se apna print collect kar lijiye (${formatINR(item.total)}).`
                      )
                    }
                  />
                )}
                <ActionChip
                  label="Cancel"
                  variant="danger"
                  disabled={isBusy}
                  icon={<XCircle size={14} color={COLORS.errorInk} strokeWidth={2} />}
                  onPress={() =>
                    Alert.alert('Cancel print job?', `Cancel #${item.tokenNumber || item.id}?`, [
                      { text: 'Keep', style: 'cancel' },
                      {
                        text: 'Cancel Job',
                        style: 'destructive',
                        onPress: () => run(item.id, { action: 'cancel', orderId: item.id }),
                      },
                    ])
                  }
                />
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
  pillGrid: { flexDirection: 'row', gap: 8 },
  filterBtn: {
    flex: 1,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.pill,
    paddingVertical: 9,
    alignItems: 'center',
  },
  filterBtnActive: { backgroundColor: COLORS.primary },
  filterText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.ink,
    fontVariant: ['tabular-nums'],
  },
  filterTextActive: { color: COLORS.onPrimary },
  list: { padding: 16, paddingBottom: 112 },
  printerStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.outline,
    paddingHorizontal: 13,
    paddingVertical: 11,
    ...CARD_SHADOW,
  },
  printerLeft: { flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 },
  printerName: { fontSize: 12.5, fontWeight: '600', color: COLORS.ink, flex: 1 },
  printerStatus: { fontSize: 12, fontWeight: '700' },
  pauseBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: COLORS.warningSoft,
    borderRadius: RADIUS.md,
    padding: 12,
  },
  pauseText: { flex: 1, fontSize: 12.5, fontWeight: '700', color: COLORS.warningInk },
  warnBar: { backgroundColor: COLORS.warningSoft, borderRadius: RADIUS.md, padding: 10 },
  warnText: { fontSize: 12, fontWeight: '600', color: COLORS.warningInk },
  twoCol: { flexDirection: 'row', gap: 8 },
  wrapRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
});
