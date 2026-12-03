import React from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BellRing, LogOut } from 'lucide-react-native';
import { useSession } from '../../src/api/client';
import { useFeed } from '../../src/api/FeedContext';
import { ActionChip, ProgressBar } from '../../src/ui/ActionPrimitives';
import { CARD_SHADOW, COLORS, formatINR, MONO_FONT, RADIUS } from '../../src/ui/tokens';

export default function RiderProfileScreen() {
  const insets = useSafeAreaInsets();
  const { session, signOut } = useSession();
  const { data, refreshing, refresh, triggerTestAlert } = useFeed();

  const delivered = data?.stats?.deliveredToday || 0;
  const active = data?.stats?.activeDeliveries || 0;
  const cod = data?.stats?.codCollectedToday || 0;
  const goalTrips = 16;
  const progressPct = Math.min(100, Math.round((delivered / goalTrips) * 100));

  const initials = (session?.profile?.name || 'PK')
    .split(' ')
    .map((s) => s[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <View style={styles.root}>
      {/* Stitch Obsidian Rider Header */}
      <View style={[styles.header, { paddingTop: Math.max(insets.top + 10, 42) }]}>
        <View style={styles.headerLeft}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{initials}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <View style={styles.nameRow}>
              <Text style={styles.headerName} numberOfLines={1}>
                {session?.profile?.name || 'PrintKarr Rider'}
              </Text>
              <View style={styles.onlinePill}>
                <Text style={styles.onlineText}>Online</Text>
              </View>
            </View>
            <Text style={styles.headerSub} numberOfLines={1}>
              {session?.profile?.email || session?.profile?.phone}
            </Text>
          </View>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={styles.body}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={COLORS.secondary} />
        }
      >
        {/* Stitch Shift Earnings & Bonus Card */}
        <View style={styles.card}>
          <View style={styles.heroTop}>
            <View>
              <Text style={styles.kicker}>COD Cash Collected Today</Text>
              <Text style={styles.heroVal}>{formatINR(cod)}</Text>
            </View>
            <View style={styles.slaPill}>
              <Text style={styles.slaPillText}>10m SLA</Text>
            </View>
          </View>

          <View style={styles.cols}>
            <View style={{ flex: 1 }}>
              <Text style={styles.colLabel}>Trips</Text>
              <Text style={styles.colVal}>{delivered}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.colLabel}>Active</Text>
              <Text style={[styles.colVal, { color: COLORS.success }]}>{active}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.colLabel}>Zone</Text>
              <Text style={styles.colVal}>Vapi</Text>
            </View>
          </View>

          <View style={styles.bonusBox}>
            <View style={styles.bonusTop}>
              <Text style={styles.bonusText}>
                {Math.max(0, goalTrips - delivered)} trips left for daily milestone
              </Text>
              <Text style={styles.bonusCount}>
                {delivered}/{goalTrips}
              </Text>
            </View>
            <ProgressBar percent={progressPct} color={COLORS.primary} />
          </View>
        </View>

        <View style={styles.actions}>
          <ActionChip
            label="Test Assignment Ring"
            variant="yellow"
            icon={<BellRing size={15} color={COLORS.onPrimary} strokeWidth={2.3} />}
            onPress={triggerTestAlert}
          />
          <ActionChip
            label="Sign Out / Switch Role"
            variant="danger"
            icon={<LogOut size={15} color={COLORS.errorInk} strokeWidth={2.2} />}
            onPress={async () => {
              await signOut();
              router.replace('/login');
            }}
          />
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
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.obsidianCard,
    borderWidth: 2,
    borderColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { fontSize: 13.5, fontWeight: '800', color: COLORS.primary },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  headerName: { fontSize: 15.5, fontWeight: '700', color: COLORS.onSecondary },
  onlinePill: {
    backgroundColor: COLORS.primary,
    borderRadius: RADIUS.pill,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  onlineText: { fontSize: 10.5, fontWeight: '700', color: COLORS.onPrimary },
  headerSub: { fontSize: 12.5, color: COLORS.obsidianSub, marginTop: 2 },
  body: { padding: 16, paddingBottom: 112, gap: 16 },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.outline,
    padding: 18,
    gap: 14,
    ...CARD_SHADOW,
  },
  heroTop: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' },
  kicker: { fontSize: 12, color: COLORS.muted, fontWeight: '500' },
  heroVal: {
    fontSize: 30,
    fontWeight: '800',
    color: COLORS.ink,
    letterSpacing: -0.5,
    marginTop: 2,
    fontVariant: ['tabular-nums'],
  },
  slaPill: {
    backgroundColor: COLORS.successSoft,
    borderRadius: RADIUS.pill,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  slaPillText: { fontFamily: MONO_FONT, fontSize: 11.5, fontWeight: '700', color: COLORS.successInk },
  cols: {
    flexDirection: 'row',
    borderTopWidth: 1,
    borderTopColor: COLORS.outline,
    paddingTop: 12,
    gap: 8,
  },
  colLabel: { fontSize: 11.5, color: COLORS.muted },
  colVal: {
    fontFamily: MONO_FONT,
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.ink,
    marginTop: 2,
    fontVariant: ['tabular-nums'],
  },
  bonusBox: {
    backgroundColor: COLORS.primarySoft,
    borderRadius: RADIUS.md,
    padding: 12,
    gap: 8,
  },
  bonusTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  bonusText: { fontSize: 12.5, fontWeight: '600', color: COLORS.successInk, flex: 1 },
  bonusCount: { fontFamily: MONO_FONT, fontSize: 12, fontWeight: '700', color: COLORS.successInk },
  actions: { gap: 10 },
});
