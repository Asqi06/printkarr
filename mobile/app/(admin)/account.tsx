import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BellRing, ExternalLink, LogOut, Settings2, ShieldCheck } from 'lucide-react-native';
import { useSession } from '../../src/api/client';
import { useFeed } from '../../src/api/FeedContext';
import { ActionChip, openDocumentUrl } from '../../src/ui/ActionPrimitives';
import { CARD_SHADOW, COLORS, MONO_FONT, RADIUS } from '../../src/ui/tokens';

export default function AdminAccountScreen() {
  const insets = useSafeAreaInsets();
  const { session, signOut } = useSession();
  const { triggerTestAlert } = useFeed();

  return (
    <View style={styles.root}>
      <View style={[styles.header, { paddingTop: Math.max(insets.top + 10, 42) }]}>
        <View style={styles.headerLeft}>
          <View style={styles.headerIcon}>
            <Settings2 size={18} color={COLORS.onPrimary} strokeWidth={2.4} />
          </View>
          <View>
            <Text style={styles.headerTitle}>Ops Console</Text>
            <Text style={styles.headerSub}>Alerts, diagnostics &amp; workspace role</Text>
          </View>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.body}>
        <View style={styles.card}>
          <View style={styles.row}>
            <View style={styles.avatar}>
              <ShieldCheck size={20} color={COLORS.onPrimary} strokeWidth={2.3} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.name}>{session?.profile?.name || 'PrintKarr Admin'}</Text>
              <Text style={styles.meta}>{session?.profile?.email || 'printkarr1357@gmail.com'}</Text>
              <Text style={styles.server}>{session?.apiBase}</Text>
            </View>
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>10-Min SLA Alert Ring</Text>
          <Text style={styles.sectionDesc}>
            Live polling syncs every 5 seconds and fires a full-screen dual-tone alert overlay with swipe-to-accept on every new website or partner print order.
          </Text>
          <View style={styles.twoCol}>
            <ActionChip
              label="Test Order Ring"
              variant="yellow"
              fullWidth
              icon={<BellRing size={15} color={COLORS.onPrimary} strokeWidth={2.3} />}
              onPress={triggerTestAlert}
            />
            <ActionChip
              label="Web Admin"
              variant="outline"
              fullWidth
              icon={<ExternalLink size={15} color={COLORS.ink} strokeWidth={2} />}
              onPress={() => openDocumentUrl(`${session?.apiBase || 'https://printkarr.in'}/admin`)}
            />
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Background Push (Firebase Ready)</Text>
          <Text style={styles.sectionDesc}>
            FCM HTTP v1 push is live on printkarr.in. Whenever you create a free Firebase Spark project, drop google-services.json into mobile/ and set FCM_SERVICE_ACCOUNT_JSON on Cloudflare Workers for locked-screen wake alerts.
          </Text>
        </View>

        <ActionChip
          label="Sign Out / Switch Role"
          variant="danger"
          icon={<LogOut size={15} color={COLORS.errorInk} strokeWidth={2.2} />}
          onPress={async () => {
            await signOut();
            router.replace('/login');
          }}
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
  },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 10 },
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
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  name: { fontSize: 16, fontWeight: '700', color: COLORS.ink },
  meta: { fontSize: 13, color: COLORS.muted, marginTop: 1 },
  server: { fontFamily: MONO_FONT, fontSize: 11.5, color: COLORS.muted, marginTop: 3 },
  sectionTitle: { fontSize: 15.5, fontWeight: '700', color: COLORS.ink },
  sectionDesc: { fontSize: 13, color: COLORS.muted, lineHeight: 19 },
  twoCol: { flexDirection: 'row', gap: 8, marginTop: 4 },
});
