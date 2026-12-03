import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as WebBrowser from 'expo-web-browser';
import { Printer, UserCheck } from 'lucide-react-native';
import { API_BASE, useCustomer } from '../src/api/customer';
import { LoginHeroIllustration } from '../src/ui/CategoryArt';
import { PressableScale } from '../src/ui/PressableScale';
import { CARD_SHADOW, COLORS, MONO_FONT, RADIUS } from '../src/ui/tokens';

export default function CustomerLoginScreen() {
  const insets = useSafeAreaInsets();
  const { profile, saveProfile, refreshOrders } = useCustomer();
  const [phone, setPhone] = useState(profile.phone || '');
  const [name, setName] = useState(profile.name || '');
  const [focused, setFocused] = useState(false);
  const [error, setError] = useState('');

  const handleContinue = async () => {
    const digits = phone.replace(/\D/g, '');
    if (digits.length < 10) {
      setError('Enter a valid 10-digit Indian mobile number.');
      return;
    }
    setError('');
    await saveProfile({
      phone: digits.slice(-10),
      name: name.trim() || profile.name || 'PrintKarr Customer',
      onboarded: true,
    });
    refreshOrders().catch(() => {});
    router.replace('/(tabs)/home');
  };

  const handleSkip = async () => {
    await saveProfile({ onboarded: true });
    router.replace('/(tabs)/home');
  };

  return (
    <View style={styles.root}>
      <StatusBar style="dark" />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled" bounces={false}>
          <View>
            {/* Stitch Blinkit Yellow Brand Hero */}
            <View style={[styles.hero, { paddingTop: Math.max(insets.top + 12, 44) }]}>
              <View style={styles.heroTop}>
                <View style={styles.brandRow}>
                  <View style={styles.brandIcon}>
                    <Printer size={18} color={COLORS.onSecondary} strokeWidth={2.2} />
                  </View>
                  <Text style={styles.brandName}>Printkarr</Text>
                  <View style={styles.badge10}>
                    <Text style={styles.badge10Text}>10 mins</Text>
                  </View>
                </View>

                <PressableScale onPress={handleSkip} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
                  <Text style={styles.skipText}>Skip</Text>
                </PressableScale>
              </View>

              <View style={styles.artFrame}>
                <LoginHeroIllustration />
              </View>
            </View>

            {/* Stitch Auth Card */}
            <View style={styles.main}>
              <View style={styles.card}>
                <View style={{ gap: 4 }}>
                  <Text style={styles.title}>10-min doorstep prints</Text>
                  <Text style={styles.subtitle}>
                    Documents, photos &amp; ID cards printed in Vapi &amp; Daman and delivered fast.
                  </Text>
                </View>

                <View style={{ gap: 12 }}>
                  <View style={{ gap: 6 }}>
                    <Text style={styles.label}>Mobile number</Text>
                    <View style={[styles.phoneRow, focused && styles.phoneRowFocused]}>
                      <Text style={styles.countryCode}>+91</Text>
                      <View style={styles.dividerV} />
                      <TextInput
                        value={phone}
                        onChangeText={(t) => {
                          setPhone(t);
                          setError('');
                        }}
                        onFocus={() => setFocused(true)}
                        onBlur={() => setFocused(false)}
                        keyboardType="phone-pad"
                        maxLength={12}
                        placeholder="98765 43210"
                        placeholderTextColor={COLORS.muted}
                        style={styles.phoneInput}
                      />
                    </View>
                  </View>

                  <View style={{ gap: 6 }}>
                    <Text style={styles.label}>Your name (optional)</Text>
                    <TextInput
                      value={name}
                      onChangeText={setName}
                      placeholder="e.g. Ananya Sharma"
                      placeholderTextColor={COLORS.muted}
                      style={styles.textInput}
                      onSubmitEditing={handleContinue}
                    />
                  </View>

                  {Boolean(error) && (
                    <Text style={styles.errorText} accessibilityRole="alert">
                      {error}
                    </Text>
                  )}

                  <PressableScale style={styles.primaryCta} onPress={handleContinue}>
                    <Text style={styles.primaryCtaText}>Continue to Printkarr</Text>
                  </PressableScale>

                  <View style={styles.orRow}>
                    <View style={styles.orLine} />
                    <Text style={styles.orText}>or</Text>
                    <View style={styles.orLine} />
                  </View>

                  <PressableScale style={styles.outlineCta} onPress={handleSkip}>
                    <UserCheck size={17} color={COLORS.ink} strokeWidth={2.1} />
                    <Text style={styles.outlineCtaText}>Continue as Guest</Text>
                  </PressableScale>
                </View>
              </View>
            </View>
          </View>

          <View style={styles.footer}>
            <PressableScale
              onPress={() => WebBrowser.openBrowserAsync(`${API_BASE}/for-shops`).catch(() => {})}
            >
              <Text style={styles.partnerLink}>Print shop partner?</Text>
            </PressableScale>
            <Text style={styles.footerRight}>Printkarr Express</Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.canvas },
  scroll: { flexGrow: 1, justifyContent: 'space-between', paddingBottom: 20 },
  hero: {
    backgroundColor: COLORS.primary,
    borderBottomLeftRadius: RADIUS.xl,
    borderBottomRightRadius: RADIUS.xl,
    paddingHorizontal: 16,
    paddingBottom: 22,
    gap: 16,
  },
  heroTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  brandIcon: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: COLORS.obsidian,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandName: { fontSize: 18, fontWeight: '800', color: COLORS.onPrimary, letterSpacing: -0.2 },
  badge10: {
    backgroundColor: COLORS.secondary,
    borderRadius: RADIUS.pill,
    paddingHorizontal: 9,
    paddingVertical: 3,
  },
  badge10Text: { color: COLORS.onSecondary, fontSize: 11.5, fontWeight: '700' },
  skipText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.onPrimary,
    textDecorationLine: 'underline',
  },
  artFrame: {
    borderRadius: RADIUS.lg,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.outline,
    overflow: 'hidden',
    ...CARD_SHADOW,
  },
  main: { paddingHorizontal: 16, paddingTop: 18 },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.outline,
    padding: 18,
    gap: 18,
    ...CARD_SHADOW,
  },
  title: { fontSize: 27, fontWeight: '800', color: COLORS.ink, letterSpacing: -0.5, lineHeight: 33 },
  subtitle: { fontSize: 13.5, color: COLORS.muted, lineHeight: 19 },
  label: { fontSize: 12, fontWeight: '600', color: COLORS.ink },
  phoneRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: COLORS.surfaceLow,
    borderWidth: 1.5,
    borderColor: COLORS.outline,
    borderRadius: RADIUS.md,
    paddingHorizontal: 13,
    paddingVertical: 11,
  },
  phoneRowFocused: { borderColor: COLORS.secondary, backgroundColor: COLORS.surface },
  countryCode: {
    fontFamily: MONO_FONT,
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.ink,
    fontVariant: ['tabular-nums'],
  },
  dividerV: { width: 1, height: 20, backgroundColor: COLORS.outlineStrong },
  phoneInput: {
    flex: 1,
    fontFamily: MONO_FONT,
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.ink,
    padding: 0,
    fontVariant: ['tabular-nums'],
  },
  textInput: {
    backgroundColor: COLORS.surfaceLow,
    borderWidth: 1,
    borderColor: COLORS.outline,
    borderRadius: RADIUS.md,
    paddingHorizontal: 13,
    paddingVertical: 12,
    fontSize: 14,
    color: COLORS.ink,
  },
  errorText: { fontSize: 12.5, fontWeight: '600', color: COLORS.error },
  primaryCta: {
    backgroundColor: COLORS.secondary,
    borderRadius: RADIUS.md,
    paddingVertical: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryCtaText: { color: COLORS.onSecondary, fontSize: 15, fontWeight: '700' },
  orRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  orLine: { flex: 1, height: 1, backgroundColor: COLORS.outline },
  orText: { fontSize: 12, color: COLORS.muted, fontWeight: '500' },
  outlineCta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.outlineStrong,
    borderRadius: RADIUS.md,
    paddingVertical: 13,
    ...CARD_SHADOW,
  },
  outlineCtaText: { fontSize: 14.5, fontWeight: '600', color: COLORS.ink },
  footer: {
    paddingHorizontal: 18,
    paddingTop: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  partnerLink: { fontSize: 12.5, fontWeight: '700', color: COLORS.successInk },
  footerRight: { fontSize: 12, color: COLORS.muted, fontWeight: '500' },
});
