import React from 'react';
import { ScrollView, Share, StyleSheet, Switch, Text, View } from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BellRing, ExternalLink, LogOut, Share2 } from 'lucide-react-native';
import { useSession } from '../../src/api/client';
import { useFeed } from '../../src/api/FeedContext';
import { ActionChip, openDocumentUrl } from '../../src/ui/ActionPrimitives';
import { COLORS, MONO_FONT, RADIUS } from '../../src/ui/tokens';

export default function ShopCounterScreen() {
  const { session, signOut } = useSession();
  const { data, mutate, triggerTestAlert } = useFeed();

  const slug = data?.shop?.slug || session?.profile?.slug || '';
  const qrUrl = `${session?.apiBase || 'https://printkarr.in'}/s/${slug}`;
  const autoPrint = Boolean(data?.shop?.auto_print);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={styles.body}>
        <Text style={styles.title}>Counter &amp; QR</Text>
        <Text style={styles.subtitle}>Share counter QR, toggle auto-print &amp; check subscription</Text>

        <View style={styles.card}>
          <Text style={styles.cardLabel}>Customer QR Link</Text>
          <Text style={styles.urlText}>{qrUrl}</Text>
          <View style={styles.row}>
            <ActionChip
              label="Share Link"
              variant="primary"
              icon={<Share2 size={14} color={COLORS.paper} strokeWidth={2.2} />}
              onPress={() =>
                Share.share({
                  message: `Scan or open this link to send prints directly to ${data?.shop?.name || 'our shop'} (no WhatsApp needed): ${qrUrl}`,
                }).catch(() => {})
              }
            />
            <ActionChip
              label="Open QR Page"
              icon={<ExternalLink size={14} color={COLORS.ink} strokeWidth={2} />}
              onPress={() => openDocumentUrl(qrUrl)}
            />
          </View>
        </View>

        <View style={styles.card}>
          <View style={styles.switchRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.cardTitle}>Auto-Print Incoming Jobs</Text>
              <Text style={styles.cardDesc}>
                Automatically queue orders to your Windows Print Agent without tapping Print each time.
              </Text>
            </View>
            <Switch
              value={autoPrint}
              trackColor={{ false: COLORS.lineStrong, true: COLORS.mintInk }}
              thumbColor={COLORS.sheet}
              onValueChange={(next) => mutate({ action: 'toggle_auto_print', auto_print: next })}
            />
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardLabel}>Plan Status</Text>
          <Text style={styles.cardTitle}>
            {data?.entitlements?.planLabel || '15-Day Free Trial'}
          </Text>
          <Text style={styles.cardDesc}>
            {data?.entitlements?.isActive
              ? `${data.entitlements.daysLeft} days remaining on active plan.`
              : 'Trial ended — renew from Partner Web Dashboard to resume counter orders.'}
          </Text>
          <View style={[styles.row, { marginTop: 12 }]}>
            <ActionChip
              label="Test Order Ring"
              variant="accent"
              icon={<BellRing size={14} color={COLORS.paper} strokeWidth={2.2} />}
              onPress={triggerTestAlert}
            />
            <ActionChip
              label="Manage Plan"
              icon={<ExternalLink size={14} color={COLORS.ink} strokeWidth={2} />}
              onPress={() => openDocumentUrl(`${session?.apiBase || 'https://printkarr.in'}/partner`)}
            />
          </View>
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
  cardLabel: { fontSize: 11.5, fontWeight: '700', color: COLORS.muted, textTransform: 'uppercase', letterSpacing: 0.6 },
  urlText: { fontFamily: MONO_FONT, fontSize: 13.5, color: COLORS.ink, marginVertical: 8 },
  cardTitle: { fontSize: 16, fontWeight: '800', color: COLORS.ink, marginTop: 2 },
  cardDesc: { fontSize: 13, color: COLORS.ink2, lineHeight: 18, marginTop: 4 },
  switchRow: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 6 },
});
