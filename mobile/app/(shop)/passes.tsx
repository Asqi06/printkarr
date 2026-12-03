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
import { SafeAreaView } from 'react-native-safe-area-context';
import { Plus } from 'lucide-react-native';
import { useFeed } from '../../src/api/FeedContext';
import { ActionChip, EmptyBox } from '../../src/ui/ActionPrimitives';
import { COLORS, formatINR, MONO_FONT, RADIUS } from '../../src/ui/tokens';

export default function ShopPassesScreen() {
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
      Alert.alert('Print Pass updated', 'Customer can now redeem pages by entering their mobile number at your QR counter.');
    } catch (e: any) {
      Alert.alert('Could not issue pass', e?.message || 'Check details and retry.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.body}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={COLORS.ink} />}
      >
        <Text style={styles.title}>Prepaid Print Passes</Text>
        <Text style={styles.subtitle}>Lock in regular college &amp; coaching students with advance bundles</Text>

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
              <Text style={styles.miniLabel}>Colour Pages</Text>
              <TextInput value={colorCredits} onChangeText={setColorCredits} keyboardType="number-pad" style={styles.input} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.miniLabel}>Paid (₹)</Text>
              <TextInput value={amountPaid} onChangeText={setAmountPaid} keyboardType="number-pad" style={styles.input} />
            </View>
          </View>
          <ActionChip
            label={busy ? 'Saving…' : 'Issue / Add Credits'}
            variant="accent"
            disabled={busy || !canPasses}
            icon={<Plus size={15} color={COLORS.paper} strokeWidth={2.3} />}
            onPress={submit}
          />
        </View>

        <Text style={styles.sectionHead}>Active Pass Holders ({passes.length})</Text>
        {passes.length === 0 ? (
          <EmptyBox
            title="No print passes yet"
            subtitle="Offer 100 B&W pages for ₹150 upfront so students always come back to your counter."
          />
        ) : (
          passes.map((p) => (
            <View key={p.id} style={styles.passRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.passName}>{p.customer_name}</Text>
                <Text style={styles.passPhone}>{p.phone}</Text>
              </View>
              <View style={styles.creditsCol}>
                <Text style={styles.creditsVal}>
                  {p.bw_credits} B&amp;W · {p.color_credits} Col
                </Text>
                <Text style={styles.creditsPaid}>Paid {formatINR(p.total_paid)}</Text>
              </View>
            </View>
          ))
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.paper },
  body: { padding: 16, paddingBottom: 32 },
  title: { fontSize: 22, fontWeight: '800', color: COLORS.ink, letterSpacing: -0.4 },
  subtitle: { fontSize: 12.5, color: COLORS.muted, marginTop: 2, marginBottom: 14 },
  lockCard: {
    backgroundColor: COLORS.butter,
    borderRadius: RADIUS.md,
    padding: 12,
    marginBottom: 12,
  },
  lockText: { fontSize: 12.5, fontWeight: '700', color: COLORS.butterInk },
  formCard: {
    backgroundColor: COLORS.sheet,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.line,
    padding: 16,
    marginBottom: 18,
  },
  formTitle: { fontSize: 15, fontWeight: '800', color: COLORS.ink, marginBottom: 10 },
  miniLabel: { fontSize: 11, fontWeight: '700', color: COLORS.muted, marginBottom: 4 },
  input: {
    backgroundColor: COLORS.paper,
    borderWidth: 1,
    borderColor: COLORS.lineStrong,
    borderRadius: RADIUS.md,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: COLORS.ink,
    marginBottom: 10,
  },
  row3: { flexDirection: 'row', gap: 8 },
  sectionHead: { fontSize: 14, fontWeight: '800', color: COLORS.ink, marginBottom: 10 },
  passRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.sheet,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.line,
    padding: 14,
    marginBottom: 8,
  },
  passName: { fontSize: 14.5, fontWeight: '700', color: COLORS.ink },
  passPhone: { fontSize: 12, color: COLORS.muted, fontFamily: MONO_FONT, marginTop: 2 },
  creditsCol: { alignItems: 'flex-end' },
  creditsVal: { fontSize: 13.5, fontWeight: '800', color: COLORS.mintInk, fontVariant: ['tabular-nums'] },
  creditsPaid: { fontSize: 11.5, color: COLORS.muted, marginTop: 2 },
});
