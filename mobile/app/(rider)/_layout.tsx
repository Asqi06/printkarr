import React from 'react';
import { Redirect, Tabs } from 'expo-router';
import { Bike, Package, Wallet } from 'lucide-react-native';
import { useSession } from '../../src/api/client';
import { FeedProvider, useFeed } from '../../src/api/FeedContext';
import { FloatingTabBar } from '../../src/ui/FloatingTabBar';
import { IncomingOrderOverlay } from '../../src/ui/IncomingOrderOverlay';

function RiderTabsShell() {
  const { incomingOrder, dismissIncoming, mutate } = useFeed();

  return (
    <>
      <Tabs
        tabBar={(props) => <FloatingTabBar {...props} />}
        screenOptions={{
          headerShown: false,
          animation: 'none',
        }}
      >
        <Tabs.Screen
          name="deliveries"
          options={{
            title: 'Active',
            tabBarIcon: ({ color, size }) => <Bike size={size} color={color} strokeWidth={2.1} />,
          }}
        />
        <Tabs.Screen
          name="queue"
          options={{
            title: 'Queue',
            tabBarIcon: ({ color, size }) => <Package size={size} color={color} strokeWidth={2.1} />,
          }}
        />
        <Tabs.Screen
          name="profile"
          options={{
            title: 'Earnings',
            tabBarIcon: ({ color, size }) => <Wallet size={size} color={color} strokeWidth={2.1} />,
          }}
        />
      </Tabs>

      <IncomingOrderOverlay
        order={incomingOrder}
        acceptLabel="Slide to Accept Pickup"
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
