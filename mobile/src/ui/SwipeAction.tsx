import React, { useState } from 'react';
import { LayoutChangeEvent, StyleSheet, Text, View } from 'react-native';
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
  onConfirm: () => Promise<void> | void;
  disabled?: boolean;
}

const KNOB_SIZE = 48;
const RAIL_PAD = 4;

export function SwipeAction({
  label,
  doneLabel = 'Confirmed',
  accentColor = COLORS.ink,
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
      const committed = translateX.value >= maxX * 0.72 || e.velocityX > 900;
      if (committed) {
        translateX.value = withSpring(maxX, {
          duration: 240,
          dampingRatio: 0.85,
          velocity: e.velocityX,
        });
        runOnJS(triggerCommit)();
      } else {
        translateX.value = withSpring(0, {
          duration: 300,
          dampingRatio: 0.8,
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

  return (
    <View
      onLayout={onLayout}
      style={[
        styles.rail,
        { backgroundColor: accentColor, opacity: disabled ? 0.5 : 1 },
      ]}
      accessibilityRole="button"
      accessibilityLabel={label}
    >
      <Animated.Text style={[styles.label, labelStyle]}>
        {busy ? doneLabel : label}
      </Animated.Text>
      <GestureDetector gesture={pan}>
        <Animated.View style={[styles.knob, knobStyle]}>
          {busy ? (
            <Check size={20} color={accentColor} strokeWidth={2.4} />
          ) : (
            <ChevronRight size={22} color={accentColor} strokeWidth={2.4} />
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
    right: 20,
    textAlign: 'center',
    color: COLORS.paper,
    fontSize: 14,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  knob: {
    width: KNOB_SIZE,
    height: KNOB_SIZE,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.sheet,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
