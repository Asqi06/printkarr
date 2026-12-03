import React, { useState } from 'react';
import { LayoutChangeEvent, StyleSheet, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  interpolate,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { Check, ChevronRight } from 'lucide-react-native';
import { COLORS, RADIUS } from './tokens';

interface SwipeActionProps {
  label: string;
  doneLabel?: string;
  accentColor?: string;
  textColor?: string;
  onConfirm: () => Promise<void> | void;
  disabled?: boolean;
}

const KNOB_SIZE = 46;
const RAIL_PAD = 4;

export function SwipeAction({
  label,
  doneLabel = 'Confirmed',
  accentColor = COLORS.secondary,
  textColor = COLORS.onSecondary,
  onConfirm,
  disabled = false,
}: SwipeActionProps) {
  const [railWidth, setRailWidth] = useState(280);
  const [busy, setBusy] = useState(false);
  const translateX = useSharedValue(0);
  const maxX = Math.max(0, railWidth - KNOB_SIZE - RAIL_PAD * 2);

  const triggerCommit = async () => {
    setBusy(true);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    try {
      await onConfirm();
    } finally {
      setBusy(false);
      translateX.value = withSpring(0, { duration: 300, dampingRatio: 0.85 });
    }
  };

  const pan = Gesture.Pan()
    .enabled(!disabled && !busy && maxX > 20)
    .onUpdate((e) => {
      const clamped = Math.max(0, Math.min(maxX, e.translationX));
      translateX.value = clamped;
    })
    .onEnd((e) => {
      const committed = translateX.value >= maxX * 0.7 || e.velocityX > 850;
      if (committed) {
        translateX.value = withSpring(maxX, {
          duration: 220,
          dampingRatio: 0.85,
          velocity: e.velocityX,
        });
        runOnJS(triggerCommit)();
      } else {
        translateX.value = withSpring(0, {
          duration: 280,
          dampingRatio: 0.82,
          velocity: e.velocityX,
        });
      }
    });

  const knobStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: translateX.value }],
  }));

  const labelStyle = useAnimatedStyle(() => ({
    opacity: interpolate(translateX.value, [0, Math.max(1, maxX * 0.55)], [1, 0.15]),
  }));

  const onLayout = (e: LayoutChangeEvent) => {
    setRailWidth(e.nativeEvent.layout.width);
  };

  const knobBg = accentColor === COLORS.primary ? COLORS.obsidian : COLORS.surface;
  const knobIconColor = accentColor === COLORS.primary ? COLORS.primary : accentColor;

  return (
    <View
      onLayout={onLayout}
      style={[styles.rail, { backgroundColor: accentColor, opacity: disabled ? 0.5 : 1 }]}
      accessibilityRole="button"
      accessibilityLabel={label}
    >
      <Animated.Text style={[styles.label, { color: textColor }, labelStyle]}>
        {busy ? doneLabel : label}
      </Animated.Text>
      <GestureDetector gesture={pan}>
        <Animated.View style={[styles.knob, { backgroundColor: knobBg }, knobStyle]}>
          {busy ? (
            <Check size={20} color={knobIconColor} strokeWidth={2.5} />
          ) : (
            <ChevronRight size={22} color={knobIconColor} strokeWidth={2.5} />
          )}
        </Animated.View>
      </GestureDetector>
    </View>
  );
}

const styles = StyleSheet.create({
  rail: {
    height: KNOB_SIZE + RAIL_PAD * 2,
    borderRadius: RADIUS.pill,
    padding: RAIL_PAD,
    justifyContent: 'center',
    overflow: 'hidden',
  },
  label: {
    position: 'absolute',
    left: KNOB_SIZE + 12,
    right: 18,
    textAlign: 'center',
    fontSize: 14,
    fontWeight: '700',
    letterSpacing: 0.1,
  },
  knob: {
    width: KNOB_SIZE,
    height: KNOB_SIZE,
    borderRadius: RADIUS.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
