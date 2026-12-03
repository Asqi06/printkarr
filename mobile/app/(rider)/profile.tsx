import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BellRing, Bike, LogOut } from 'lucide-react-native';
import { useSession } from '../../src/api/client';
import { useFeed } from '../../src/api/FeedContext';
import { ActionChip, MetricStrip } from '../../src/ui/ActionPrimitives';
import { COLORS, formatINR, RADIUS } from '../../src/ui/tokens';

export default function RiderProfileScreen() {
  const { session, signOut } = useSession();
  const { data, triggerTestAlert } = useFeed();

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={styles.body}>
        <Text style={styles.title}>Rider Shift</Text>
        <Text style={styles.subtitle}>Daily handover &amp; cash collection summary</Text>

        <View style={styles.card}>
          <View style={styles.row}>
            <View style={styles.iconBox}>
              <Bike size={20} color={COLORS.paper} strokeWidth={2.1} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.name}>{session?.profile?.name || 'PrintKarr Rider'}</Text>
              <Text style={styles.meta}>{session?.profile?.email || session?.profile?.phone}</Text>
            </View>
          </View>
        </View>

        <MetricStrip
          items={[
            { label: 'Delivered Today', value: String(data?.stats?.deliveredToday || 0), tone: 'mint' },
            { label: 'COD Cash in Hand', value: formatINR(data?.stats?.codCollectedToday || 0), tone: 'accent' },
          ]}
        />

        <View style={styles.actions}>
          <ActionChip
            label="Test Assignment Ring"
            variant="primary"
            icon={<BellRing size={15} color={COLORS.paper} strokeWidth={2.2} />}
            onPress={triggerTestAlert}
          />
          <ActionChip
            label="Sign Out / Switch Role"
            variant="danger"
            icon={<LogOut size={15} color={COLORS.error} strokeWidth={2.2} />}
            onPress={async () => {
              await signOut();
              router.replace('/login');
            }}
          />
        </View>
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
  actions: { gap: 10, marginTop: 6 },
});
