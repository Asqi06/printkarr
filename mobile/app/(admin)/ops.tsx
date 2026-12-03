import React, { useMemo, useState } from 'react';
import { Alert, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Activity, ArrowUpRight, CheckCircle2 } from 'lucide-react-native';
import { useFeed } from '../../src/api/FeedContext';
import { ActionChip, LivePulseBadge } from '../../src/ui/ActionPrimitives';
import { PressableScale } from '../../src/ui/PressableScale';
import { CARD_SHADOW, COLORS, formatINR, getSlaInfo, MONO_FONT, RADIUS } from '../../src/ui/tokens';

export default function AdminOpsDashboard() {
  const insets = useSafeAreaInsets();
  const { data, refreshing, error, refresh, mutate } = useFeed();
  const [busyId, setBusyId] = useState<string | null>(null);

  const orders = data?.orders || [];
  const shops = data?.shops || [];
  const riders = data?.riders || [];

  const metrics = useMemo(() => {
    const active = orders.filter(
      (o) => !['DELIVERED', 'CANCELLED', 'REFUNDED', 'PAYMENT_FAILED'].includes(o.status)
    );
    const escalations = active
      .map((o) => ({ order: o, sla: getSlaInfo(o.createdAt, o.status) }))
      .filter((x) => x.sla.overdueMins > 0)
      .sort((a, b) => b.sla.overdueMins - a.sla.overdueMins);

    const validOrders = orders.filter((o) => o.status !== 'CANCELLED' && o.status !== 'PAYMENT_FAILED');
    const aov =
      validOrders.length > 0
        ? Math.round(validOrders.reduce((sum, o) => sum + Number(o.total || 0), 0) / validOrders.length)
        : 0;

    const onlineHubs = shops.filter((s) => s.agentOnline).length;
    const onTimePct =
      active.length === 0
        ? 100
        : Math.max(0, Math.round(((active.length - escalations.length) / active.length) * 100));

    // Per-hub AOV leaderboard
    const byHub = new Map<
      string,
      { id: string; name: string; sub: string; warn?: boolean; orders: number; revenue: number }
    >();

    byHub.set('storefront', {
      id: 'storefront',
      name: 'PrintKarr Storefront',
      sub: 'Vapi & Daman Direct',
      orders: 0,
      revenue: 0,
    });

    for (const s of shops) {
      byHub.set(s.id, {
        id: s.id,
        name: s.name,
        sub: `${s.agentOnline ? 'PC Online' : 'PC Offline'} • ${s.entitlements?.planLabel || 'Trial'}`,
        warn: !s.agentOnline,
        orders: 0,
        revenue: 0,
      });
    }

    for (const o of validOrders) {
      const key = o.shopId && byHub.has(o.shopId) ? o.shopId : 'storefront';
      const entry = byHub.get(key)!;
      entry.orders += 1;
      entry.revenue += Number(o.total || 0);
    }

    const leaderboard = [...byHub.values()].sort((a, b) => b.revenue - a.revenue);

    return {
      activeCount: active.length,
      escalations,
      aov,
      onlineHubs,
      totalHubs: shops.length,
      onTimePct,
      leaderboard,
    };
  }, [orders, shops]);

  const handleEscalateAction = async (orderId: string, isDelivery: boolean) => {
    setBusyId(orderId);
    try {
      if (isDelivery && riders.length > 0) {
        await mutate({ action: 'assign_rider', orderId, riderId: riders[0].id });
      } else {
        await mutate({ action: 'send_to_pilot_printer', orderId });
      }
    } catch (e: any) {
      Alert.alert('Action failed', e?.message || 'Retry');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <View style={styles.root}>
      {/* Sticky Obsidian Admin Control Header (Stitch exact) */}
      <View style={[styles.header, { paddingTop: Math.max(insets.top + 10, 42) }]}>
        <View style={styles.headerLeft}>
          <View style={styles.headerIcon}>
            <Activity size={19} color={COLORS.onPrimary} strokeWidth={2.4} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.headerTitle} numberOfLines={1}>
              PrintKarr Ops
            </Text>
            <Text style={styles.headerSub} numberOfLines={1}>
              Vapi &amp; Daman • {Math.max(1, metrics.totalHubs)} Hubs
            </Text>
          </View>
        </View>
        <LivePulseBadge label="Live" online={!error} />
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

        {/* 2x2 Operations & AOV KPI Grid */}
        <View style={styles.kpiGrid}>
          <PressableScale style={styles.kpiCard} onPress={() => router.push('/(admin)/orders')}>
            <Text style={styles.kpiLabel}>Live orders</Text>
            <Text style={styles.kpiValue}>{metrics.activeCount}</Text>
            <Text
              style={[
                styles.kpiSub,
                metrics.escalations.length > 0
                  ? { color: COLORS.error }
                  : { color: COLORS.successInk },
              ]}
            >
              {metrics.escalations.length > 0
                ? `${metrics.escalations.length} SLA risk`
                : 'All on SLA'}
            </Text>
          </PressableScale>

          <View style={styles.kpiCard}>
            <Text style={styles.kpiLabel}>Avg Order Value</Text>
            <Text style={[styles.kpiValue, { color: COLORS.successInk }]}>
              {formatINR(metrics.aov)}
            </Text>
            <Text style={[styles.kpiSub, { color: COLORS.success }]}>
              Today {formatINR(data?.stats?.todayRevenue || 0)}
            </Text>
          </View>

          <View style={styles.kpiCard}>
            <Text style={styles.kpiLabel}>SLA health</Text>
            <Text style={styles.kpiValue}>{metrics.onTimePct}%</Text>
            <Text style={[styles.kpiSub, { color: COLORS.success }]}>
              {data?.stats?.todayOrders || 0} orders today
            </Text>
          </View>

          <PressableScale style={styles.kpiCard} onPress={() => router.push('/(admin)/leads')}>
            <Text style={styles.kpiLabel}>Online hubs</Text>
            <Text style={styles.kpiValue}>
              {metrics.onlineHubs}/{Math.max(1, metrics.totalHubs)}
            </Text>
            <Text style={styles.kpiSub}>{data?.stats?.newLeads || 0} new leads</Text>
          </PressableScale>
        </View>

        {/* SLA Escalations */}
        <View style={styles.section}>
          <View style={styles.sectionHead}>
            <Text style={styles.sectionTitle}>SLA escalations</Text>
            <Text
              style={[
                styles.sectionCount,
                { color: metrics.escalations.length > 0 ? COLORS.error : COLORS.successInk },
              ]}
            >
              {metrics.escalations.length > 0
                ? `${metrics.escalations.length} urgent`
                : '0 overdue'}
            </Text>
          </View>

          {metrics.escalations.length === 0 ? (
            <View style={styles.clearCard}>
              <CheckCircle2 size={20} color={COLORS.success} strokeWidth={2.2} />
              <View style={{ flex: 1 }}>
                <Text style={styles.clearTitle}>All print &amp; dispatch queues on SLA</Text>
                <Text style={styles.clearSub}>
                  Orders older than 10 minutes will escalate here automatically.
                </Text>
              </View>
            </View>
          ) : (
            metrics.escalations.slice(0, 3).map(({ order, sla }) => {
              const isDelivery = order.deliveryMode !== 'pickup';
              return (
                <View key={order.id} style={styles.escCard}>
                  <View style={styles.escTop}>
                    <Text style={styles.escId}>#{order.tokenNumber || order.id}</Text>
                    <View style={styles.overPill}>
                      <Text style={styles.overPillText}>{sla.label}</Text>
                    </View>
                  </View>
                  <Text style={styles.escTitle} numberOfLines={1}>
                    {order.shopName || 'Storefront'} • {order.status.replace(/_/g, ' ')}
                  </Text>
                  <Text style={styles.escSub} numberOfLines={1}>
                    {order.customerName} • {order.pages} pp ({formatINR(order.total)})
                  </Text>
                  <ActionChip
                    label={
                      isDelivery && riders.length > 0
                        ? 'Assign Nearest Rider'
                        : 'Push to Pilot Printer'
                    }
                    variant="primary"
                    disabled={busyId === order.id}
                    onPress={() => handleEscalateAction(order.id, isDelivery)}
                  />
                </View>
              );
            })
          )}
        </View>

        {/* Hubs & AOV Performance Leaderboard */}
        <View style={styles.section}>
          <View style={styles.sectionHead}>
            <Text style={styles.sectionTitle}>Hubs &amp; AOV performance</Text>
            <PressableScale
              style={styles.viewAllBtn}
              onPress={() => router.push('/(admin)/leads')}
            >
              <Text style={styles.viewAllText}>Manage</Text>
              <ArrowUpRight size={14} color={COLORS.successInk} strokeWidth={2.2} />
            </PressableScale>
          </View>

          <View style={styles.leaderCard}>
            {metrics.leaderboard.map((hub, idx) => {
              const hubAov = hub.orders > 0 ? Math.round(hub.revenue / hub.orders) : 0;
              return (
                <View
                  key={hub.id}
                  style={[styles.hubRow, idx > 0 && styles.hubRowBorder]}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={styles.hubName} numberOfLines={1}>
                      {hub.name}
                    </Text>
                    <Text
                      style={[styles.hubSub, hub.warn && { color: COLORS.warning }]}
                      numberOfLines={1}
                    >
                      {hub.orders} orders • {hub.sub}
                    </Text>
                  </View>
                  <View style={styles.hubRight}>
                    <Text
                      style={[
                        styles.hubAov,
                        idx === 0 && hubAov > 0 && { color: COLORS.successInk },
                      ]}
                    >
                      {formatINR(hubAov)}
                    </Text>
                    <Text style={styles.hubAovLabel}>AOV</Text>
                  </View>
                </View>
              );
            })}
          </View>
        </View>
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
  body: { padding: 16, paddingBottom: 112, gap: 22 },
  warnBar: { backgroundColor: COLORS.warningSoft, borderRadius: RADIUS.md, padding: 11 },
  warnText: { fontSize: 12.5, fontWeight: '600', color: COLORS.warningInk },
  kpiGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  kpiCard: {
    width: '48.1%',
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.outline,
    padding: 14,
    gap: 4,
    ...CARD_SHADOW,
  },
  kpiLabel: { fontSize: 12, fontWeight: '500', color: COLORS.muted },
  kpiValue: {
    fontSize: 26,
    fontWeight: '700',
    color: COLORS.ink,
    letterSpacing: -0.4,
    fontVariant: ['tabular-nums'],
  },
  kpiSub: { fontSize: 12, fontWeight: '600', color: COLORS.muted, fontVariant: ['tabular-nums'] },
  section: { gap: 12 },
  sectionHead: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' },
  sectionTitle: { fontSize: 17, fontWeight: '700', color: COLORS.ink, letterSpacing: -0.1 },
  sectionCount: { fontFamily: MONO_FONT, fontSize: 12, fontWeight: '700', fontVariant: ['tabular-nums'] },
  clearCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.outline,
    padding: 16,
    ...CARD_SHADOW,
  },
  clearTitle: { fontSize: 14.5, fontWeight: '700', color: COLORS.ink },
  clearSub: { fontSize: 12.5, color: COLORS.muted, marginTop: 2 },
  escCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.outline,
    padding: 16,
    gap: 10,
    ...CARD_SHADOW,
  },
  escTop: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  escId: { fontFamily: MONO_FONT, fontSize: 14, fontWeight: '700', color: COLORS.ink },
  overPill: {
    backgroundColor: COLORS.errorSoft,
    borderRadius: RADIUS.pill,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  overPillText: { fontSize: 11.5, fontWeight: '700', color: COLORS.errorInk },
  escTitle: { fontSize: 15, fontWeight: '600', color: COLORS.ink },
  escSub: { fontSize: 13, color: COLORS.muted },
  viewAllBtn: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  viewAllText: { fontSize: 12.5, fontWeight: '700', color: COLORS.successInk },
  leaderCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.outline,
    overflow: 'hidden',
    ...CARD_SHADOW,
  },
  hubRow: {
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  hubRowBorder: { borderTopWidth: 1, borderTopColor: COLORS.outline },
  hubName: { fontSize: 15, fontWeight: '600', color: COLORS.ink },
  hubSub: { fontSize: 12.5, color: COLORS.muted, marginTop: 2 },
  hubRight: { alignItems: 'flex-end' },
  hubAov: {
    fontFamily: MONO_FONT,
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.ink,
    fontVariant: ['tabular-nums'],
  },
  hubAovLabel: { fontSize: 11.5, color: COLORS.muted, marginTop: 1 },
});
