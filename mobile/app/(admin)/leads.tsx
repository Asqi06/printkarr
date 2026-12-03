import React, { useState } from 'react';
import { Alert, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MessageCircle, Phone, Sparkles, Store } from 'lucide-react-native';
import { useFeed } from '../../src/api/FeedContext';
import {
  ActionChip,
  EmptyBox,
  FilterBar,
  LivePulseBadge,
  openPhoneCall,
  openWhatsApp,
} from '../../src/ui/ActionPrimitives';
import { CARD_SHADOW, COLORS, MONO_FONT, RADIUS, relativeTime } from '../../src/ui/tokens';

export default function AdminLeadsAndShopsScreen() {
  const insets = useSafeAreaInsets();
  const { data, refreshing, refresh, mutate } = useFeed();
  const [tab, setTab] = useState<'leads' | 'shops'>('leads');
  const [busyId, setBusyId] = useState<string | null>(null);

  const leads = data?.leads || [];
  const shops = data?.shops || [];

  const run = async (id: string, payload: Record<string, unknown>) => {
    setBusyId(id);
    try {
      await mutate(payload);
    } catch (e: any) {
      Alert.alert('Update failed', e?.message || 'Please retry.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <View style={styles.root}>
      <View style={[styles.header, { paddingTop: Math.max(insets.top + 10, 42) }]}>
        <View style={styles.headerRow}>
          <View style={styles.headerLeft}>
            <View style={styles.headerIcon}>
              <Store size={18} color={COLORS.onPrimary} strokeWidth={2.4} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.headerTitle}>Hubs &amp; SaaS Leads</Text>
              <Text style={styles.headerSub}>15-day trials, plans &amp; demo inquiries</Text>
            </View>
          </View>
          <LivePulseBadge label={`${shops.length} Hubs`} online />
        </View>

        <FilterBar
          onDark
          active={tab}
          onChange={(k) => setTab(k as any)}
          options={[
            { key: 'leads', label: 'Shop Leads', count: leads.length },
            { key: 'shops', label: 'Live Hubs', count: shops.length },
          ]}
        />
      </View>

      <ScrollView
        contentContainerStyle={styles.body}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={COLORS.secondary} />
        }
      >
        {tab === 'leads' ? (
          leads.length === 0 ? (
            <EmptyBox
              title="No shop inquiries yet"
              subtitle="Print shop owners submitting the homepage demo popup or /for-shops form appear here instantly."
            />
          ) : (
            leads.map((lead) => (
              <View key={lead.id} style={styles.card}>
                <View style={styles.rowBetween}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.cardTitle}>{lead.shop_name}</Text>
                    <Text style={styles.cardSub}>
                      {lead.owner_name} • {lead.city} • {relativeTime(lead.created_at)}
                    </Text>
                  </View>
                  <View
                    style={[
                      styles.pill,
                      lead.status === 'new'
                        ? { backgroundColor: COLORS.warningSoft }
                        : lead.status === 'onboarded'
                          ? { backgroundColor: COLORS.successSoft }
                          : { backgroundColor: COLORS.surfaceContainer },
                    ]}
                  >
                    <Text
                      style={[
                        styles.pillText,
                        lead.status === 'new'
                          ? { color: COLORS.warningInk }
                          : lead.status === 'onboarded'
                            ? { color: COLORS.successInk }
                            : { color: COLORS.muted },
                      ]}
                    >
                      {lead.status.toUpperCase()}
                    </Text>
                  </View>
                </View>

                <View style={styles.recessed}>
                  <Text style={styles.mono}>{lead.phone}</Text>
                  {Boolean(lead.daily_volume || lead.notes) && (
                    <Text style={styles.notes}>
                      {[lead.daily_volume, lead.notes].filter(Boolean).join(' • ')}
                    </Text>
                  )}
                </View>

                <View style={styles.twoCol}>
                  <ActionChip
                    label="Call Owner"
                    variant="outline"
                    fullWidth
                    icon={<Phone size={14} color={COLORS.successInk} strokeWidth={2.2} />}
                    onPress={() => openPhoneCall(lead.phone)}
                  />
                  <ActionChip
                    label="WhatsApp"
                    variant="primary"
                    fullWidth
                    icon={<MessageCircle size={14} color={COLORS.onSecondary} strokeWidth={2.2} />}
                    onPress={() =>
                      openWhatsApp(
                        lead.phone,
                        `Namaste ${lead.owner_name} ji! PrintKarr se baat kar raha hu — aapke ${lead.shop_name} ke 15-day FREE QR Auto-Print trial setup ke liye message kiya.`
                      )
                    }
                  />
                </View>

                <View style={styles.wrapRow}>
                  {lead.status === 'new' && (
                    <ActionChip
                      label="Mark Contacted"
                      variant="outline"
                      disabled={busyId === lead.id}
                      onPress={() => run(lead.id, { action: 'update_lead', leadId: lead.id, status: 'contacted' })}
                    />
                  )}
                  {lead.status !== 'onboarded' && (
                    <ActionChip
                      label="Mark Onboarded"
                      variant="soft"
                      disabled={busyId === lead.id}
                      onPress={() => run(lead.id, { action: 'update_lead', leadId: lead.id, status: 'onboarded' })}
                    />
                  )}
                </View>
              </View>
            ))
          )
        ) : shops.length === 0 ? (
          <EmptyBox title="No hubs registered" subtitle="Onboarded print shops will appear here." />
        ) : (
          shops.map((shop) => (
            <View key={shop.id} style={styles.card}>
              <View style={styles.rowBetween}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.cardTitle}>{shop.name}</Text>
                  <Text style={styles.cardSub}>
                    /s/{shop.slug} • {shop.owner_name} • {shop.area}
                  </Text>
                </View>
                <LivePulseBadge label={shop.agentOnline ? 'PC Online' : 'Offline'} online={Boolean(shop.agentOnline)} />
              </View>

              <View style={styles.planStrip}>
                <Sparkles size={14} color={COLORS.warning} strokeWidth={2.2} />
                <Text style={styles.planText}>
                  {shop.entitlements?.planLabel || shop.plan || 'Trial'} •{' '}
                  {shop.entitlements?.isActive ? `${shop.entitlements.daysLeft} days left` : 'Expired'}
                </Text>
              </View>

              <View style={styles.wrapRow}>
                <ActionChip
                  label="Basic 30d"
                  variant="outline"
                  disabled={busyId === shop.id}
                  onPress={() => run(shop.id, { action: 'set_plan', shopId: shop.id, plan: 'basic', days: 30 })}
                />
                <ActionChip
                  label="Premium 30d"
                  variant="primary"
                  disabled={busyId === shop.id}
                  onPress={() => run(shop.id, { action: 'set_plan', shopId: shop.id, plan: 'premium', days: 30 })}
                />
                <ActionChip
                  label="Advanced 30d"
                  variant="yellow"
                  disabled={busyId === shop.id}
                  onPress={() => run(shop.id, { action: 'set_plan', shopId: shop.id, plan: 'advanced', days: 30 })}
                />
                <ActionChip
                  label="+15d Trial"
                  variant="soft"
                  disabled={busyId === shop.id}
                  onPress={() => run(shop.id, { action: 'extend_trial', shopId: shop.id, days: 15 })}
                />
              </View>
            </View>
          ))
        )}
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
    gap: 14,
  },
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 },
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
  body: { padding: 16, paddingBottom: 112 },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.outline,
    padding: 16,
    marginBottom: 12,
    gap: 12,
    ...CARD_SHADOW,
  },
  rowBetween: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 10 },
  cardTitle: { fontSize: 15.5, fontWeight: '700', color: COLORS.ink },
  cardSub: { fontSize: 12.5, color: COLORS.muted, marginTop: 2 },
  pill: { paddingHorizontal: 9, paddingVertical: 4, borderRadius: RADIUS.pill },
  pillText: { fontSize: 10.5, fontWeight: '700', letterSpacing: 0.3 },
  recessed: { backgroundColor: COLORS.surfaceLow, borderRadius: RADIUS.md, padding: 11, gap: 3 },
  mono: { fontFamily: MONO_FONT, fontSize: 13, fontWeight: '700', color: COLORS.ink },
  notes: { fontSize: 12.5, color: COLORS.muted },
  planStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.primarySoft,
    borderRadius: RADIUS.md,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  planText: { fontSize: 12.5, fontWeight: '700', color: COLORS.onPrimary },
  twoCol: { flexDirection: 'row', gap: 8 },
  wrapRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
});
