import React, { useState } from 'react';
import { Alert, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MessageCircle, Phone, Printer, Sparkles } from 'lucide-react-native';
import { useFeed } from '../../src/api/FeedContext';
import {
  ActionChip,
  EmptyBox,
  FilterBar,
  openPhoneCall,
  openWhatsApp,
} from '../../src/ui/ActionPrimitives';
import { COLORS, MONO_FONT, RADIUS, relativeTime } from '../../src/ui/tokens';

export default function AdminLeadsAndShopsScreen() {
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
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.body}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={COLORS.ink} />}
      >
        <Text style={styles.title}>Shops &amp; SaaS Leads</Text>
        <Text style={styles.subtitle}>Call new shop inquiries &amp; manage 15-day trials and plans</Text>

        <FilterBar
          active={tab}
          onChange={(k) => setTab(k as any)}
          options={[
            { key: 'leads', label: 'Shop Leads', count: leads.length },
            { key: 'shops', label: 'Live Shops', count: shops.length },
          ]}
        />

        {tab === 'leads' ? (
          leads.length === 0 ? (
            <EmptyBox
              title="No shop inquiries yet"
              subtitle="When print shop owners submit the homepage demo popup or /for-shops form, they appear here instantly."
            />
          ) : (
            leads.map((lead) => (
              <View key={lead.id} style={styles.card}>
                <View style={styles.rowBetween}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.cardTitle}>{lead.shop_name}</Text>
                    <Text style={styles.cardSub}>
                      {lead.owner_name} · {lead.city} · {relativeTime(lead.created_at)}
                    </Text>
                  </View>
                  <View
                    style={[
                      styles.badge,
                      lead.status === 'new'
                        ? { backgroundColor: COLORS.accentSoft }
                        : lead.status === 'onboarded'
                          ? { backgroundColor: COLORS.mint }
                          : { backgroundColor: COLORS.tray },
                    ]}
                  >
                    <Text
                      style={[
                        styles.badgeText,
                        lead.status === 'new'
                          ? { color: COLORS.accent }
                          : lead.status === 'onboarded'
                            ? { color: COLORS.mintInk }
                            : { color: COLORS.ink2 },
                      ]}
                    >
                      {lead.status.toUpperCase()}
                    </Text>
                  </View>
                </View>

                <Text style={styles.mono}>{lead.phone}</Text>
                {Boolean(lead.daily_volume || lead.notes) && (
                  <Text style={styles.notes}>
                    {[lead.daily_volume, lead.notes].filter(Boolean).join(' · ')}
                  </Text>
                )}

                <View style={styles.actions}>
                  <ActionChip
                    label="Call"
                    variant="primary"
                    icon={<Phone size={14} color={COLORS.paper} strokeWidth={2.1} />}
                    onPress={() => openPhoneCall(lead.phone)}
                  />
                  <ActionChip
                    label="WhatsApp"
                    variant="mint"
                    icon={<MessageCircle size={14} color={COLORS.mintInk} strokeWidth={2.1} />}
                    onPress={() =>
                      openWhatsApp(
                        lead.phone,
                        `Namaste ${lead.owner_name} ji! PrintKarr se baat kar raha hu — aapke ${lead.shop_name} ke 15-day FREE QR Auto-Print trial setup ke liye call/message kiya.`
                      )
                    }
                  />
                  {lead.status === 'new' && (
                    <ActionChip
                      label="Mark Contacted"
                      disabled={busyId === lead.id}
                      onPress={() => run(lead.id, { action: 'update_lead', leadId: lead.id, status: 'contacted' })}
                    />
                  )}
                  {lead.status !== 'onboarded' && (
                    <ActionChip
                      label="Onboarded"
                      disabled={busyId === lead.id}
                      onPress={() => run(lead.id, { action: 'update_lead', leadId: lead.id, status: 'onboarded' })}
                    />
                  )}
                </View>
              </View>
            ))
          )
        ) : shops.length === 0 ? (
          <EmptyBox title="No shops registered" subtitle="Onboarded print shops will appear here." />
        ) : (
          shops.map((shop) => (
            <View key={shop.id} style={styles.card}>
              <View style={styles.rowBetween}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.cardTitle}>{shop.name}</Text>
                  <Text style={styles.cardSub}>
                    /s/{shop.slug} · {shop.owner_name} · {shop.area}
                  </Text>
                </View>
                <View
                  style={[
                    styles.badge,
                    shop.agentOnline ? { backgroundColor: COLORS.mint } : { backgroundColor: COLORS.tray },
                  ]}
                >
                  <Printer
                    size={11}
                    color={shop.agentOnline ? COLORS.mintInk : COLORS.muted}
                    strokeWidth={2.2}
                  />
                  <Text
                    style={[
                      styles.badgeText,
                      { color: shop.agentOnline ? COLORS.mintInk : COLORS.muted },
                    ]}
                  >
                    {shop.agentOnline ? 'PC ONLINE' : 'OFFLINE'}
                  </Text>
                </View>
              </View>

              <View style={styles.planLine}>
                <Sparkles size={13} color={COLORS.accent} strokeWidth={2} />
                <Text style={styles.planText}>
                  {shop.entitlements?.planLabel || shop.plan || 'Trial'} ·{' '}
                  {shop.entitlements?.isActive
                    ? `${shop.entitlements.daysLeft}d left`
                    : 'Expired'}
                </Text>
              </View>

              <View style={styles.actions}>
                <ActionChip
                  label="Basic 30d"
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
                  variant="accent"
                  disabled={busyId === shop.id}
                  onPress={() => run(shop.id, { action: 'set_plan', shopId: shop.id, plan: 'advanced', days: 30 })}
                />
                <ActionChip
                  label="+15d Trial"
                  disabled={busyId === shop.id}
                  onPress={() => run(shop.id, { action: 'extend_trial', shopId: shop.id, days: 15 })}
                />
              </View>
            </View>
          ))
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.paper },
  body: { padding: 16, paddingBottom: 32 },
  title: { fontSize: 22, fontWeight: '800', color: COLORS.ink, letterSpacing: -0.4 },
  subtitle: { fontSize: 12.5, color: COLORS.muted, marginTop: 2, marginBottom: 14 },
  card: {
    backgroundColor: COLORS.sheet,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.line,
    padding: 14,
    marginBottom: 12,
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 10,
  },
  cardTitle: { fontSize: 15.5, fontWeight: '800', color: COLORS.ink },
  cardSub: { fontSize: 12.5, color: COLORS.muted, marginTop: 2 },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: RADIUS.pill,
  },
  badgeText: { fontSize: 10, fontWeight: '800', letterSpacing: 0.4 },
  mono: { fontFamily: MONO_FONT, fontSize: 13, color: COLORS.ink2, marginTop: 8 },
  notes: { fontSize: 12.5, color: COLORS.ink2, marginTop: 4 },
  planLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 10,
    backgroundColor: COLORS.paper,
    borderRadius: RADIUS.sm,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  planText: { fontSize: 12.5, fontWeight: '700', color: COLORS.ink },
  actions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
    marginTop: 12,
  },
});
