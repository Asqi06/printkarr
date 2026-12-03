import React, { useEffect, useState } from 'react';
import { Alert, Linking, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as WebBrowser from 'expo-web-browser';
import {
  ChevronRight,
  LogOut,
  MapPin,
  MessageCircle,
  QrCode,
  Receipt,
  Save,
} from 'lucide-react-native';
import { API_BASE, useCustomer } from '../../src/api/customer';
import { PressableScale } from '../../src/ui/PressableScale';
import { CARD_SHADOW, COLORS, MONO_FONT, RADIUS } from '../../src/ui/tokens';

export default function CustomerAccountScreen() {
  const insets = useSafeAreaInsets();
  const { profile, saveProfile, resetProfile, localities, orders, refreshOrders } = useCustomer();

  const [editing, setEditing] = useState(false);
  const [showQr, setShowQr] = useState(false);
  const [name, setName] = useState(profile.name);
  const [phone, setPhone] = useState(profile.phone);
  const [locality, setLocality] = useState(profile.locality);
  const [address, setAddress] = useState(profile.address);
  const [pin, setPin] = useState(profile.pin);
  const [shopSlug, setShopSlug] = useState('');

  useEffect(() => {
    setName(profile.name);
    setPhone(profile.phone);
    setLocality(profile.locality);
    setAddress(profile.address);
    setPin(profile.pin);
  }, [profile]);

  const completedCount = orders.filter((o) => o.status === 'DELIVERED').length;
  const activeCount = orders.filter(
    (o) => !['DELIVERED', 'CANCELLED', 'REFUNDED', 'PAYMENT_FAILED'].includes(o.status)
  ).length;

  const initials = (profile.name || 'PK')
    .split(' ')
    .map((s) => s[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const handleSave = async () => {
    await saveProfile({
      name: name.trim() || 'PrintKarr Customer',
      phone: phone.replace(/\D/g, '').slice(-10),
      locality,
      address: address.trim(),
      pin: pin.trim(),
      onboarded: true,
    });
    await refreshOrders();
    setEditing(false);
    Alert.alert('Saved', 'Your delivery address & live tracking mobile number are updated.');
  };

  return (
    <View style={styles.root}>
      <StatusBar style="dark" />

      {/* Stitch Blinkit Yellow Profile Header */}
      <View style={[styles.header, { paddingTop: Math.max(insets.top + 12, 44) }]}>
        <View style={styles.headerLeft}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{initials}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.name} numberOfLines={1}>
              {profile.name || 'PrintKarr Guest'}
            </Text>
            <Text style={styles.phone}>
              {profile.phone ? `+91 ${profile.phone}` : 'Tap Edit to add mobile'}
            </Text>
          </View>
        </View>

        <PressableScale style={styles.editPill} onPress={() => setEditing((v) => !v)}>
          <Text style={styles.editText}>{editing ? 'Close' : 'Edit'}</Text>
        </PressableScale>
      </View>

      <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
        {/* Stitch 2-Column Summary Cards */}
        <View style={styles.statGrid}>
          <View style={styles.statCard}>
            <Text style={styles.statLabel}>Active prints</Text>
            <Text style={styles.statVal}>{activeCount}</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statLabel}>Completed prints</Text>
            <Text style={styles.statVal}>{completedCount}</Text>
          </View>
        </View>

        {/* Stitch Warm Yellow Partner Counter Banner */}
        <View style={styles.passBanner}>
          <View style={{ flex: 1 }}>
            <Text style={styles.passTitle}>Partner Shop Counter QR</Text>
            <Text style={styles.passSub}>Upload directly to any PrintKarr shop auto-printer</Text>
          </View>
          <PressableScale style={styles.passBtn} onPress={() => setShowQr((v) => !v)}>
            <Text style={styles.passBtnText}>{showQr ? 'Hide' : 'Open QR'}</Text>
          </PressableScale>
        </View>

        {showQr && (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Enter Partner Shop Code</Text>
            <View style={styles.rowInput}>
              <TextInput
                value={shopSlug}
                onChangeText={setShopSlug}
                autoCapitalize="none"
                autoCorrect={false}
                placeholder="e.g. pilot"
                placeholderTextColor={COLORS.muted}
                style={[styles.input, { flex: 1, fontFamily: MONO_FONT }]}
              />
              <PressableScale
                style={styles.passBtn}
                onPress={() => {
                  const slug = shopSlug.trim().toLowerCase();
                  if (!slug) {
                    Alert.alert('Enter shop code', 'Example: pilot');
                    return;
                  }
                  WebBrowser.openBrowserAsync(`${API_BASE}/s/${encodeURIComponent(slug)}`).catch(() => {});
                }}
              >
                <Text style={styles.passBtnText}>Go</Text>
              </PressableScale>
            </View>
          </View>
        )}

        {/* Inline Address & Profile Editor */}
        {editing && (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Edit Profile &amp; Saved Address</Text>
            <TextInput value={name} onChangeText={setName} placeholder="Full name" placeholderTextColor={COLORS.muted} style={styles.input} />
            <TextInput value={phone} onChangeText={setPhone} keyboardType="phone-pad" placeholder="10-digit mobile" placeholderTextColor={COLORS.muted} style={styles.input} />
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 7 }}>
              {localities.map((loc) => (
                <PressableScale
                  key={loc.id}
                  onPress={() => setLocality(loc.id)}
                  style={[styles.chip, locality === loc.id && styles.chipActive]}
                >
                  <Text style={[styles.chipText, locality === loc.id && styles.chipTextActive]}>
                    {loc.name.split('/')[0].trim()}
                  </Text>
                </PressableScale>
              ))}
            </ScrollView>
            <TextInput value={address} onChangeText={setAddress} placeholder="Flat / Society / Landmark" placeholderTextColor={COLORS.muted} style={styles.input} />
            <TextInput value={pin} onChangeText={setPin} keyboardType="number-pad" maxLength={6} placeholder="6-digit pincode" placeholderTextColor={COLORS.muted} style={styles.input} />
            <PressableScale style={styles.saveBtn} onPress={handleSave}>
              <Save size={15} color={COLORS.onSecondary} strokeWidth={2.2} />
              <Text style={styles.saveBtnText}>Save Profile</Text>
            </PressableScale>
          </View>
        )}

        {/* Stitch Clean Divided Settings List */}
        <View style={styles.listCard}>
          <PressableScale style={styles.listRow} onPress={() => router.push('/(tabs)/track')}>
            <View style={styles.listLeft}>
              <Receipt size={19} color={COLORS.muted} strokeWidth={2} />
              <Text style={styles.listText}>Your print orders</Text>
            </View>
            <ChevronRight size={17} color={COLORS.muted} strokeWidth={2} />
          </PressableScale>

          <PressableScale style={[styles.listRow, styles.rowBorder]} onPress={() => setEditing(true)}>
            <View style={styles.listLeft}>
              <MapPin size={19} color={COLORS.muted} strokeWidth={2} />
              <Text style={styles.listText}>Saved addresses</Text>
            </View>
            <ChevronRight size={17} color={COLORS.muted} strokeWidth={2} />
          </PressableScale>

          <PressableScale
            style={[styles.listRow, styles.rowBorder]}
            onPress={() => setShowQr((v) => !v)}
          >
            <View style={styles.listLeft}>
              <QrCode size={19} color={COLORS.muted} strokeWidth={2} />
              <Text style={styles.listText}>Shop counter QR print</Text>
            </View>
            <ChevronRight size={17} color={COLORS.muted} strokeWidth={2} />
          </PressableScale>

          <PressableScale
            style={[styles.listRow, styles.rowBorder]}
            onPress={() => Linking.openURL('https://wa.me/919016703180').catch(() => {})}
          >
            <View style={styles.listLeft}>
              <MessageCircle size={19} color={COLORS.success} strokeWidth={2} />
              <Text style={styles.listText}>WhatsApp support</Text>
            </View>
            <ChevronRight size={17} color={COLORS.muted} strokeWidth={2} />
          </PressableScale>

          <PressableScale
            style={[styles.listRow, styles.rowBorder]}
            onPress={async () => {
              await resetProfile();
              router.replace('/login');
            }}
          >
            <View style={styles.listLeft}>
              <LogOut size={19} color={COLORS.error} strokeWidth={2} />
              <Text style={[styles.listText, { color: COLORS.error }]}>Sign out / Switch mobile</Text>
            </View>
            <ChevronRight size={17} color={COLORS.muted} strokeWidth={2} />
          </PressableScale>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.canvas },
  header: {
    backgroundColor: COLORS.primary,
    borderBottomLeftRadius: RADIUS.xl,
    borderBottomRightRadius: RADIUS.xl,
    paddingHorizontal: 16,
    paddingBottom: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 },
  avatar: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: COLORS.obsidian,
    borderWidth: 2,
    borderColor: COLORS.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { fontSize: 18, fontWeight: '800', color: COLORS.primary },
  name: { fontSize: 20, fontWeight: '800', color: COLORS.onPrimary, letterSpacing: -0.2 },
  phone: { fontFamily: MONO_FONT, fontSize: 12.5, color: '#3B3418', marginTop: 2 },
  editPill: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.outline,
    borderRadius: RADIUS.pill,
    paddingHorizontal: 14,
    paddingVertical: 7,
  },
  editText: { fontSize: 12.5, fontWeight: '700', color: COLORS.ink },
  body: { padding: 16, paddingBottom: 34, gap: 16 },
  statGrid: { flexDirection: 'row', gap: 12 },
  statCard: {
    flex: 1,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.outline,
    padding: 14,
    gap: 4,
    ...CARD_SHADOW,
  },
  statLabel: { fontSize: 12, color: COLORS.muted, fontWeight: '500' },
  statVal: {
    fontFamily: MONO_FONT,
    fontSize: 22,
    fontWeight: '700',
    color: COLORS.ink,
    fontVariant: ['tabular-nums'],
  },
  passBanner: {
    backgroundColor: COLORS.primarySoft,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.primary,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  passTitle: { fontSize: 15, fontWeight: '700', color: COLORS.ink },
  passSub: { fontSize: 12.5, color: COLORS.muted, marginTop: 2 },
  passBtn: {
    backgroundColor: COLORS.secondary,
    borderRadius: RADIUS.md,
    paddingHorizontal: 14,
    paddingVertical: 9,
  },
  passBtnText: { color: COLORS.onSecondary, fontSize: 12.5, fontWeight: '700' },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.outline,
    padding: 15,
    gap: 10,
    ...CARD_SHADOW,
  },
  cardTitle: { fontSize: 15, fontWeight: '700', color: COLORS.ink },
  rowInput: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  input: {
    backgroundColor: COLORS.surfaceLow,
    borderWidth: 1,
    borderColor: COLORS.outlineStrong,
    borderRadius: RADIUS.md,
    paddingHorizontal: 13,
    paddingVertical: 11,
    fontSize: 13.5,
    color: COLORS.ink,
  },
  chip: {
    backgroundColor: COLORS.surfaceLow,
    borderWidth: 1,
    borderColor: COLORS.outline,
    borderRadius: RADIUS.pill,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  chipActive: { backgroundColor: COLORS.secondarySoft, borderColor: COLORS.secondary },
  chipText: { fontSize: 12, fontWeight: '600', color: COLORS.ink2 },
  chipTextActive: { color: COLORS.successInk, fontWeight: '700' },
  saveBtn: {
    backgroundColor: COLORS.secondary,
    borderRadius: RADIUS.md,
    paddingVertical: 13,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  saveBtnText: { color: COLORS.onSecondary, fontSize: 14, fontWeight: '700' },
  listCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.outline,
    overflow: 'hidden',
    ...CARD_SHADOW,
  },
  listRow: {
    paddingHorizontal: 16,
    paddingVertical: 15,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 52,
  },
  rowBorder: { borderTopWidth: 1, borderTopColor: COLORS.outline },
  listLeft: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  listText: { fontSize: 14.5, fontWeight: '600', color: COLORS.ink },
});
