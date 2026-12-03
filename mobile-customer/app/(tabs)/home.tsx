import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  ArrowRight,
  ChevronRight,
  CreditCard,
  FileText,
  Layers,
  MapPin,
  Printer,
  ShieldCheck,
  UploadCloud,
  UserSquare2,
} from 'lucide-react-native';
import { useCustomer } from '../../src/api/customer';
import { PressableScale } from '../../src/ui/PressableScale';
import { CARD_SHADOW, COLORS, formatINR, MONO_FONT, RADIUS } from '../../src/ui/tokens';

export default function CustomerHomeScreen() {
  const insets = useSafeAreaInsets();
  const { profile, localities, orders, setSelectedModeIntent } = useCustomer();

  const currentLoc = localities.find((l) => l.id === profile.locality) || localities[0];
  const activeOrder = orders.find(
    (o) => !['DELIVERED', 'CANCELLED', 'REFUNDED', 'PAYMENT_FAILED'].includes(o.status)
  );

  const openPrint = (intent: 'document' | 'id_card' | 'passport' | 'mixed') => {
    setSelectedModeIntent(intent);
    router.push('/(tabs)/print');
  };

  return (
    <View style={styles.root}>
      <StatusBar style="dark" />
      <ScrollView contentContainerStyle={styles.scroll} bounces={false}>
        {/* Blinkit Yellow Hyperlocal Delivery Hero */}
        <View style={[styles.hero, { paddingTop: Math.max(insets.top + 12, 44) }]}>
          <View style={styles.heroTop}>
            <View>
              <Text style={styles.kicker}>PRINTKARR IN</Text>
              <Text style={styles.eta}>15 minutes</Text>
            </View>
            <View style={styles.brandMark}>
              <Printer size={19} color={COLORS.primary} strokeWidth={2.3} />
            </View>
          </View>

          <PressableScale
            style={styles.locPill}
            onPress={() => router.push('/(tabs)/account')}
          >
            <MapPin size={14} color={COLORS.onPrimary} strokeWidth={2.3} />
            <Text style={styles.locText} numberOfLines={1}>
              {currentLoc?.name || 'Chala, Vapi'}
            </Text>
            <ChevronRight size={15} color={COLORS.onPrimary} strokeWidth={2.3} />
          </PressableScale>

          {/* Primary Instant Upload CTA Card inside Hero */}
          <PressableScale style={styles.uploadHeroCard} onPress={() => openPrint('document')}>
            <View style={styles.uploadIconBox}>
              <UploadCloud size={22} color={COLORS.onSecondary} strokeWidth={2.3} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.uploadTitle}>Upload PDF or Photo</Text>
              <Text style={styles.uploadSub}>
                B&amp;W from ₹1.50/p • Mixed Color+B&amp;W split • Doorstep delivery
              </Text>
            </View>
            <View style={styles.goCircle}>
              <ArrowRight size={16} color={COLORS.onSecondary} strokeWidth={2.4} />
            </View>
          </PressableScale>
        </View>

        <View style={styles.main}>
          {/* Live Active Order Banner (if any) */}
          {activeOrder && (
            <PressableScale
              style={styles.liveCard}
              onPress={() => router.push('/(tabs)/track')}
            >
              <View style={styles.liveDot} />
              <View style={{ flex: 1 }}>
                <Text style={styles.liveTitle} numberOfLines={1}>
                  Order #{activeOrder.id} • {activeOrder.status.replace(/_/g, ' ')}
                </Text>
                <Text style={styles.liveSub} numberOfLines={1}>
                  {activeOrder.document} ({formatINR(activeOrder.total)})
                </Text>
              </View>
              <Text style={styles.trackLink}>Track</Text>
            </PressableScale>
          )}

          {/* 2x2 Quick Print Services Grid */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>What would you like to print?</Text>
            <View style={styles.grid}>
              <PressableScale style={styles.catCard} onPress={() => openPrint('document')}>
                <View style={[styles.catIcon, { backgroundColor: COLORS.secondarySoft }]}>
                  <FileText size={20} color={COLORS.successInk} strokeWidth={2.2} />
                </View>
                <Text style={styles.catTitle}>Documents &amp; Notes</Text>
                <Text style={styles.catSub}>PDF, assignments &amp; spiral binding</Text>
                <Text style={styles.catRate}>From ₹1.50 / page</Text>
              </PressableScale>

              <PressableScale style={styles.catCard} onPress={() => openPrint('mixed')}>
                <View style={[styles.catIcon, { backgroundColor: COLORS.primarySoft }]}>
                  <Layers size={20} color={COLORS.warningInk} strokeWidth={2.2} />
                </View>
                <Text style={styles.catTitle}>Color + B&amp;W Split</Text>
                <Text style={styles.catSub}>Pick exact color pages &amp; save 60%</Text>
                <Text style={styles.catRate}>Auto PDF split</Text>
              </PressableScale>

              <PressableScale style={styles.catCard} onPress={() => openPrint('passport')}>
                <View style={[styles.catIcon, { backgroundColor: COLORS.surfaceContainer }]}>
                  <UserSquare2 size={20} color={COLORS.ink} strokeWidth={2.2} />
                </View>
                <Text style={styles.catTitle}>Passport Photos</Text>
                <Text style={styles.catSub}>4 to 20 cut-ready photos on 1 sheet</Text>
                <Text style={styles.catRate}>Glossy &amp; instant</Text>
              </PressableScale>

              <PressableScale style={styles.catCard} onPress={() => openPrint('id_card')}>
                <View style={[styles.catIcon, { backgroundColor: COLORS.secondarySoft }]}>
                  <CreditCard size={20} color={COLORS.successInk} strokeWidth={2.2} />
                </View>
                <Text style={styles.catTitle}>ID Card Front+Back</Text>
                <Text style={styles.catSub}>Aadhaar, PAN, License on 1 A4 sheet</Text>
                <Text style={styles.catRate}>Auto-aligned</Text>
              </PressableScale>
            </View>
          </View>

          {/* Transparent Bulk Rate Card */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Transparent bulk rates</Text>
            <View style={styles.rateCard}>
              {[
                { pages: '1 – 49 pages', bw: '₹3.00', col: '₹6.00' },
                { pages: '50 – 99 pages', bw: '₹2.50', col: '₹5.00' },
                { pages: '100 – 199 pages', bw: '₹2.20', col: '₹4.50' },
                { pages: '200 – 499 pages', bw: '₹1.90', col: '₹3.80' },
                { pages: '500+ pages', bw: '₹1.50', col: '₹3.20' },
              ].map((row, idx) => (
                <View key={row.pages} style={[styles.rateRow, idx > 0 && styles.rateBorder]}>
                  <Text style={styles.ratePages}>{row.pages}</Text>
                  <View style={styles.rateVals}>
                    <Text style={styles.rateBw}>B&amp;W {row.bw}</Text>
                    <Text style={styles.rateCol}>Color {row.col}</Text>
                  </View>
                </View>
              ))}
            </View>
          </View>

          {/* Privacy Guarantee */}
          <View style={styles.trustCard}>
            <ShieldCheck size={20} color={COLORS.success} strokeWidth={2.3} />
            <View style={{ flex: 1 }}>
              <Text style={styles.trustTitle}>Zero-Retention Document Privacy</Text>
              <Text style={styles.trustSub}>
                Every uploaded PDF &amp; photo is encrypted in transit and permanently auto-deleted from our servers right after printing.
              </Text>
            </View>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.canvas },
  scroll: { paddingBottom: 112 },
  hero: {
    backgroundColor: COLORS.primary,
    borderBottomLeftRadius: RADIUS.xl,
    borderBottomRightRadius: RADIUS.xl,
    paddingHorizontal: 16,
    paddingBottom: 20,
    gap: 12,
  },
  heroTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  kicker: { fontSize: 11, fontWeight: '800', letterSpacing: 1.2, color: COLORS.onPrimary },
  eta: {
    fontSize: 30,
    fontWeight: '800',
    color: COLORS.onPrimary,
    letterSpacing: -0.6,
    lineHeight: 34,
  },
  brandMark: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: COLORS.obsidian,
    alignItems: 'center',
    justifyContent: 'center',
  },
  locPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(28, 28, 28, 0.08)',
    borderRadius: RADIUS.pill,
    paddingHorizontal: 11,
    paddingVertical: 6,
    maxWidth: '100%',
  },
  locText: { fontSize: 12.5, fontWeight: '700', color: COLORS.onPrimary, flexShrink: 1 },
  uploadHeroCard: {
    marginTop: 4,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: 15,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    ...CARD_SHADOW,
  },
  uploadIconBox: {
    width: 44,
    height: 44,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.secondary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  uploadTitle: { fontSize: 15.5, fontWeight: '700', color: COLORS.ink },
  uploadSub: { fontSize: 12, color: COLORS.muted, marginTop: 2, lineHeight: 16 },
  goCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: COLORS.obsidian,
    alignItems: 'center',
    justifyContent: 'center',
  },
  main: { padding: 16, gap: 20 },
  liveCard: {
    backgroundColor: COLORS.obsidian,
    borderRadius: RADIUS.lg,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  liveDot: { width: 9, height: 9, borderRadius: 5, backgroundColor: COLORS.primary },
  liveTitle: { fontSize: 13.5, fontWeight: '700', color: COLORS.onSecondary },
  liveSub: { fontSize: 12, color: COLORS.obsidianSub, marginTop: 2 },
  trackLink: {
    fontSize: 12.5,
    fontWeight: '700',
    color: COLORS.onPrimary,
    backgroundColor: COLORS.primary,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: RADIUS.pill,
    overflow: 'hidden',
  },
  section: { gap: 12 },
  sectionTitle: { fontSize: 17, fontWeight: '700', color: COLORS.ink, letterSpacing: -0.1 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  catCard: {
    width: '48.1%',
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.outline,
    padding: 14,
    gap: 6,
    ...CARD_SHADOW,
  },
  catIcon: {
    width: 40,
    height: 40,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  catTitle: { fontSize: 14.5, fontWeight: '700', color: COLORS.ink },
  catSub: { fontSize: 12, color: COLORS.muted, lineHeight: 16 },
  catRate: {
    fontFamily: MONO_FONT,
    fontSize: 11.5,
    fontWeight: '700',
    color: COLORS.successInk,
    marginTop: 2,
  },
  rateCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.outline,
    overflow: 'hidden',
    ...CARD_SHADOW,
  },
  rateRow: {
    paddingHorizontal: 15,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  rateBorder: { borderTopWidth: 1, borderTopColor: COLORS.outline },
  ratePages: { fontSize: 13.5, fontWeight: '600', color: COLORS.ink },
  rateVals: { flexDirection: 'row', gap: 12 },
  rateBw: { fontFamily: MONO_FONT, fontSize: 12.5, fontWeight: '700', color: COLORS.ink },
  rateCol: { fontFamily: MONO_FONT, fontSize: 12.5, fontWeight: '700', color: COLORS.successInk },
  trustCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    backgroundColor: COLORS.successSoft,
    borderRadius: RADIUS.lg,
    padding: 15,
  },
  trustTitle: { fontSize: 14, fontWeight: '700', color: COLORS.successInk },
  trustSub: { fontSize: 12.5, color: COLORS.successInk, opacity: 0.9, marginTop: 2, lineHeight: 18 },
});
