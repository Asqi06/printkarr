import React from 'react';
import { ScrollView, Share, StyleSheet, Switch, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BellRing, ExternalLink, LogOut, QrCode, Share2 } from 'lucide-react-native';
import { useSession } from '../../src/api/client';
import { useFeed } from '../../src/api/FeedContext';
import { ActionChip, openDocumentUrl, ProgressBar } from '../../src/ui/ActionPrimitives';
import { CARD_SHADOW, COLORS, MONO_FONT, RADIUS } from '../../src/ui/tokens';

export default function ShopCounterScreen() {
  const insets = useSafeAreaInsets();
  const { session, signOut } = useSession();
  const { data, mutate, triggerTestAlert } = useFeed();

  const slug = data?.shop?.slug || session?.profile?.slug || '';
  const qrUrl = `${session?.apiBase || 'https://printkarr.in'}/s/${slug}`;
  const autoPrint = Boolean(data?.shop?.auto_print);
  const daysLeft = data?.entitlements?.daysLeft ?? 15;
  const planPct = Math.min(100, Math.round((daysLeft / (data?.entitlements?.isTrial ? 15 : 30)) * 100));

  return (
    <View style={styles.root}>
      <View style={[styles.header, { paddingTop: Math.max(insets.top + 10, 42) }]}>
        <View style={styles.headerLeft}>
          <View style={styles.headerIcon}>
            <QrCode size={18} color={COLORS.onPrimary} strokeWidth={2.3} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.headerTitle} numberOfLines={1}>
              Hub Settings &amp; QR
            </Text>
            <Text style={styles.headerSub} numberOfLines={1}>
              {data?.shop?.name || session?.profile?.name}
            </Text>
          </View>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.body}>
        <View style={styles.card}>
          <Text style={styles.cardKicker}>Customer Counter QR Link</Text>
          <View style={styles.urlBox}>
            <Text style={styles.urlText} numberOfLines={1}>
              {qrUrl}
            </Text>
          </View>
          <View style={styles.twoCol}>
            <ActionChip
              label="Share QR Link"
              variant="primary"
              fullWidth
              icon={<Share2 size={14} color={COLORS.onSecondary} strokeWidth={2.2} />}
              onPress={() =>
                Share.share({
                  message: `Scan or open this link to send prints directly to ${data?.shop?.name || 'our shop'} (no WhatsApp needed): ${qrUrl}`,
                }).catch(() => {})
              }
            />
            <ActionChip
              label="Open Page"
              variant="outline"
              fullWidth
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
              trackColor={{ false: COLORS.outlineStrong, true: COLORS.secondary }}
              thumbColor={COLORS.surface}
              onValueChange={(next) => mutate({ action: 'toggle_auto_print', auto_print: next })}
            />
          </View>
        </View>

        <View style={styles.card}>
          <View style={styles.rowBetween}>
            <View>
              <Text style={styles.cardKicker}>Subscription</Text>
              <Text style={styles.cardTitle}>
                {data?.entitlements?.planLabel || '15-Day Free Trial'}
              </Text>
            </View>
            <Text style={styles.daysBadge}>
              {data?.entitlements?.isActive ? `${daysLeft}d left` : 'Expired'}
            </Text>
          </View>
          <ProgressBar percent={planPct} color={daysLeft <= 3 ? COLORS.warning : COLORS.primary} />
          <View style={styles.twoCol}>
            <ActionChip
              label="Test Order Ring"
              variant="yellow"
              fullWidth
              icon={<BellRing size={14} color={COLORS.onPrimary} strokeWidth={2.3} />}
              onPress={triggerTestAlert}
            />
            <ActionChip
              label="Manage Plan"
              variant="outline"
              fullWidth
              icon={<ExternalLink size={14} color={COLORS.ink} strokeWidth={2} />}
              onPress={() => openDocumentUrl(`${session?.apiBase || 'https://printkarr.in'}/partner`)}
            />
          </View>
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
    gap: 12,
    ...CARD_SHADOW,
  },
  cardKicker: { fontSize: 11.5, fontWeight: '600', color: COLORS.muted },
  urlBox: {
    backgroundColor: COLORS.surfaceLow,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.outline,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  urlText: { fontFamily: MONO_FONT, fontSize: 12.5, color: COLORS.ink },
  cardTitle: { fontSize: 16, fontWeight: '700', color: COLORS.ink },
  cardDesc: { fontSize: 13, color: COLORS.muted, lineHeight: 18, marginTop: 3 },
  switchRow: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  daysBadge: {
    fontFamily: MONO_FONT,
    fontSize: 12.5,
    fontWeight: '700',
    color: COLORS.successInk,
  },
  twoCol: { flexDirection: 'row', gap: 8 },
});
