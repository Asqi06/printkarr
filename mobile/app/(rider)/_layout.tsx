import React from 'react';
import { Redirect, Tabs } from 'expo-router';
import { Bike, UserCheck } from 'lucide-react-native';
import { useSession } from '../../src/api/client';
import { FeedProvider, useFeed } from '../../src/api/FeedContext';
import { IncomingOrderOverlay } from '../../src/ui/IncomingOrderOverlay';
import { COLORS } from '../../src/ui/tokens';

function RiderTabsShell() {
  const { incomingOrder, dismissIncoming, mutate } = useFeed();

  return (
    <>
      <Tabs
        screenOptions={{
          headerShown: false,
          animation: 'none',
          tabBarActiveTintColor: COLORS.ink,
          tabBarInactiveTintColor: COLORS.muted,
          tabBarStyle: {
            backgroundColor: COLORS.sheet,
            borderTopColor: COLORS.line,
            borderTopWidth: 1,
            height: 62,
            paddingBottom: 8,
            paddingTop: 6,
          },
          tabBarLabelStyle: {
            fontSize: 11,
            fontWeight: '700',
          },
        }}
      >
        <Tabs.Screen
          name="deliveries"
          options={{
            title: 'Deliveries',
            tabBarIcon: ({ color, size }) => <Bike size={size - 2} color={color} strokeWidth={2.1} />,
          }}
        />
        <Tabs.Screen
          name="profile"
          options={{
            title: 'Shift',
            tabBarIcon: ({ color, size }) => <UserCheck size={size - 2} color={color} strokeWidth={2.1} />,
          }}
        />
      </Tabs>

      <IncomingOrderOverlay
        order={incomingOrder}
        acceptLabel="Slide to Pick Up"
        onAccept={async (order) => {
          await mutate({ action: 'pickup_order', orderId: order.id });
        }}
        onDismiss={dismissIncoming}
      />
    </>
  );
}

export default function RiderLayout() {
  const { session, ready } = useSession();
  if (ready && (!session || session.role !== 'rider')) {
    return <Redirect href="/login" />;
  }
  return (
    <FeedProvider intervalMs={6000}>
      <RiderTabsShell />
    </FeedProvider>
  );
}
