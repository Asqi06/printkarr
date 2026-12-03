import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { FileText, MapPin, Phone, Zap } from 'lucide-react-native';
import type { MobileOrder } from '../api/client';
import { COLORS, formatINR, MONO_FONT, RADIUS, relativeTime, statusTone } from './tokens';

interface OrderCardProps {
  order: MobileOrder;
  showShopTag?: boolean;
  showAddress?: boolean;
  children?: React.ReactNode;
}

export function OrderCard({ order, showShopTag = false, showAddress = false, children }: OrderCardProps) {
  const tone = statusTone(order.status);
  const isPaid = order.paymentStatus === 'paid';
  const isUrgent = Number(order.priority || 0) > 0;
  const stamp = order.tokenNumber ? `${order.tokenNumber}` : order.id;

  return (
    <View style={[styles.card, isUrgent && styles.cardUrgent]}>
      <View style={styles.topRow}>
        <View style={styles.idRow}>
          <View style={[styles.stampBox, isUrgent && styles.stampBoxUrgent]}>
            <Text style={[styles.stampText, isUrgent && styles.stampTextUrgent]}>{stamp}</Text>
          </View>
          <View style={styles.metaCol}>
            <View style={styles.inlineRow}>
              <Text style={styles.customerName} numberOfLines={1}>
                {order.customerName || 'Walk-in Customer'}
              </Text>
              {isUrgent && (
                <View style={styles.urgentBadge}>
                  <Zap size={11} color={COLORS.accent} strokeWidth={2.5} />
                  <Text style={styles.urgentText}>URGENT</Text>
                </View>
              )}
            </View>
            <Text style={styles.subMeta} numberOfLines={1}>
              {order.tokenNumber ? `${order.id} · ` : ''}
              {relativeTime(order.createdAt)}
              {showShopTag && order.shopName ? ` · ${order.shopName}` : ''}
            </Text>
          </View>
        </View>

        <View style={[styles.statusPill, { backgroundColor: tone.bg }]}>
          <Text style={[styles.statusText, { color: tone.fg }]}>{tone.label}</Text>
        </View>
      </View>

      {/* Document + print spec */}
      <View style={styles.docStrip}>
        <FileText size={16} color={COLORS.ink2} strokeWidth={1.9} />
        <View style={{ flex: 1 }}>
          <Text style={styles.docTitle} numberOfLines={1}>
            {order.document}
          </Text>
          <Text style={styles.specLine}>
            {order.pages}p × {order.copies} · {order.printType.toUpperCase()}
            {order.sides ? ` · ${order.sides}` : ''}
            {order.binding && order.binding !== 'none' ? ` · ${order.binding}` : ''}
          </Text>
        </View>
        <View style={styles.priceBox}>
          <Text style={styles.priceText}>{formatINR(order.total)}</Text>
          <Text style={[styles.payTag, isPaid ? styles.payPaid : styles.payDue]}>
            {isPaid ? 'PAID' : order.paymentMethod === 'cod' ? 'COD DUE' : 'UNPAID'}
          </Text>
        </View>
      </View>

      {order.addons && order.addons.length > 0 && (
        <View style={styles.addonsRow}>
          {order.addons.map((a) => (
            <View key={a.id} style={styles.addonChip}>
              <Text style={styles.addonText}>
                {a.label} ({formatINR(a.price)})
              </Text>
            </View>
          ))}
        </View>
      )}

      {showAddress && Boolean(order.customerAddress || order.deliveryZone) && (
        <View style={styles.addressRow}>
          <MapPin size={14} color={COLORS.muted} strokeWidth={2} />
          <Text style={styles.addressText} numberOfLines={2}>
            {[order.customerAddress, order.customerArea, order.customerPin].filter(Boolean).join(', ') ||
              order.deliveryZone}
          </Text>
        </View>
      )}

      {Boolean(order.customerPhone) && (
        <View style={styles.phoneRow}>
          <Phone size={13} color={COLORS.muted} strokeWidth={2} />
          <Text style={styles.phoneText}>{order.customerPhone}</Text>
        </View>
      )}

      {Boolean(order.printError) && (
        <View style={styles.errorBanner}>
          <Text style={styles.errorText}>Printer error: {order.printError}</Text>
        </View>
      )}

      {Boolean(order.notes) && (
        <Text style={styles.notesText} numberOfLines={2}>
          Note: {order.notes}
        </Text>
      )}

      {children ? (
        <>
          <View style={styles.perforation} />
          <View style={styles.actionsWrap}>{children}</View>
        </>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.sheet,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.line,
    padding: 14,
    marginBottom: 12,
  },
  cardUrgent: {
    borderColor: COLORS.accent,
    borderWidth: 1.5,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 10,
    marginBottom: 10,
  },
  idRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  stampBox: {
    backgroundColor: COLORS.tray,
    borderRadius: RADIUS.sm,
    paddingHorizontal: 9,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: COLORS.line,
  },
  stampBoxUrgent: {
    backgroundColor: COLORS.accentSoft,
    borderColor: COLORS.accent,
  },
  stampText: {
    fontFamily: MONO_FONT,
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.ink,
    fontVariant: ['tabular-nums'],
  },
  stampTextUrgent: {
    color: COLORS.accent,
  },
  metaCol: {
    flex: 1,
  },
  inlineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  customerName: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.ink,
    flexShrink: 1,
  },
  urgentBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    backgroundColor: COLORS.accentSoft,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: RADIUS.pill,
  },
  urgentText: {
    fontSize: 10,
    fontWeight: '800',
    color: COLORS.accent,
  },
  subMeta: {
    fontSize: 12,
    color: COLORS.muted,
    marginTop: 2,
  },
  statusPill: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: RADIUS.pill,
  },
  statusText: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  docStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: COLORS.paper,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.line,
    padding: 10,
  },
  docTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.ink,
  },
  specLine: {
    fontSize: 12,
    color: COLORS.ink2,
    marginTop: 2,
    fontVariant: ['tabular-nums'],
  },
  priceBox: {
    alignItems: 'flex-end',
  },
  priceText: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.ink,
    fontVariant: ['tabular-nums'],
  },
  payTag: {
    fontSize: 10,
    fontWeight: '800',
    marginTop: 2,
    letterSpacing: 0.3,
  },
  payPaid: {
    color: COLORS.mintInk,
  },
  payDue: {
    color: COLORS.accent,
  },
  addonsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 8,
  },
  addonChip: {
    backgroundColor: COLORS.tray,
    borderRadius: RADIUS.pill,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  addonText: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.ink2,
  },
  addressRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 6,
    marginTop: 9,
  },
  addressText: {
    flex: 1,
    fontSize: 12.5,
    color: COLORS.ink2,
    lineHeight: 17,
  },
  phoneRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 6,
  },
  phoneText: {
    fontSize: 12,
    color: COLORS.muted,
    fontFamily: MONO_FONT,
  },
  errorBanner: {
    marginTop: 8,
    backgroundColor: COLORS.errorSoft,
    borderRadius: RADIUS.sm,
    padding: 8,
  },
  errorText: {
    fontSize: 12,
    color: COLORS.error,
    fontWeight: '600',
  },
  notesText: {
    fontSize: 12,
    color: COLORS.muted,
    marginTop: 6,
  },
  perforation: {
    height: 1,
    borderStyle: 'dashed',
    borderWidth: 1,
    borderColor: COLORS.lineStrong,
    marginVertical: 12,
  },
  actionsWrap: {
    gap: 8,
  },
});
