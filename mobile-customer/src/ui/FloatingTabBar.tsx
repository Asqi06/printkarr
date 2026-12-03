import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { PressableScale } from './PressableScale';
import { COLORS, RADIUS } from './tokens';

interface FloatingTabBarProps {
  state: {
    index: number;
    routes: Array<{ key: string; name: string }>;
  };
  descriptors: Record<
    string,
    {
      options: {
        title?: string;
        tabBarLabel?: unknown;
        tabBarAccessibilityLabel?: string;
        tabBarIcon?: (props: { focused: boolean; color: string; size: number }) => React.ReactNode;
      };
    }
  >;
  navigateToTab?: (routeKey: string) => void;
  navigation?: {
    emit?: (event: { type: 'tabPress'; target: string; canPreventDefault: boolean }) => {
      defaultPrevented?: boolean;
    };
    navigate?: (name: string) => void;
  };
}

// Stitch Clean Minimalist Bottom Navigation (docked white hairline bar with >=48dp touch targets)
export function FloatingTabBar({
  state,
  descriptors,
  navigateToTab,
  navigation,
}: FloatingTabBarProps) {
  const insets = useSafeAreaInsets();

  return (
    <View
      style={[
        styles.bar,
        { paddingBottom: Math.max(insets.bottom, 8) },
      ]}
    >
      {state.routes.map((route, index) => {
        const options = descriptors[route.key]?.options || {};
        const label =
          typeof options.tabBarLabel === 'string'
            ? options.tabBarLabel
            : options.title || route.name;
        const isFocused = state.index === index;

        const onPress = () => {
          if (isFocused) return;
          if (navigateToTab) {
            navigateToTab(route.key);
            return;
          }
          const event = navigation?.emit?.({
            type: 'tabPress',
            target: route.key,
            canPreventDefault: true,
          });
          if (!event?.defaultPrevented) {
            navigation?.navigate?.(route.name);
          }
        };

        const iconColor = isFocused ? COLORS.secondary : COLORS.muted;
        const textColor = isFocused ? COLORS.ink : COLORS.muted;

        return (
          <PressableScale
            key={route.key}
            accessibilityRole="tab"
            accessibilityState={isFocused ? { selected: true } : {}}
            accessibilityLabel={options.tabBarAccessibilityLabel || label}
            onPress={onPress}
            scaleTo={0.95}
            hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
            style={styles.item}
          >
            <View style={[styles.iconWrap, isFocused && styles.iconWrapActive]}>
              {options.tabBarIcon?.({ focused: isFocused, color: iconColor, size: 20 })}
            </View>
            <Text style={[styles.label, { color: textColor }, isFocused && styles.labelActive]}>
              {label}
            </Text>
          </PressableScale>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    backgroundColor: COLORS.surface,
    borderTopWidth: 1,
    borderTopColor: COLORS.outline,
    paddingTop: 6,
    paddingHorizontal: 8,
  },
  item: {
    flex: 1,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  iconWrap: {
    paddingHorizontal: 14,
    paddingVertical: 4,
    borderRadius: RADIUS.pill,
  },
  iconWrapActive: {
    backgroundColor: COLORS.secondarySoft,
  },
  label: {
    fontSize: 11.5,
    fontWeight: '500',
  },
  labelActive: {
    fontWeight: '700',
  },
});
