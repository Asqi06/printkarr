import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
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
import { ArrowRight, Bike, Printer, Server, ShieldCheck, Store } from 'lucide-react-native';
import { DEFAULT_API_BASE, loadSavedBaseUrl, loginMobile, useSession } from '../src/api/client';
import { openDocumentUrl } from '../src/ui/ActionPrimitives';
import { PressableScale } from '../src/ui/PressableScale';
import { CARD_SHADOW, COLORS, MONO_FONT, RADIUS } from '../src/ui/tokens';

type LoginMode = 'rider' | 'shop' | 'admin';

const ROLE_META: Record<
  LoginMode,
  { heading: string; sub: string; badge: string; cta: string }
> = {
  rider: {
    heading: 'Rider Fleet Sign In',
    sub: 'Access Vapi & Daman pickups and live routes',
    badge: '10-min SLA',
    cta: 'Start Rider Shift',
  },
  shop: {
    heading: 'Print Shop Partner Sign In',
    sub: 'Access live print queue, Hisaab & passes',
    badge: 'Hub Counter',
    cta: 'Open Shop Queue',
  },
  admin: {
    heading: 'Admin Ops Control Sign In',
    sub: 'City-wide SLA, fleet, leads & AOV console',
    badge: 'Ops Console',
    cta: 'Enter Ops Console',
  },
};

