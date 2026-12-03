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
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Bike, Printer, Server, ShieldCheck } from 'lucide-react-native';
import { DEFAULT_API_BASE, loadSavedBaseUrl, loginMobile, useSession } from '../src/api/client';
import { PressableScale } from '../src/ui/PressableScale';
import { COLORS, MONO_FONT, RADIUS } from '../src/ui/tokens';

type LoginMode = 'shop' | 'admin' | 'rider';

export default function LoginScreen() {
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
      if (session.role === 'admin') router.replace('/(admin)/orders');
      else if (session.role === 'shop_owner') router.replace('/(shop)/queue');
      else router.replace('/(rider)/deliveries');
    } catch (e: any) {
      setError(e?.message || 'Sign-in failed.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.container}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.brandRow}>
            <View style={styles.brandMark}>
              <Printer size={20} color={COLORS.paper} strokeWidth={2.2} />
            </View>
            <View>
              <Text style={styles.brandName}>PrintKarr Partner</Text>
              <Text style={styles.brandTag}>OPERATIONS &amp; COUNTER DESK</Text>
            </View>
          </View>

          <Text style={styles.heading}>Sign in to live orders</Text>
          <Text style={styles.subhead}>
            Synced in real time with printkarr.in. Instant ring alerts on every new print order.
          </Text>

          {/* 3-role segmented selector */}
          <View style={styles.segmentWrap}>
            {(
              [
                { key: 'admin', label: 'Admin', Icon: ShieldCheck },
                { key: 'shop', label: 'Shop Counter', Icon: Printer },
                { key: 'rider', label: 'Rider', Icon: Bike },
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
                  style={[styles.segmentBtn, active && styles.segmentBtnActive]}
                >
                  <Icon size={15} color={active ? COLORS.paper : COLORS.ink2} strokeWidth={2.1} />
                  <Text style={[styles.segmentText, active && styles.segmentTextActive]}>
                    {label}
                  </Text>
                </PressableScale>
              );
            })}
          </View>

          <View style={styles.card}>
            {mode === 'shop' ? (
              <>
                <Text style={styles.label}>Shop Link ID (slug)</Text>
                <TextInput
                  value={slug}
                  onChangeText={setSlug}
                  autoCapitalize="none"
                  autoCorrect={false}
                  placeholder="e.g. pilot or sharma-xerox"
                  placeholderTextColor={COLORS.muted}
                  style={styles.input}
                />

                <Text style={styles.label}>Partner PIN</Text>
                <TextInput
                  value={pin}
                  onChangeText={setPin}
                  secureTextEntry
                  placeholder="Enter shop PIN"
                  placeholderTextColor={COLORS.muted}
                  style={styles.input}
                  onSubmitEditing={submit}
                />
              </>
            ) : (
              <>
                <Text style={styles.label}>
                  {mode === 'admin' ? 'Admin Email' : 'Rider / Admin Email'}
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
              </>
            )}

            {Boolean(error) && (
              <View style={styles.errorBox}>
                <Text style={styles.errorText}>{error}</Text>
              </View>
            )}

            <PressableScale
              style={styles.submitBtn}
              onPress={submit}
              disabled={busy}
            >
              {busy ? (
                <ActivityIndicator color={COLORS.paper} />
              ) : (
                <Text style={styles.submitText}>
                  {mode === 'admin'
                    ? 'Open Admin Desk'
                    : mode === 'shop'
                      ? 'Open Shop Counter'
                      : 'Start Delivery Shift'}
                </Text>
              )}
            </PressableScale>
          </View>

          <PressableScale
            style={styles.serverToggle}
            onPress={() => setShowServer((v) => !v)}
          >
            <Server size={14} color={COLORS.muted} strokeWidth={2} />
            <Text style={styles.serverToggleText}>
              Server: {apiBase.replace(/^https?:\/\//, '')}
            </Text>
          </PressableScale>

          {showServer && (
            <View style={styles.serverBox}>
              <Text style={styles.label}>PrintKarr API Base URL</Text>
              <TextInput
                value={apiBase}
                onChangeText={setApiBase}
                autoCapitalize="none"
                autoCorrect={false}
                placeholder="https://printkarr.in"
                placeholderTextColor={COLORS.muted}
                style={[styles.input, { fontFamily: MONO_FONT, fontSize: 13 }]}
              />
            </View>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: COLORS.paper,
  },
  container: {
    padding: 22,
    paddingTop: 28,
    paddingBottom: 40,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 28,
  },
  brandMark: {
    width: 42,
    height: 42,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandName: {
    fontSize: 17,
    fontWeight: '800',
    color: COLORS.ink,
  },
  brandTag: {
    fontSize: 10.5,
    fontWeight: '700',
    letterSpacing: 1.2,
    color: COLORS.muted,
    marginTop: 2,
  },
  heading: {
    fontSize: 28,
    fontWeight: '800',
    color: COLORS.ink,
    letterSpacing: -0.5,
  },
  subhead: {
    fontSize: 14,
    color: COLORS.ink2,
    lineHeight: 20,
    marginTop: 6,
    marginBottom: 22,
  },
  segmentWrap: {
    flexDirection: 'row',
    backgroundColor: COLORS.tray,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.line,
    padding: 4,
    gap: 4,
    marginBottom: 16,
  },
  segmentBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 11,
    borderRadius: RADIUS.sm,
  },
  segmentBtnActive: {
    backgroundColor: COLORS.ink,
  },
  segmentText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: COLORS.ink2,
  },
  segmentTextActive: {
    color: COLORS.paper,
  },
  card: {
    backgroundColor: COLORS.sheet,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.line,
    padding: 18,
  },
  label: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.ink2,
    marginBottom: 6,
    marginTop: 6,
  },
  input: {
    backgroundColor: COLORS.paper,
    borderWidth: 1,
    borderColor: COLORS.lineStrong,
    borderRadius: RADIUS.md,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    color: COLORS.ink,
    marginBottom: 10,
  },
  errorBox: {
    backgroundColor: COLORS.errorSoft,
    borderRadius: RADIUS.sm,
    padding: 10,
    marginBottom: 12,
  },
  errorText: {
    color: COLORS.error,
    fontSize: 13,
    fontWeight: '600',
  },
  submitBtn: {
    backgroundColor: COLORS.accent,
    borderRadius: RADIUS.md,
    paddingVertical: 15,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 6,
  },
  submitText: {
    color: COLORS.paper,
    fontSize: 15,
    fontWeight: '800',
  },
  serverToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 20,
    paddingVertical: 8,
  },
  serverToggleText: {
    fontSize: 12,
    color: COLORS.muted,
    fontFamily: MONO_FONT,
  },
  serverBox: {
    backgroundColor: COLORS.sheet,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.line,
    padding: 14,
    marginTop: 8,
  },
});
