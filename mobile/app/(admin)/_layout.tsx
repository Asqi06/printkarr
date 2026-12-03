import React from 'react';
import { Redirect, Tabs } from 'expo-router';
import { ClipboardList, LayoutDashboard, Settings2, Store } from 'lucide-react-native';
import { useSession } from '../../src/api/client';
import { FeedProvider, useFeed } from '../../src/api/FeedContext';
import { FloatingTabBar } from '../../src/ui/FloatingTabBar';
import { IncomingOrderOverlay } from '../../src/ui/IncomingOrderOverlay';

function AdminTabsShell() {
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
          name="ops"
          options={{
            title: 'Ops',
            tabBarIcon: ({ color, size }) => (
              <LayoutDashboard size={size} color={color} strokeWidth={2.1} />
            ),
          }}
        />
        <Tabs.Screen
          name="orders"
          options={{
            title: 'Orders',
            tabBarIcon: ({ color, size }) => (
              <ClipboardList size={size} color={color} strokeWidth={2.1} />
            ),
          }}
        />
        <Tabs.Screen
          name="leads"
          options={{
            title: 'Hubs',
            tabBarIcon: ({ color, size }) => (
              <Store size={size} color={color} strokeWidth={2.1} />
            ),
          }}
        />
        <Tabs.Screen
          name="account"
          options={{
            title: 'Console',
            tabBarIcon: ({ color, size }) => (
              <Settings2 size={size} color={color} strokeWidth={2.1} />
            ),
          }}
        />
      </Tabs>

      <IncomingOrderOverlay
        order={incomingOrder}
        acceptLabel="Slide to Queue Print"
        onAccept={async (order) => {
          await mutate({ action: 'send_to_pilot_printer', orderId: order.id });
        }}
        onDismiss={dismissIncoming}
      />
    </>
  );
}

export default function AdminLayout() {
  const { session, ready } = useSession();
  if (ready && (!session || session.role !== 'admin')) {
    return <Redirect href="/login" />;
  }
  return (
    <FeedProvider intervalMs={5000}>
      <AdminTabsShell />
    </FeedProvider>
  );
}
