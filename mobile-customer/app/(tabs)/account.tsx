import React, { useEffect, useState } from 'react';
import { Alert, Linking, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as WebBrowser from 'expo-web-browser';
import { ExternalLink, MessageCircle, Phone, QrCode, Save, User } from 'lucide-react-native';
import { API_BASE, useCustomer } from '../../src/api/customer';
import { PressableScale } from '../../src/ui/PressableScale';
import { CARD_SHADOW, COLORS, MONO_FONT, RADIUS } from '../../src/ui/tokens';

export default function CustomerAccountScreen() {
  const insets = useSafeAreaInsets();
  const { profile, saveProfile, localities, refreshOrders } = useCustomer();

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

  const handleSave = async () => {
    await saveProfile({
      name: name.trim(),
      phone: phone.replace(/\D/g, '').slice(-10),
      locality,
      address: address.trim(),
      pin: pin.trim(),
    });
    await refreshOrders();
    Alert.alert('Saved!', 'Your default delivery details & live order tracking phone are updated.');
  };

  return (
    <View style={styles.root}>
      <View style={[styles.header, { paddingTop: Math.max(insets.top + 10, 42) }]}>
        <View style={styles.headerRow}>
          <View style={styles.headerIcon}>
            <User size={18} color={COLORS.onPrimary} strokeWidth={2.4} />
          </View>
          <View>
            <Text style={styles.headerTitle}>Your Account</Text>
            <Text style={styles.headerSub}>Saved Vapi/Daman address &amp; counter shortcuts</Text>
          </View>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Default Delivery Profile</Text>
          <Text style={styles.cardSub}>
            Auto-fills your name, mobile &amp; address for 2-tap checkout and instant live tracking.
          </Text>

          <TextInput
            value={name}
            onChangeText={setName}
            placeholder="Full name"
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

          <TextInput
            value={address}
            onChangeText={setAddress}
            placeholder="Flat / Society / Landmark"
            placeholderTextColor={COLORS.muted}
            style={styles.input}
          />
          <TextInput
            value={pin}
            onChangeText={setPin}
            keyboardType="number-pad"
            maxLength={6}
            placeholder="6-digit Pincode"
            placeholderTextColor={COLORS.muted}
            style={styles.input}
          />

          <PressableScale style={styles.primaryBtn} onPress={handleSave}>
            <Save size={15} color={COLORS.onSecondary} strokeWidth={2.3} />
            <Text style={styles.primaryBtnText}>Save Profile</Text>
          </PressableScale>
        </View>

        {/* Local Partner Counter QR Shortcut */}
        <View style={styles.card}>
          <View style={styles.rowIcon}>
            <QrCode size={18} color={COLORS.ink} strokeWidth={2.2} />
            <Text style={styles.cardTitle}>Standing at a PrintKarr Partner Shop?</Text>
          </View>
          <Text style={styles.cardSub}>
            Enter the shop code shown on their counter poster to upload directly to their auto-printer.
          </Text>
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
              style={styles.yellowBtn}
              onPress={() => {
                const clean = shopSlug.trim().toLowerCase();
                if (!clean) {
                  Alert.alert('Enter shop code', 'Example: pilot');
                  return;
                }
                WebBrowser.openBrowserAsync(`${API_BASE}/s/${encodeURIComponent(clean)}`).catch(() => {});
              }}
            >
              <Text style={styles.yellowBtnText}>Open</Text>
              <ExternalLink size={14} color={COLORS.onPrimary} strokeWidth={2.3} />
            </PressableScale>
          </View>
        </View>

        {/* Support Card */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>PrintKarr Vapi &amp; Daman Support</Text>
          <Text style={styles.cardSub}>Sarjan Residency, near Saga Casa, Chala, Vapi 396191</Text>
          <View style={styles.twoCol}>
            <PressableScale
              style={styles.outlineBtn}
              onPress={() => Linking.openURL('tel:+919016703180').catch(() => {})}
            >
              <Phone size={15} color={COLORS.successInk} strokeWidth={2.2} />
              <Text style={styles.outlineBtnText}>Call Desk</Text>
            </PressableScale>
            <PressableScale
              style={[styles.primaryBtn, { flex: 1 }]}
              onPress={() => Linking.openURL('https://wa.me/919016703180').catch(() => {})}
            >
              <MessageCircle size={15} color={COLORS.onSecondary} strokeWidth={2.2} />
              <Text style={styles.primaryBtnText}>WhatsApp</Text>
            </PressableScale>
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
  },
  headerRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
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
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.outline,
    padding: 16,
    gap: 10,
    ...CARD_SHADOW,
  },
  rowIcon: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  cardTitle: { fontSize: 15.5, fontWeight: '700', color: COLORS.ink },
  cardSub: { fontSize: 12.5, color: COLORS.muted, lineHeight: 18 },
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
    backgroundColor: COLORS.surfaceContainer,
    borderRadius: RADIUS.pill,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: COLORS.outline,
  },
  chipActive: { backgroundColor: COLORS.obsidian, borderColor: COLORS.obsidian },
  chipText: { fontSize: 12, fontWeight: '600', color: COLORS.ink2 },
  chipTextActive: { color: COLORS.onSecondary },
  primaryBtn: {
    backgroundColor: COLORS.secondary,
    borderRadius: RADIUS.md,
    paddingVertical: 13,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  primaryBtnText: { color: COLORS.onSecondary, fontSize: 14, fontWeight: '700' },
  rowInput: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  yellowBtn: {
    backgroundColor: COLORS.primary,
    borderRadius: RADIUS.md,
    paddingHorizontal: 16,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  yellowBtnText: { color: COLORS.onPrimary, fontSize: 13.5, fontWeight: '700' },
  twoCol: { flexDirection: 'row', gap: 8, marginTop: 4 },
  outlineBtn: {
    flex: 1,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    borderColor: COLORS.outlineStrong,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  outlineBtnText: { color: COLORS.ink, fontSize: 13.5, fontWeight: '700' },
});
