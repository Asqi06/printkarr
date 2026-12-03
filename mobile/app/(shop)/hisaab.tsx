import React, { useState } from 'react';
import { RefreshControl, ScrollView, Share, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Share2, Wallet } from 'lucide-react-native';
import { useFeed } from '../../src/api/FeedContext';
import { ActionChip, FilterBar, LivePulseBadge, ProgressBar } from '../../src/ui/ActionPrimitives';
import { CARD_SHADOW, COLORS, formatINR, MONO_FONT, RADIUS } from '../../src/ui/tokens';

export default function ShopHisaabScreen() {
  const insets = useSafeAreaInsets();
  const { data, refreshing, refresh } = useFeed();
  const [range, setRange] = useState<'today' | 'week'>('today');

  const bucket = range === 'today' ? data?.hisaab?.today : data?.hisaab?.last7Days;
  const totalRev = (bucket?.totalRevenue || 0) + (bucket?.passSales || 0);
  const avgOrder = bucket && bucket.orders > 0 ? Math.round(bucket.totalRevenue / bucket.orders) : 0;
  const totalPages = (bucket?.bwPages || 0) + (bucket?.colorPages || 0);
  const paidTotal = (bucket?.cashPaid || 0) + (bucket?.upiPaid || 0);
  const collectionPct =
    bucket && bucket.totalRevenue > 0 ? Math.round((paidTotal / bucket.totalRevenue) * 100) : 100;
  const bwPct = totalPages > 0 ? Math.round(((bucket?.bwPages || 0) / totalPages) * 100) : 0;
  const colorPct = totalPages > 0 ? Math.round(((bucket?.colorPages || 0) / totalPages) * 100) : 0;

  const shareSummary = () => {
    if (!bucket) return;
    const label = range === 'today' ? `Today (${data?.hisaab?.todayDate || 'IST'})` : 'Last 7 Days';
    const text = [
      `PrintKarr Hisaab — ${data?.shop?.name || 'Hub'} (${label})`,
      `Orders: ${bucket.orders} | Avg Order: ${formatINR(avgOrder)}`,
      `Pages: ${bucket.bwPages} B&W • ${bucket.colorPages} Colour`,
      `Cash Paid: ${formatINR(bucket.cashPaid)} | UPI Paid: ${formatINR(bucket.upiPaid)}`,
      `Unpaid Pending: ${formatINR(bucket.unpaidCash)}`,
      `Add-ons Profit: ${formatINR(bucket.addonsRevenue)} | Pass Advance: ${formatINR(bucket.passSales)}`,
      `Total Revenue: ${formatINR(totalRev)}`,
    ].join('\n');
    Share.share({ message: text }).catch(() => {});
  };

  return (
    <View style={styles.root}>
      {/* Stitch Obsidian Shop Header */}
      <View style={[styles.header, { paddingTop: Math.max(insets.top + 10, 42) }]}>
        <View style={styles.headerRow}>
          <View style={styles.headerLeft}>
            <View style={styles.headerIcon}>
              <Wallet size={18} color={COLORS.onPrimary} strokeWidth={2.3} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.headerTitle} numberOfLines={1}>
                {data?.shop?.name || 'PrintKarr Hub'}
              </Text>
              <Text style={styles.headerSub} numberOfLines={1}>
                Payouts, daily hisaab &amp; page counters
              </Text>
            </View>
          </View>
          <LivePulseBadge label="Synced" online />
        </View>

        <FilterBar
          onDark
          active={range}
          onChange={(k) => setRange(k as any)}
          options={[
            { key: 'today', label: `Today (${data?.hisaab?.todayDate || 'IST'})` },
            { key: 'week', label: 'Last 7 Days' },
          ]}
        />
      </View>

      <ScrollView
        contentContainerStyle={styles.body}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={COLORS.secondary} />
        }
      >
        {/* Stitch Elevated Hub Revenue Card */}
        <View style={styles.heroCard}>
          <View style={styles.heroTop}>
            <View>
              <Text style={styles.heroLabel}>
                {range === 'today' ? "Today's hub revenue" : '7-day hub revenue'}
              </Text>
              <Text style={styles.heroVal}>{formatINR(totalRev)}</Text>
            </View>
            <View style={styles.growthPill}>
              <Text style={styles.growthText}>{collectionPct}% paid</Text>
            </View>
          </View>

          <View style={styles.statCols}>
            <View style={{ flex: 1 }}>
              <Text style={styles.colLabel}>Orders</Text>
              <Text style={styles.colVal}>{bucket?.orders || 0}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.colLabel}>Avg Order</Text>
              <Text style={[styles.colVal, { color: COLORS.successInk }]}>
                {formatINR(avgOrder)}
              </Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.colLabel}>Total Pages</Text>
              <Text style={[styles.colVal, { color: COLORS.success }]}>{totalPages}</Text>
            </View>
          </View>

          <View style={styles.settlementBar}>
            <Text style={styles.settleLabel}>Cash / UPI Collected</Text>
            <Text style={styles.settleVal}>
              {formatINR(bucket?.cashPaid || 0)} • {formatINR(bucket?.upiPaid || 0)}
            </Text>
          </View>
        </View>

        {/* Breakdown with Stitch Progress Bars */}
        <View style={styles.sectionHead}>
          <Text style={styles.sectionTitle}>Collection &amp; print mix</Text>
          {Boolean(bucket?.unpaidCash) && (
            <Text style={styles.warnTag}>{formatINR(bucket!.unpaidCash)} unpaid</Text>
          )}
        </View>

        <View style={styles.listCard}>
          <View style={styles.meterRow}>
            <View style={styles.meterTop}>
              <Text style={styles.meterTitle}>Payment Collection</Text>
              <Text style={[styles.meterVal, { color: COLORS.success }]}>{collectionPct}%</Text>
            </View>
            <Text style={styles.meterSub}>
              Paid {formatINR(paidTotal)} • Pending {formatINR(bucket?.unpaidCash || 0)}
            </Text>
            <ProgressBar
              percent={collectionPct}
              color={collectionPct < 80 ? COLORS.warning : COLORS.success}
            />
          </View>

          <View style={[styles.meterRow, styles.rowBorder]}>
            <View style={styles.meterTop}>
              <Text style={styles.meterTitle}>B&amp;W Print Volume</Text>
              <Text style={styles.meterVal}>{bucket?.bwPages || 0} pp</Text>
            </View>
            <ProgressBar percent={bwPct} color={COLORS.obsidian} />
          </View>

          <View style={[styles.meterRow, styles.rowBorder]}>
            <View style={styles.meterTop}>
              <Text style={styles.meterTitle}>Colour Print Volume</Text>
              <Text style={[styles.meterVal, { color: COLORS.warning }]}>
                {bucket?.colorPages || 0} pp
              </Text>
            </View>
            <ProgressBar percent={colorPct} color={COLORS.primary} />
          </View>

          <View style={[styles.meterRow, styles.rowBorder]}>
            <View style={styles.meterTop}>
              <Text style={styles.meterTitle}>Add-on Upsells &amp; Print Passes</Text>
              <Text style={[styles.meterVal, { color: COLORS.successInk }]}>
                {formatINR((bucket?.addonsRevenue || 0) + (bucket?.passSales || 0))}
              </Text>
            </View>
            <Text style={styles.meterSub}>
              Add-ons {formatINR(bucket?.addonsRevenue || 0)} • Pass advance{' '}
              {formatINR(bucket?.passSales || 0)}
            </Text>
          </View>
        </View>

        <ActionChip
          label="Share Hisaab on WhatsApp"
          variant="primary"
          icon={<Share2 size={15} color={COLORS.onSecondary} strokeWidth={2.2} />}
          onPress={shareSummary}
        />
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
  body: { padding: 16, paddingBottom: 112, gap: 18 },
  heroCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.outline,
    padding: 18,
    gap: 14,
    ...CARD_SHADOW,
  },
  heroTop: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' },
  heroLabel: { fontSize: 12, fontWeight: '500', color: COLORS.muted },
  heroVal: {
    fontSize: 30,
    fontWeight: '800',
    color: COLORS.ink,
    letterSpacing: -0.5,
    marginTop: 2,
    fontVariant: ['tabular-nums'],
  },
  growthPill: {
    backgroundColor: COLORS.successSoft,
    borderRadius: RADIUS.pill,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  growthText: {
    fontFamily: MONO_FONT,
    fontSize: 11.5,
    fontWeight: '700',
    color: COLORS.successInk,
  },
  statCols: {
    flexDirection: 'row',
    borderTopWidth: 1,
    borderTopColor: COLORS.outline,
    paddingTop: 12,
    gap: 8,
  },
  colLabel: { fontSize: 11.5, color: COLORS.muted, fontWeight: '500' },
  colVal: {
    fontFamily: MONO_FONT,
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.ink,
    marginTop: 2,
    fontVariant: ['tabular-nums'],
  },
  settlementBar: {
    backgroundColor: COLORS.surfaceLow,
    borderRadius: RADIUS.md,
    paddingHorizontal: 12,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  settleLabel: { fontSize: 12.5, color: COLORS.muted },
  settleVal: { fontFamily: MONO_FONT, fontSize: 12.5, fontWeight: '700', color: COLORS.ink },
  sectionHead: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' },
  sectionTitle: { fontSize: 17, fontWeight: '700', color: COLORS.ink },
  warnTag: { fontSize: 12, fontWeight: '700', color: COLORS.warning },
  listCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.outline,
    overflow: 'hidden',
    ...CARD_SHADOW,
  },
  meterRow: { padding: 16, gap: 7 },
  rowBorder: { borderTopWidth: 1, borderTopColor: COLORS.outline },
  meterTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  meterTitle: { fontSize: 14.5, fontWeight: '600', color: COLORS.ink },
  meterVal: { fontFamily: MONO_FONT, fontSize: 13, fontWeight: '700', color: COLORS.ink },
  meterSub: { fontSize: 12, color: COLORS.muted },
});
