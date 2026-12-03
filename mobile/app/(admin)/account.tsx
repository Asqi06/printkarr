import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BellRing, ExternalLink, LogOut, ShieldCheck } from 'lucide-react-native';
import { useSession } from '../../src/api/client';
import { useFeed } from '../../src/api/FeedContext';
import { ActionChip, openDocumentUrl } from '../../src/ui/ActionPrimitives';
import { COLORS, MONO_FONT, RADIUS } from '../../src/ui/tokens';

export default function AdminAccountScreen() {
  const { session, signOut } = useSession();
  const { triggerTestAlert } = useFeed();

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={styles.body}>
        <Text style={styles.title}>Admin Desk</Text>
        <Text style={styles.subtitle}>Notifications, sound check &amp; account</Text>

        <View style={styles.card}>
          <View style={styles.row}>
            <View style={styles.iconBox}>
              <ShieldCheck size={20} color={COLORS.paper} strokeWidth={2.1} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.name}>{session?.profile?.name || 'PrintKarr Admin'}</Text>
              <Text style={styles.meta}>{session?.profile?.email || 'printkarr1357@gmail.com'}</Text>
              <Text style={styles.server}>{session?.apiBase}</Text>
            </View>
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Order Alert Ring</Text>
          <Text style={styles.sectionDesc}>
            Live polling checks for new orders every 5 seconds while open and plays a looping dual-tone chime with full-screen swipe accept.
          </Text>
          <View style={styles.btnWrap}>
            <ActionChip
              label="Test Loud Order Ring"
              variant="accent"
              icon={<BellRing size={15} color={COLORS.paper} strokeWidth={2.2} />}
              onPress={triggerTestAlert}
            />
            <ActionChip
              label="Open Web Admin"
              icon={<ExternalLink size={15} color={COLORS.ink} strokeWidth={2} />}
              onPress={() => openDocumentUrl(`${session?.apiBase || 'https://printkarr.in'}/admin`)}
            />
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Background Push (Optional Firebase)</Text>
          <Text style={styles.sectionDesc}>
            Backend FCM HTTP v1 push is already live on printkarr.in. Whenever you create a free Firebase project later, drop google-services.json into mobile/ and add FCM_SERVICE_ACCOUNT_JSON to Cloudflare Workers for locked-screen push alerts.
          </Text>
        </View>

        <ActionChip
          label="Sign Out / Switch Role"
          variant="danger"
          icon={<LogOut size={15} color={COLORS.error} strokeWidth={2.2} />}
          onPress={async () => {
            await signOut();
            router.replace('/login');
          }}
        />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.paper },
  body: { padding: 16, paddingBottom: 32, gap: 12 },
  title: { fontSize: 22, fontWeight: '800', color: COLORS.ink, letterSpacing: -0.4 },
  subtitle: { fontSize: 12.5, color: COLORS.muted, marginBottom: 4 },
  card: {
    backgroundColor: COLORS.sheet,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.line,
    padding: 16,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  iconBox: {
    width: 44,
    height: 44,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  name: { fontSize: 16, fontWeight: '800', color: COLORS.ink },
  meta: { fontSize: 13, color: COLORS.ink2, marginTop: 2 },
  server: { fontSize: 11.5, color: COLORS.muted, fontFamily: MONO_FONT, marginTop: 3 },
  sectionTitle: { fontSize: 15, fontWeight: '800', color: COLORS.ink, marginBottom: 6 },
  sectionDesc: { fontSize: 13, color: COLORS.ink2, lineHeight: 19 },
  btnWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 14 },
});
