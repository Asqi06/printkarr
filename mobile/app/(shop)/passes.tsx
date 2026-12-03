import React, { useState } from 'react';
import {
  Alert,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Plus, Ticket } from 'lucide-react-native';
import { useFeed } from '../../src/api/FeedContext';
import { ActionChip, EmptyBox, LivePulseBadge } from '../../src/ui/ActionPrimitives';
import { CARD_SHADOW, COLORS, formatINR, MONO_FONT, RADIUS } from '../../src/ui/tokens';

export default function ShopPassesScreen() {
  const insets = useSafeAreaInsets();
  const { data, refreshing, refresh, mutate } = useFeed();
  const [phone, setPhone] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [bwCredits, setBwCredits] = useState('100');
  const [colorCredits, setColorCredits] = useState('0');
  const [amountPaid, setAmountPaid] = useState('150');
  const [busy, setBusy] = useState(false);

  const passes = data?.passes || [];
  const canPasses = data?.entitlements?.canPrintPasses !== false;

  const submit = async () => {
    setBusy(true);
    try {
      await mutate({
        action: 'topup_pass',
        phone,
        customerName,
        bwCredits: Number(bwCredits) || 0,
        colorCredits: Number(colorCredits) || 0,
        amountPaid: Number(amountPaid) || 0,
      });
      setPhone('');
      setCustomerName('');
      Alert.alert(
        'Print Pass updated',
        'Customer can now redeem pages by entering their 10-digit mobile number at your QR counter.'
      );
    } catch (e: any) {
      Alert.alert('Could not issue pass', e?.message || 'Check details and retry.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={styles.root}>
      <View style={[styles.header, { paddingTop: Math.max(insets.top + 10, 42) }]}>
        <View style={styles.headerRow}>
          <View style={styles.headerLeft}>
            <View style={styles.headerIcon}>
              <Ticket size={18} color={COLORS.onPrimary} strokeWidth={2.3} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.headerTitle}>Prepaid Print Passes</Text>
              <Text style={styles.headerSub}>Lock in college &amp; coaching regulars</Text>
            </View>
          </View>
          <LivePulseBadge label={`${passes.length} Active`} online />
        </View>
      </View>

      <ScrollView
        contentContainerStyle={styles.body}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={COLORS.secondary} />
        }
      >
        {!canPasses && (
          <View style={styles.lockCard}>
            <Text style={styles.lockText}>
              Prepaid Print Passes are included in the 15-day Free Trial and Advanced plan (₹699/mo).
            </Text>
          </View>
        )}

        <View style={styles.formCard}>
          <Text style={styles.formTitle}>Issue or Top-up Pass</Text>
          <TextInput
            value={customerName}
            onChangeText={setCustomerName}
            placeholder="Student / Customer name"
            placeholderTextColor={COLORS.muted}
            style={styles.input}
          />
          <TextInput
            value={phone}
            onChangeText={setPhone}
            keyboardType="phone-pad"
            placeholder="10-digit mobile number"
            placeholderTextColor={COLORS.muted}
            style={styles.input}
          />
          <View style={styles.row3}>
            <View style={{ flex: 1 }}>
              <Text style={styles.miniLabel}>B&amp;W Pages</Text>
              <TextInput value={bwCredits} onChangeText={setBwCredits} keyboardType="number-pad" style={styles.input} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.miniLabel}>Colour</Text>
              <TextInput value={colorCredits} onChangeText={setColorCredits} keyboardType="number-pad" style={styles.input} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.miniLabel}>Paid (₹)</Text>
              <TextInput value={amountPaid} onChangeText={setAmountPaid} keyboardType="number-pad" style={styles.input} />
            </View>
          </View>
          <ActionChip
            label={busy ? 'Saving…' : 'Issue / Add Credits'}
            variant="primary"
            disabled={busy || !canPasses}
            icon={<Plus size={15} color={COLORS.onSecondary} strokeWidth={2.3} />}
            onPress={submit}
          />
        </View>

        <Text style={styles.sectionHead}>Active Pass Holders ({passes.length})</Text>
        {passes.length === 0 ? (
          <EmptyBox
            title="No print passes yet"
            subtitle="Sell 100 B&W pages for ₹150 upfront so regulars always return to your counter."
          />
        ) : (
          <View style={styles.listCard}>
            {passes.map((p, idx) => (
              <View key={p.id} style={[styles.passRow, idx > 0 && styles.rowBorder]}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.passName}>{p.customer_name}</Text>
                  <Text style={styles.passPhone}>{p.phone}</Text>
                </View>
                <View style={styles.creditsCol}>
                  <Text style={styles.creditsVal}>
                    {p.bw_credits} B&amp;W • {p.color_credits} Col
                  </Text>
                  <Text style={styles.creditsPaid}>Paid {formatINR(p.total_paid)}</Text>
                </View>
              </View>
            ))}
          </View>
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
  body: { padding: 16, paddingBottom: 112, gap: 14 },
  lockCard: { backgroundColor: COLORS.warningSoft, borderRadius: RADIUS.md, padding: 12 },
  lockText: { fontSize: 12.5, fontWeight: '700', color: COLORS.warningInk },
  formCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.outline,
    padding: 16,
    ...CARD_SHADOW,
  },
  formTitle: { fontSize: 15.5, fontWeight: '700', color: COLORS.ink, marginBottom: 12 },
  miniLabel: { fontSize: 11.5, fontWeight: '600', color: COLORS.muted, marginBottom: 4 },
  input: {
    backgroundColor: COLORS.surfaceLow,
    borderWidth: 1,
    borderColor: COLORS.outlineStrong,
    borderRadius: RADIUS.md,
    paddingHorizontal: 12,
    paddingVertical: 11,
    fontFamily: MONO_FONT,
    fontSize: 13,
    color: COLORS.ink,
    marginBottom: 10,
  },
  row3: { flexDirection: 'row', gap: 8 },
  sectionHead: { fontSize: 16, fontWeight: '700', color: COLORS.ink, marginTop: 4 },
  listCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.outline,
    overflow: 'hidden',
    ...CARD_SHADOW,
  },
  passRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 15,
  },
  rowBorder: { borderTopWidth: 1, borderTopColor: COLORS.outline },
  passName: { fontSize: 14.5, fontWeight: '600', color: COLORS.ink },
  passPhone: { fontFamily: MONO_FONT, fontSize: 12, color: COLORS.muted, marginTop: 2 },
  creditsCol: { alignItems: 'flex-end' },
  creditsVal: {
    fontFamily: MONO_FONT,
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.successInk,
    fontVariant: ['tabular-nums'],
  },
  creditsPaid: { fontSize: 11.5, color: COLORS.muted, marginTop: 2 },
});