export default function LoginScreen() {
  const insets = useSafeAreaInsets();
  const { setSession } = useSession();
  const [mode, setMode] = useState<LoginMode>('admin');
  const [slug, setSlug] = useState('pilot');
  const [pin, setPin] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [apiBase, setApiBase] = useState(DEFAULT_API_BASE);
  const [showServer, setShowServer] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    loadSavedBaseUrl().then(setApiBase);
  }, []);

  const meta = ROLE_META[mode];

  const submit = async () => {
    setError('');
    setBusy(true);
    try {
      const session = await loginMobile({
        apiBase,
        mode,
        slug: mode === 'shop' ? slug : undefined,
        pin: mode === 'shop' ? pin : undefined,
        email: mode !== 'shop' ? email : undefined,
        password: mode !== 'shop' ? password : undefined,
      });
      await setSession(session);
      if (session.role === 'admin') router.replace('/(admin)/ops');
      else if (session.role === 'shop_owner') router.replace('/(shop)/queue');
      else router.replace('/(rider)/deliveries');
    } catch (e: any) {
      setError(e?.message || 'Sign-in failed. Check credentials.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={styles.root}>
      <StatusBar style="dark" />
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          bounces={false}
        >
          {/* Stitch Blinkit Yellow Rounded-Bottom Hero Header */}
          <View style={[styles.hero, { paddingTop: Math.max(insets.top + 14, 46) }]}>
            <View style={styles.heroTop}>
              <View style={styles.brandRow}>
                <View style={styles.brandIcon}>
                  <Printer size={18} color={COLORS.onSecondary} strokeWidth={2.2} />
                </View>
                <Text style={styles.brandName}>Printkarr</Text>
                <View style={styles.partnerPill}>
                  <Text style={styles.partnerPillText}>Partner &amp; Ops</Text>
                </View>
              </View>

              <PressableScale onPress={() => openDocumentUrl(apiBase)}>
                <Text style={styles.webLink}>Customer site</Text>
              </PressableScale>
            </View>

            <Text style={styles.heroTitle}>Sign in to your workspace</Text>
            <Text style={styles.heroSub}>
              Choose your role to access live orders, dispatch, or hub ops.
            </Text>
          </View>

          <View style={styles.main}>
            {/* 3-Way Role Switcher (Stitch exact pill rail) */}
            <View style={styles.roleRail}>
              {(
                [
                  { key: 'rider', label: 'Rider', Icon: Bike },
                  { key: 'shop', label: 'Shop', Icon: Store },
                  { key: 'admin', label: 'Admin', Icon: ShieldCheck },
                ] as const
              ).map(({ key, label, Icon }) => {
                const active = mode === key;
                return (
                  <PressableScale
                    key={key}
                    onPress={() => {
                      setMode(key);
                      setError('');
                    }}
                    style={[styles.roleTab, active && styles.roleTabActive]}
                  >
                    <Icon
                      size={16}
                      color={active ? COLORS.secondary : COLORS.muted}
                      strokeWidth={2.2}
                    />
                    <Text style={[styles.roleText, active && styles.roleTextActive]}>
                      {label}
                    </Text>
                  </PressableScale>
                );
              })}
            </View>

            {/* Credentials Card */}
            <View style={styles.card}>
              <View style={styles.cardHead}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.cardTitle}>{meta.heading}</Text>
                  <Text style={styles.cardSub}>{meta.sub}</Text>
                </View>
                <View style={styles.slaChip}>
                  <Text style={styles.slaChipText}>{meta.badge}</Text>
                </View>
              </View>

              {mode === 'shop' ? (
                <View style={styles.fields}>
                  <View style={styles.field}>
                    <Text style={styles.label}>Hub Code / Shop Slug</Text>
                    <TextInput
                      value={slug}
                      onChangeText={setSlug}
                      autoCapitalize="none"
                      autoCorrect={false}
                      placeholder="pilot or your-shop-slug"
                      placeholderTextColor={COLORS.muted}
                      style={styles.input}
                    />
                  </View>
                  <View style={styles.field}>
                    <Text style={styles.label}>Partner Terminal PIN</Text>
                    <TextInput
                      value={pin}
                      onChangeText={setPin}
                      secureTextEntry
                      placeholder="Enter shop PIN"
                      placeholderTextColor={COLORS.muted}
                      style={styles.input}
                      onSubmitEditing={submit}
                    />
                  </View>
                </View>
              ) : (
                <View style={styles.fields}>
                  <View style={styles.field}>
                    <Text style={styles.label}>
                      {mode === 'admin' ? 'Work Email' : 'Rider / Admin Email'}
                    </Text>
                    <TextInput
                      value={email}
                      onChangeText={setEmail}
                      autoCapitalize="none"
                      autoCorrect={false}
                      keyboardType="email-address"
                      placeholder="printkarr1357@gmail.com"
                      placeholderTextColor={COLORS.muted}
                      style={styles.input}
                    />
                  </View>
                  <View style={styles.field}>
                    <Text style={styles.label}>Password</Text>
                    <TextInput
                      value={password}
                      onChangeText={setPassword}
                      secureTextEntry
                      placeholder="Enter password"
                      placeholderTextColor={COLORS.muted}
                      style={styles.input}
                      onSubmitEditing={submit}
                    />
                  </View>
                </View>
              )}

              {Boolean(error) && (
                <View style={styles.errorBox}>
                  <Text style={styles.errorText}>{error}</Text>
                </View>
              )}

              <PressableScale style={styles.cta} onPress={submit} disabled={busy}>
                {busy ? (
                  <ActivityIndicator color={COLORS.onSecondary} />
                ) : (
                  <>
                    <Text style={styles.ctaText}>{meta.cta}</Text>
                    <ArrowRight size={17} color={COLORS.onSecondary} strokeWidth={2.4} />
                  </>
                )}
              </PressableScale>
            </View>

            {/* Server Switcher */}
            <PressableScale
              style={styles.serverToggle}
              onPress={() => setShowServer((v) => !v)}
            >
              <Server size={13} color={COLORS.muted} strokeWidth={2} />
              <Text style={styles.serverText}>
                PrintKarr Cloud • {apiBase.replace(/^https?:\/\//, '')}
              </Text>
            </PressableScale>

            {showServer && (
              <View style={styles.serverCard}>
                <Text style={styles.label}>API Base URL</Text>
                <TextInput
                  value={apiBase}
                  onChangeText={setApiBase}
                  autoCapitalize="none"
                  autoCorrect={false}
                  placeholder="https://printkarr.in"
                  placeholderTextColor={COLORS.muted}
                  style={styles.input}
                />
              </View>
            )}
          </View>

          <Text style={styles.footer}>PrintKarr Partner Security • Vapi &amp; Daman Ops</Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: COLORS.canvas,
  },
  scroll: {
    flexGrow: 1,
    justifyContent: 'space-between',
    paddingBottom: 24,
  },
  hero: {
    backgroundColor: COLORS.primary,
    borderBottomLeftRadius: RADIUS.xl,
    borderBottomRightRadius: RADIUS.xl,
    paddingHorizontal: 18,
    paddingBottom: 24,
    gap: 10,
  },
  heroTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  brandIcon: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: COLORS.obsidian,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandName: {
    fontSize: 17,
    fontWeight: '800',
    color: COLORS.onPrimary,
    letterSpacing: -0.2,
  },
  partnerPill: {
    backgroundColor: COLORS.secondary,
    borderRadius: RADIUS.pill,
    paddingHorizontal: 9,
    paddingVertical: 3,
  },
  partnerPillText: {
    color: COLORS.onSecondary,
    fontSize: 11,
    fontWeight: '700',
  },
  webLink: {
    fontSize: 12.5,
    fontWeight: '600',
    color: COLORS.onPrimary,
    textDecorationLine: 'underline',
  },
  heroTitle: {
    fontSize: 28,
    fontWeight: '800',
    color: COLORS.onPrimary,
    letterSpacing: -0.5,
    lineHeight: 33,
  },
  heroSub: {
    fontSize: 13.5,
    color: '#3A3316',
    lineHeight: 19,
  },
  main: {
    paddingHorizontal: 16,
    paddingTop: 22,
    gap: 16,
  },
  roleRail: {
    flexDirection: 'row',
    backgroundColor: COLORS.surfaceContainer,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.outline,
    padding: 4,
    gap: 4,
  },
  roleTab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 11,
    borderRadius: RADIUS.md,
  },
  roleTabActive: {
    backgroundColor: COLORS.surface,
    ...CARD_SHADOW,
  },
  roleText: {
    fontSize: 12.5,
    fontWeight: '600',
    color: COLORS.muted,
  },
  roleTextActive: {
    color: COLORS.ink,
    fontWeight: '700',
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.outline,
    padding: 18,
    gap: 16,
    ...CARD_SHADOW,
  },
  cardHead: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 10,
  },
  cardTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: COLORS.ink,
    letterSpacing: -0.1,
  },
  cardSub: {
    fontSize: 13,
    color: COLORS.muted,
    marginTop: 2,
  },
  slaChip: {
    backgroundColor: COLORS.successSoft,
    borderRadius: RADIUS.pill,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  slaChipText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: COLORS.successInk,
  },
  fields: {
    gap: 12,
  },
  field: {
    gap: 5,
  },
  label: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.ink,
  },
  input: {
    backgroundColor: COLORS.surfaceLow,
    borderWidth: 1,
    borderColor: COLORS.outlineStrong,
    borderRadius: RADIUS.md,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontFamily: MONO_FONT,
    fontSize: 13,
    color: COLORS.ink,
  },
  errorBox: {
    backgroundColor: COLORS.errorSoft,
    borderRadius: RADIUS.sm,
    padding: 10,
  },
  errorText: {
    fontSize: 12.5,
    fontWeight: '600',
    color: COLORS.errorInk,
  },
  cta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: COLORS.secondary,
    borderRadius: RADIUS.md,
    paddingVertical: 15,
  },
  ctaText: {
    color: COLORS.onSecondary,
    fontSize: 15,
    fontWeight: '700',
  },
  serverToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 6,
  },
  serverText: {
    fontFamily: MONO_FONT,
    fontSize: 11.5,
    color: COLORS.muted,
  },
  serverCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.outline,
    padding: 14,
    gap: 6,
  },
  footer: {
    textAlign: 'center',
    fontSize: 12,
    color: COLORS.muted,
    marginTop: 22,
  },
});
