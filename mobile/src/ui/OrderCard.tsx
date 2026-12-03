import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { MapPin, Phone, Zap } from 'lucide-react-native';
import type { MobileOrder } from '../api/client';
import {
  CARD_SHADOW,
  COLORS,
  formatINR,
  getSlaInfo,
  MONO_FONT,
  RADIUS,
  relativeTime,
  statusTone,
} from './tokens';

interface OrderCardProps {
  order: MobileOrder;
  showShopTag?: boolean;
  showAddress?: boolean;
  showSla?: boolean;
  children?: React.ReactNode;
}

export function OrderCard({
  order,
  showShopTag = false,
  showAddress = false,
  showSla = true,
  children,
}: OrderCardProps) {
  const tone = statusTone(order.status);
  const isPaid = order.paymentStatus === 'paid';
  const isUrgent = Number(order.priority || 0) > 0;
  const sla = getSlaInfo(order.createdAt, order.status);
  const isClosed = order.status === 'DELIVERED' || order.status === 'CANCELLED';

  const slaColors =
    sla.tone === 'over'
      ? { bg: COLORS.errorSoft, fg: COLORS.errorInk }
      : sla.tone === 'warn'
        ? { bg: COLORS.warningSoft, fg: COLORS.warningInk }
        : { bg: COLORS.successSoft, fg: COLORS.successInk };

  const specSummary = [
    `${order.pages} pp`,
    order.printType === 'color' ? 'A4 Color' : order.printType === 'mixed' ? 'Mixed' : 'A4 B&W',
    order.paperGsm ? order.paperGsm.toUpperCase() : '75 GSM',
    order.sides === 'double' ? 'Double-sided' : 'Single-sided',
  ].join(' • ');

  const addonsLine = [
    order.binding && order.binding !== 'none' ? `${order.binding} bind` : '',
    ...(order.addons || []).map((a) => `${a.label} (${formatINR(a.price)})`),
  ]
    .filter(Boolean)
    .join(' + ');

  return (
    <View style={[styles.card, isUrgent && styles.cardUrgent]}>
      {/* Row 1: Order ID + SLA pill + Status Pill */}
      <View style={styles.topRow}>
        <View style={{ flex: 1 }}>
          <View style={styles.idRow}>
            <Text style={styles.orderId}>
              #{order.tokenNumber || order.id}
            </Text>
            {showSla && !isClosed && (
              <View style={[styles.slaPill, { backgroundColor: slaColors.bg }]}>
                <Text style={[styles.slaText, { color: slaColors.fg }]}>{sla.label}</Text>
              </View>
            )}
            {isUrgent && (
              <View style={styles.urgentPill}>
                <Zap size={10} color={COLORS.warningInk} strokeWidth={2.5} />
                <Text style={styles.urgentText}>Urgent</Text>
              </View>
            )}
          </View>

          <Text style={styles.customerLine} numberOfLines={1}>
            {order.customerName || 'Walk-in Customer'} •{' '}
            <Text style={styles.priceInline}>{formatINR(order.total)}</Text>
          </Text>
        </View>

        <View style={[styles.statusPill, { backgroundColor: tone.bg }]}>
          <Text style={[styles.statusText, { color: tone.fg }]}>{tone.label}</Text>
        </View>
      </View>

      {/* Row 2: Recessed Print Spec Sheet */}
      <View style={styles.specBox}>
        <View style={styles.specTop}>
          <Text style={styles.specPrimary} numberOfLines={1}>
            {specSummary}
          </Text>
          <Text style={styles.copyTag}>
            {order.copies} {order.copies === 1 ? 'copy' : 'copies'}
          </Text>
        </View>
        <Text style={styles.docLine} numberOfLines={1}>
          {order.document}
          {addonsLine ? ` • ${addonsLine}` : ''}
        </Text>
        <View style={styles.metaFoot}>
          <Text style={styles.metaSub}>
            {relativeTime(order.createdAt)}
            {showShopTag && order.shopName ? ` • ${order.shopName}` : ''}
          </Text>
          <Text style={[styles.payPill, isPaid ? styles.payPaid : styles.payDue]}>
            {isPaid ? 'Prepaid' : order.paymentMethod === 'cod' ? 'COD Due' : 'Pay at Counter'}
          </Text>
        </View>
      </View>

      {showAddress && Boolean(order.customerAddress || order.deliveryZone) && (
        <View style={styles.infoRow}>
          <MapPin size={14} color={COLORS.muted} strokeWidth={2} />
          <Text style={styles.infoText} numberOfLines={2}>
            {[order.customerAddress, order.customerArea, order.customerPin].filter(Boolean).join(', ') ||
              order.deliveryZone}
          </Text>
        </View>
      )}

      {Boolean(order.customerPhone) && (
        <View style={styles.infoRow}>
          <Phone size={13} color={COLORS.muted} strokeWidth={2} />
          <Text style={styles.phoneText}>{order.customerPhone}</Text>
        </View>
      )}

      {Boolean(order.printError) && (
        <View style={styles.errorBox}>
          <Text style={styles.errorText}>Printer error: {order.printError}</Text>
        </View>
      )}

      {Boolean(order.notes) && (
        <Text style={styles.notesText} numberOfLines={2}>
          Note: {order.notes}
        </Text>
      )}

      {children ? <View style={styles.actionsWrap}>{children}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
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
  cardUrgent: {
    borderColor: COLORS.primary,
    borderWidth: 1.5,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
  },
  idRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
  },
  orderId: {
    fontFamily: MONO_FONT,
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.ink,
    fontVariant: ['tabular-nums'],
  },
  slaPill: {
    paddingHorizontal: 8,
    paddingVertical: 2.5,
    borderRadius: RADIUS.pill,
  },
  slaText: {
    fontFamily: MONO_FONT,
    fontSize: 11,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  urgentPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    backgroundColor: COLORS.primary,
    paddingHorizontal: 7,
    paddingVertical: 2.5,
    borderRadius: RADIUS.pill,
  },
  urgentText: {
    fontSize: 10.5,
    fontWeight: '700',
    color: COLORS.onPrimary,
  },
  customerLine: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.ink,
    marginTop: 5,
  },
  priceInline: {
    fontFamily: MONO_FONT,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  statusPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADIUS.pill,
  },
  statusText: {
    fontSize: 11.5,
    fontWeight: '700',
  },
  specBox: {
    backgroundColor: COLORS.surfaceLow,
    borderRadius: RADIUS.md,
    padding: 12,
    gap: 4,
  },
  specTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  specPrimary: {
    flex: 1,
    fontSize: 12.5,
    fontWeight: '600',
    color: COLORS.ink,
  },
  copyTag: {
    fontFamily: MONO_FONT,
    fontSize: 11.5,
    fontWeight: '600',
    color: COLORS.muted,
    fontVariant: ['tabular-nums'],
  },
  docLine: {
    fontSize: 12.5,
    color: COLORS.muted,
  },
  metaFoot: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  metaSub: {
    fontSize: 11.5,
    color: COLORS.muted,
  },
  payPill: {
    fontSize: 11,
    fontWeight: '700',
  },
  payPaid: {
    color: COLORS.successInk,
  },
  payDue: {
    color: COLORS.warning,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 7,
  },
  infoText: {
    flex: 1,
    fontSize: 12.5,
    color: COLORS.ink2,
    lineHeight: 18,
  },
  phoneText: {
    fontFamily: MONO_FONT,
    fontSize: 12,
    color: COLORS.muted,
  },
  errorBox: {
    backgroundColor: COLORS.errorSoft,
    borderRadius: RADIUS.sm,
    padding: 10,
  },
  errorText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.errorInk,
  },
  notesText: {
    fontSize: 12,
    color: COLORS.muted,
  },
  actionsWrap: {
    gap: 8,
    paddingTop: 2,
  },
});
