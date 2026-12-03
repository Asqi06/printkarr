import React, { useEffect } from 'react';
import { Modal, StyleSheet, Text, Vibration, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { useAudioPlayer } from 'expo-audio';
import { BellRing, FileText, VolumeX } from 'lucide-react-native';
import type { MobileOrder } from '../api/client';
import { PressableScale } from './PressableScale';
import { SwipeAction } from './SwipeAction';
import { COLORS, formatINR, MONO_FONT, RADIUS } from './tokens';

const RING_ASSET = require('../../assets/sounds/order_ring.wav');

interface IncomingOrderOverlayProps {
  order: MobileOrder | null;
  acceptLabel: string;
  onAccept: (order: MobileOrder) => Promise<void> | void;
  onDismiss: () => void;
}

export function IncomingOrderOverlay({
  order,
  acceptLabel,
  onAccept,
  onDismiss,
}: IncomingOrderOverlayProps) {
  const player = useAudioPlayer(RING_ASSET);
  const pulse = useSharedValue(1);

  useEffect(() => {
    if (!order) {
      Vibration.cancel();
      try {
        player.pause();
      } catch {}
      return;
    }

    pulse.value = withRepeat(
      withTiming(1.14, { duration: 680, easing: Easing.inOut(Easing.quad) }),
      -1,
      true
    );

    try {
      player.loop = true;
      player.seekTo(0);
      player.play();
    } catch {}

    Vibration.vibrate([0, 400, 220, 400, 550], true);

    return () => {
      Vibration.cancel();
      try {
        player.pause();
      } catch {}
    };
  }, [order, player, pulse]);

  const pulseStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pulse.value }],
  }));

  if (!order) return null;

  return (
    <Modal visible={Boolean(order)} animationType="fade" transparent={false} statusBarTranslucent>
      <View style={styles.root}>
        <View style={styles.header}>
          <Animated.View style={[styles.ringBadge, pulseStyle]}>
            <BellRing size={34} color={COLORS.onPrimary} strokeWidth={2.3} />
          </Animated.View>
          <View style={styles.kickerPill}>
            <Text style={styles.kicker}>10-MIN SLA • NEW PRINT ORDER</Text>
          </View>
          <Text style={styles.stamp}>#{order.tokenNumber || order.id}</Text>
        </View>

        <View style={styles.ticket}>
          <View style={styles.ticketTop}>
            <Text style={styles.customer} numberOfLines={1}>
              {order.customerName || 'Walk-in Customer'}
            </Text>
            <Text style={styles.price}>{formatINR(order.total)}</Text>
          </View>

          <View style={styles.docRow}>
            <FileText size={18} color={COLORS.ink2} strokeWidth={2} />
            <Text style={styles.docName} numberOfLines={2}>
              {order.document}
            </Text>
          </View>

          <View style={styles.specsRow}>
            <View style={styles.specPill}>
              <Text style={styles.specText}>{order.pages} pp</Text>
            </View>
            <View style={styles.specPill}>
              <Text style={styles.specText}>{order.copies} copy</Text>
            </View>
            <View style={styles.specPill}>
              <Text style={styles.specText}>{order.printType.toUpperCase()}</Text>
            </View>
            <View style={[styles.specPill, { backgroundColor: COLORS.successSoft }]}>
              <Text style={[styles.specText, { color: COLORS.successInk }]}>
                {order.paymentStatus === 'paid' ? 'Prepaid' : order.paymentMethod.toUpperCase()}
              </Text>
            </View>
          </View>

          {Boolean(order.customerAddress || order.deliveryZone) && (
            <Text style={styles.zoneLine} numberOfLines={2}>
              {order.customerAddress || order.deliveryZone}
            </Text>
          )}
        </View>

        <View style={styles.footer}>
          <SwipeAction
            label={acceptLabel}
            doneLabel="Accepted"
            accentColor={COLORS.secondary}
            onConfirm={async () => {
              Vibration.cancel();
              try {
                player.pause();
              } catch {}
              await onAccept(order);
              onDismiss();
            }}
          />

          <PressableScale
            style={styles.silenceBtn}
            onPress={() => {
              Vibration.cancel();
              try {
                player.pause();
              } catch {}
              onDismiss();
            }}
          >
            <VolumeX size={16} color={COLORS.onSecondary} strokeWidth={2} />
            <Text style={styles.silenceText}>Silence &amp; view in workspace</Text>
          </PressableScale>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: COLORS.obsidian,
    paddingHorizontal: 20,
    paddingTop: 64,
    paddingBottom: 38,
    justifyContent: 'space-between',
  },
  header: {
    alignItems: 'center',
  },
  ringBadge: {
    width: 78,
    height: 78,
    borderRadius: 39,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 18,
  },
  kickerPill: {
    backgroundColor: COLORS.obsidianCard,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: RADIUS.pill,
  },
  kicker: {
    color: COLORS.primary,
    fontSize: 11.5,
    fontWeight: '700',
    letterSpacing: 1.1,
  },
  stamp: {
    marginTop: 10,
    fontFamily: MONO_FONT,
    fontSize: 32,
    fontWeight: '800',
    color: COLORS.onSecondary,
    fontVariant: ['tabular-nums'],
  },
  ticket: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.xl,
    padding: 20,
    gap: 14,
  },
  ticketTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    gap: 12,
  },
  customer: {
    fontSize: 19,
    fontWeight: '700',
    color: COLORS.ink,
    flex: 1,
  },
  price: {
    fontFamily: MONO_FONT,
    fontSize: 22,
    fontWeight: '700',
    color: COLORS.successInk,
    fontVariant: ['tabular-nums'],
  },
  docRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: COLORS.surfaceLow,
    borderWidth: 1,
    borderColor: COLORS.outline,
    borderRadius: RADIUS.md,
    padding: 12,
  },
  docName: {
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.ink,
  },
  specsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  specPill: {
    backgroundColor: COLORS.surfaceContainer,
    borderRadius: RADIUS.pill,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  specText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.ink,
  },
  zoneLine: {
    fontSize: 13,
    color: COLORS.muted,
  },
  footer: {
    gap: 14,
  },
  silenceBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
  },
  silenceText: {
    color: COLORS.obsidianSub,
    fontSize: 14,
    fontWeight: '600',
  },
});
