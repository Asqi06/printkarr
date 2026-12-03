import React from 'react';
import { Tabs, Redirect } from 'expo-router';
import { ClipboardList, Settings2, Store } from 'lucide-react-native';
import { useSession } from '../../src/api/client';
import { FeedProvider, useFeed } from '../../src/api/FeedContext';
import { IncomingOrderOverlay } from '../../src/ui/IncomingOrderOverlay';
import { COLORS } from '../../src/ui/tokens';

function AdminTabsShell() {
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
          name="orders"
          options={{
            title: 'Orders',
            tabBarIcon: ({ color, size }) => <ClipboardList size={size - 2} color={color} strokeWidth={2.1} />,
          }}
        />
        <Tabs.Screen
          name="leads"
          options={{
            title: 'Leads & Shops',
            tabBarIcon: ({ color, size }) => <Store size={size - 2} color={color} strokeWidth={2.1} />,
          }}
        />
        <Tabs.Screen
          name="account"
          options={{
            title: 'Desk',
            tabBarIcon: ({ color, size }) => <Settings2 size={size - 2} color={color} strokeWidth={2.1} />,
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
