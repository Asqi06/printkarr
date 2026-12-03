import React, { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Search, ShoppingBag } from 'lucide-react-native';
import { useCustomer } from '../../src/api/customer';
import { CategoryArtwork } from '../../src/ui/CategoryArt';
import { PressableScale } from '../../src/ui/PressableScale';
import { CARD_SHADOW, COLORS, FLOAT_SHADOW, formatINR, MONO_FONT, RADIUS } from '../../src/ui/tokens';

export default function CustomerHomeScreen() {
  const insets = useSafeAreaInsets();
  const { profile, localities, orders, draft, applyPreset } = useCustomer();
  const [search, setSearch] = useState('');

  const currentLoc = localities.find((l) => l.id === profile.locality) || localities[0];
  const activeOrder = orders.find(
    (o) => !['DELIVERED', 'CANCELLED', 'REFUNDED', 'PAYMENT_FAILED'].includes(o.status)
  );

  const initials = (profile.name || 'PK')
    .split(' ')
    .map((s) => s[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const categories = useMemo(
    () =>
      [
        {
          id: 'documents',
          title: 'Documents',
          price: 'From ₹1.50/pg',
          kind: 'documents' as const,
          preset: { mode: 'document' as const, printType: 'bw' as const },
          tags: 'documents a4 notes pdf bw print',
        },
        {
          id: 'passport',
          title: 'Passport Photos',
          price: '4–20x • Glossy',
          kind: 'passport' as const,
          preset: { mode: 'passport' as const, printType: 'color' as const, passportCount: 8 },
          tags: 'passport photo prints visa glossy',
        },
        {
          id: 'mixed',
          title: 'Color + B&W Split',
          price: 'Auto PDF Split',
          kind: 'mixed' as const,
          preset: { mode: 'document' as const, printType: 'mixed' as const },
          tags: 'color mixed split pages project',
        },
        {
          id: 'id_card',
          title: 'ID Card Print',
          price: 'Front + Back',
          kind: 'id_card' as const,
          preset: { mode: 'id_card' as const, printType: 'color' as const },
          tags: 'id card aadhaar pan license',
        },
      ].filter((c) => !search.trim() || c.tags.includes(search.trim().toLowerCase()) || c.title.toLowerCase().includes(search.trim().toLowerCase())),
    [search]
  );

  const packs = [
    {
      id: 'project',
      title: 'Project & Spiral Pack',
      badge: 'Popular',
      desc: '100 GSM Pro + Spiral Binding',
      price: 'From ₹30 bind',
      onAdd: () => {
        applyPreset({ mode: 'document', printType: 'bw', paperGsm: '100gsm', binding: 'spiral' });
        router.push('/(tabs)/print');
      },
    },
    {
      id: 'visa',
      title: 'Visa & Passport Kit',
      desc: '8 Cut-Ready Glossy Photos + 100 GSM',
      price: 'Instant Sheet',
      onAdd: () => {
        applyPreset({ mode: 'passport', printType: 'color', paperGsm: '100gsm', passportCount: 8 });
        router.push('/(tabs)/print');
      },
    },
    {
      id: 'idpack',
      title: 'ID Front + Back Sheet',
      desc: 'Auto-aligned Aadhaar / PAN on 100 GSM',
      price: '1-Page A4',
      onAdd: () => {
        applyPreset({ mode: 'id_card', printType: 'color', paperGsm: '100gsm' });
        router.push('/(tabs)/print');
      },
    },
  ];

  const draftEst = draft ? Math.max(10, draft.pages * 3) : 0;
  const threshold = 149;
  const pct = Math.min(100, Math.round(((draft ? draftEst : 0) / threshold) * 100));

  return (
    <View style={styles.root}>
      <StatusBar style="dark" />
      <ScrollView
        contentContainerStyle={[
          styles.scroll,
          { paddingBottom: draft || activeOrder ? 102 : 30 },
        ]}
        bounces={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* Stitch Blinkit Yellow 10-Min Header */}
        <View style={[styles.hero, { paddingTop: Math.max(insets.top + 10, 42) }]}>
          <View style={styles.heroRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.kicker}>PRINTKARR IN</Text>
              <View style={styles.etaRow}>
                <Text style={styles.eta}>10 minutes</Text>
                <View style={styles.livePill}>
                  <Text style={styles.livePillText}>Live</Text>
                </View>
              </View>
              <Text style={styles.locLine} numberOfLines={1}>
                Home • {currentLoc?.name?.split('/')[0]?.trim() || 'Chala, Vapi'}
              </Text>
            </View>

            <PressableScale
              style={styles.avatarBtn}
              onPress={() => router.push('/(tabs)/account')}
              accessibilityLabel="Account profile"
            >
              <Text style={styles.avatarText}>{initials}</Text>
            </PressableScale>
          </View>

          {/* Stitch Crisp White Search + Inline Green Upload Bar */}
          <View style={styles.searchBar}>
            <Search size={18} color={COLORS.muted} strokeWidth={2.2} />
            <TextInput
              value={search}
              onChangeText={setSearch}
              placeholder="Search A4 prints, spiral bind, photos..."
              placeholderTextColor={COLORS.muted}
              style={styles.searchInput}
            />
            <PressableScale
              style={styles.uploadBtn}
              onPress={() => {
                applyPreset({ mode: 'document' });
                router.push('/(tabs)/print');
              }}
            >
              <Text style={styles.uploadBtnText}>Upload</Text>
            </PressableScale>
          </View>
        </View>

        <View style={styles.main}>
          {/* Stitch Bulk Saver / Free Pickup Progress Card */}
          <View style={styles.thresholdCard}>
            <View style={styles.rowBetween}>
              <Text style={styles.thresholdMsg} numberOfLines={1}>
                {draft
                  ? draftEst >= threshold
                    ? 'Bulk discount + Free Chala pickup unlocked!'
                    : `Upload or add ₹${threshold - draftEst} for bulk savings`
                  : '50+ pages unlock ₹2.50/pg bulk rate • Free Chala Pickup'}
              </Text>
              <Text style={styles.thresholdVal}>
                {draft ? `${formatINR(draftEst)} / ₹149` : 'From ₹1.50'}
              </Text>
            </View>
            <View style={styles.barTrack}>
              <View style={[styles.barFill, { width: `${draft ? Math.max(18, pct) : 45}%` }]} />
            </View>
          </View>

          {/* Stitch Print by Category 2x2 Grid */}
          <View style={styles.section}>
            <View style={styles.rowBetween}>
              <Text style={styles.sectionTitle}>Print by category</Text>
              <Text style={styles.expressTag}>10-min express</Text>
            </View>

            <View style={styles.grid}>
              {categories.map((cat) => (
                <PressableScale
                  key={cat.id}
                  style={styles.catCard}
                  onPress={() => {
                    applyPreset(cat.preset);
                    router.push('/(tabs)/print');
                  }}
                >
                  <CategoryArtwork kind={cat.kind} />
                  <View style={styles.catBody}>
                    <Text style={styles.catTitle} numberOfLines={1}>
                      {cat.title}
                    </Text>
                    <Text style={styles.catPrice}>{cat.price}</Text>
                  </View>
                </PressableScale>
              ))}
            </View>
          </View>

          {/* Stitch Bestselling Print Packs (AOV Maximizer) */}
          <View style={styles.section}>
            <View style={styles.rowBetween}>
              <Text style={styles.sectionTitle}>Bestselling print packs</Text>
              <Text style={styles.freeTag}>Zero retention</Text>
            </View>

            <View style={{ gap: 10 }}>
              {packs.map((pack) => (
                <View key={pack.id} style={styles.packCard}>
                  <View style={{ flex: 1, gap: 3 }}>
                    <View style={styles.packTitleRow}>
                      <Text style={styles.packTitle} numberOfLines={1}>
                        {pack.title}
                      </Text>
                      {pack.badge && (
                        <View style={styles.popPill}>
                          <Text style={styles.popText}>{pack.badge}</Text>
                        </View>
                      )}
                    </View>
                    <Text style={styles.packDesc}>{pack.desc}</Text>
                    <Text style={styles.packPrice}>{pack.price}</Text>
                  </View>

                  <PressableScale style={styles.addBtn} onPress={pack.onAdd}>
                    <Text style={styles.addBtnText}>ADD</Text>
                  </PressableScale>
                </View>
              ))}
            </View>
          </View>
        </View>
      </ScrollView>

      {/* Stitch Floating Blinkit Green Mini-Cart / Live Order Bar */}
      {(draft || activeOrder) && (
        <View style={styles.miniCartWrap} pointerEvents="box-none">
          <PressableScale
            style={styles.miniCart}
            onPress={() => router.push(draft ? '/(tabs)/print' : '/(tabs)/track')}
          >
            <View style={styles.miniCartLeft}>
              <ShoppingBag size={19} color={COLORS.onSecondary} strokeWidth={2.2} />
              <View style={{ flex: 1 }}>
                <Text style={styles.miniTitle} numberOfLines={1}>
                  {draft
                    ? `${draft.pages} pp PDF • ${formatINR(draftEst)}`
                    : `Order #${activeOrder!.id} • ${activeOrder!.status.replace(/_/g, ' ')}`}
                </Text>
                <Text style={styles.miniSub} numberOfLines={1}>
                  {draft
                    ? draft.document
                    : `${activeOrder!.document} (${formatINR(activeOrder!.total)})`}
                </Text>
              </View>
            </View>
            <Text style={styles.miniCta}>{draft ? 'View Cart →' : 'Track →'}</Text>
          </PressableScale>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.canvas },
  scroll: { flexGrow: 1 },
  hero: {
    backgroundColor: COLORS.primary,
    borderBottomLeftRadius: RADIUS.xl,
    borderBottomRightRadius: RADIUS.xl,
    paddingHorizontal: 16,
    paddingBottom: 18,
    gap: 14,
  },
  heroRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  kicker: { fontSize: 11.5, fontWeight: '700', letterSpacing: 0.7, color: COLORS.onPrimary },
  etaRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  eta: {
    fontSize: 28,
    fontWeight: '800',
    color: COLORS.onPrimary,
    letterSpacing: -0.5,
    lineHeight: 33,
  },
  livePill: {
    backgroundColor: COLORS.secondary,
    borderRadius: RADIUS.pill,
    paddingHorizontal: 9,
    paddingVertical: 3,
  },
  livePillText: { color: COLORS.onSecondary, fontSize: 11.5, fontWeight: '700' },
  locLine: { fontSize: 13, color: '#3B3418', marginTop: 2 },
  avatarBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: COLORS.obsidian,
    borderWidth: 2,
    borderColor: COLORS.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { fontSize: 13.5, fontWeight: '800', color: COLORS.primary },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.outline,
    paddingLeft: 12,
    paddingRight: 6,
    paddingVertical: 6,
    ...CARD_SHADOW,
  },
  searchInput: { flex: 1, fontSize: 13.5, color: COLORS.ink, paddingVertical: 6 },
  uploadBtn: {
    backgroundColor: COLORS.secondary,
    borderRadius: RADIUS.sm,
    paddingHorizontal: 13,
    paddingVertical: 8,
  },
  uploadBtnText: { color: COLORS.onSecondary, fontSize: 12.5, fontWeight: '700' },
  main: { padding: 16, gap: 22 },
  thresholdCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.outline,
    padding: 13,
    gap: 8,
    ...CARD_SHADOW,
  },
  rowBetween: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: 8 },
  thresholdMsg: { flex: 1, fontSize: 12.5, fontWeight: '600', color: COLORS.ink },
  thresholdVal: {
    fontFamily: MONO_FONT,
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.success,
    fontVariant: ['tabular-nums'],
  },
  barTrack: {
    height: 7,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.surfaceLow,
    overflow: 'hidden',
  },
  barFill: { height: '100%', borderRadius: RADIUS.pill, backgroundColor: COLORS.secondary },
  section: { gap: 12 },
  sectionTitle: { fontSize: 17, fontWeight: '700', color: COLORS.ink, letterSpacing: -0.1 },
  expressTag: { fontSize: 12, fontWeight: '700', color: COLORS.success },
  freeTag: { fontSize: 12, fontWeight: '700', color: COLORS.successInk },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  catCard: {
    width: '48.1%',
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.outline,
    overflow: 'hidden',
    ...CARD_SHADOW,
  },
  catBody: { padding: 12, gap: 3 },
  catTitle: { fontSize: 14.5, fontWeight: '700', color: COLORS.ink },
  catPrice: {
    fontFamily: MONO_FONT,
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.muted,
    fontVariant: ['tabular-nums'],
  },
  packCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.outline,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    ...CARD_SHADOW,
  },
  packTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  packTitle: { fontSize: 15, fontWeight: '700', color: COLORS.ink, flexShrink: 1 },
  popPill: {
    backgroundColor: COLORS.primarySoft,
    borderRadius: RADIUS.pill,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  popText: { fontSize: 11, fontWeight: '700', color: COLORS.onPrimary },
  packDesc: { fontSize: 12.5, color: COLORS.muted },
  packPrice: {
    fontFamily: MONO_FONT,
    fontSize: 12.5,
    fontWeight: '700',
    color: COLORS.ink,
    marginTop: 2,
  },
  addBtn: {
    borderWidth: 1,
    borderColor: COLORS.secondary,
    backgroundColor: COLORS.secondarySoft,
    borderRadius: RADIUS.md,
    paddingHorizontal: 16,
    paddingVertical: 10,
    minHeight: 40,
    justifyContent: 'center',
  },
  addBtnText: { fontSize: 12.5, fontWeight: '800', color: COLORS.successInk },
  miniCartWrap: {
    position: 'absolute',
    left: 16,
    right: 16,
    bottom: 12,
  },
  miniCart: {
    backgroundColor: COLORS.secondary,
    borderRadius: RADIUS.md,
    paddingHorizontal: 15,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    ...FLOAT_SHADOW,
  },
  miniCartLeft: { flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 },
  miniTitle: { fontSize: 13, fontWeight: '700', color: COLORS.onSecondary },
  miniSub: { fontSize: 11.5, color: '#D6F2DB', marginTop: 1 },
  miniCta: { fontSize: 13.5, fontWeight: '700', color: COLORS.onSecondary },
});
