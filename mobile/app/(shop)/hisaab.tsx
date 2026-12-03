import React, { useState } from 'react';
import { RefreshControl, ScrollView, Share, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Share2 } from 'lucide-react-native';
import { useFeed } from '../../src/api/FeedContext';
import { ActionChip, FilterBar } from '../../src/ui/ActionPrimitives';
import { COLORS, formatINR, RADIUS } from '../../src/ui/tokens';

export default function ShopHisaabScreen() {
  const { data, refreshing, refresh } = useFeed();
  const [range, setRange] = useState<'today' | 'week'>('today');

  const bucket = range === 'today' ? data?.hisaab?.today : data?.hisaab?.last7Days;

  const shareSummary = () => {
    if (!bucket) return;
    const label = range === 'today' ? `Today (${data?.hisaab?.todayDate || ''})` : 'Last 7 Days';
    const text = [
      `PrintKarr Hisaab — ${data?.shop?.name || 'Shop'} (${label})`,
      `Orders: ${bucket.orders}`,
      `B&W Pages: ${bucket.bwPages} | Colour Pages: ${bucket.colorPages}`,
      `Cash Paid: ${formatINR(bucket.cashPaid)}`,
      `UPI Paid: ${formatINR(bucket.upiPaid)}`,
      `Pending Cash: ${formatINR(bucket.unpaidCash)}`,
      `Add-ons Profit: ${formatINR(bucket.addonsRevenue)}`,
      `Print Pass Advance: ${formatINR(bucket.passSales)}`,
      `Total Collection: ${formatINR(bucket.totalRevenue + bucket.passSales)}`,
    ].join('\n');
    Share.share({ message: text }).catch(() => {});
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.body}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={COLORS.ink} />}
      >
        <Text style={styles.title}>Daily Hisaab</Text>
        <Text style={styles.subtitle}>Automatic page counter, cash vs UPI &amp; upsell ledger</Text>

        <FilterBar
          active={range}
          onChange={(k) => setRange(k as any)}
          options={[
            { key: 'today', label: `Today (${data?.hisaab?.todayDate || 'IST'})` },
            { key: 'week', label: 'Last 7 Days' },
          ]}
        />

        <View style={styles.heroCard}>
          <Text style={styles.heroLabel}>Total Counter Revenue</Text>
          <Text style={styles.heroValue}>
            {formatINR((bucket?.totalRevenue || 0) + (bucket?.passSales || 0))}
          </Text>
          <Text style={styles.heroSub}>
            {bucket?.orders || 0} orders · {(bucket?.bwPages || 0) + (bucket?.colorPages || 0)} total pages
          </Text>
        </View>

        <View style={styles.grid}>
          {[
            { label: 'B&W Pages', value: String(bucket?.bwPages || 0) },
            { label: 'Colour Pages', value: String(bucket?.colorPages || 0) },
            { label: 'Cash Received', value: formatINR(bucket?.cashPaid || 0) },
            { label: 'UPI Received', value: formatINR(bucket?.upiPaid || 0) },
            { label: 'Pending / Unpaid', value: formatINR(bucket?.unpaidCash || 0) },
            { label: 'Add-on Profit', value: formatINR(bucket?.addonsRevenue || 0) },
            { label: 'Pass Advance', value: formatINR(bucket?.passSales || 0) },
            { label: 'Total Orders', value: String(bucket?.orders || 0) },
          ].map((m) => (
            <View key={m.label} style={styles.cell}>
              <Text style={styles.cellLabel}>{m.label}</Text>
              <Text style={styles.cellVal}>{m.value}</Text>
            </View>
          ))}
        </View>

        <ActionChip
          label="Share Hisaab on WhatsApp"
          variant="primary"
          icon={<Share2 size={15} color={COLORS.paper} strokeWidth={2.2} />}
          onPress={shareSummary}
        />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.paper },
  body: { padding: 16, paddingBottom: 32 },
  title: { fontSize: 22, fontWeight: '800', color: COLORS.ink, letterSpacing: -0.4 },
  subtitle: { fontSize: 12.5, color: COLORS.muted, marginTop: 2, marginBottom: 14 },
  heroCard: {
    backgroundColor: COLORS.ink,
    borderRadius: RADIUS.lg,
    padding: 20,
    marginBottom: 14,
  },
  heroLabel: { color: '#A9B9AE', fontSize: 12, fontWeight: '700' },
  heroValue: {
    color: COLORS.paper,
    fontSize: 32,
    fontWeight: '800',
    marginTop: 4,
    fontVariant: ['tabular-nums'],
  },
  heroSub: { color: '#D3DDD6', fontSize: 12.5, marginTop: 6 },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: 16,
  },
  cell: {
    width: '48.3%',
    backgroundColor: COLORS.sheet,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.line,
    padding: 14,
  },
  cellLabel: { fontSize: 11.5, fontWeight: '600', color: COLORS.muted },
  cellVal: {
    fontSize: 19,
    fontWeight: '800',
    color: COLORS.ink,
    marginTop: 4,
    fontVariant: ['tabular-nums'],
  },
});
