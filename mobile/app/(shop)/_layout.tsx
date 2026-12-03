import React from 'react';
import { Redirect, Tabs } from 'expo-router';
import { BarChart3, Printer, QrCode, Ticket } from 'lucide-react-native';
import { useSession } from '../../src/api/client';
import { FeedProvider, useFeed } from '../../src/api/FeedContext';
import { IncomingOrderOverlay } from '../../src/ui/IncomingOrderOverlay';
import { COLORS } from '../../src/ui/tokens';

function ShopTabsShell() {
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
          name="queue"
          options={{
            title: 'Queue',
            tabBarIcon: ({ color, size }) => <Printer size={size - 2} color={color} strokeWidth={2.1} />,
          }}
        />
        <Tabs.Screen
          name="hisaab"
          options={{
            title: 'Hisaab',
            tabBarIcon: ({ color, size }) => <BarChart3 size={size - 2} color={color} strokeWidth={2.1} />,
          }}
        />
        <Tabs.Screen
          name="passes"
          options={{
            title: 'Passes',
            tabBarIcon: ({ color, size }) => <Ticket size={size - 2} color={color} strokeWidth={2.1} />,
          }}
        />
        <Tabs.Screen
          name="counter"
          options={{
            title: 'Counter',
            tabBarIcon: ({ color, size }) => <QrCode size={size - 2} color={color} strokeWidth={2.1} />,
          }}
        />
      </Tabs>

      <IncomingOrderOverlay
        order={incomingOrder}
        acceptLabel="Slide to Print Now"
        onAccept={async (order) => {
          await mutate({ action: 'queue_print', orderId: order.id });
        }}
        onDismiss={dismissIncoming}
      />
    </>
  );
}

export default function ShopLayout() {
  const { session, ready } = useSession();
  if (ready && (!session || session.role !== 'shop_owner')) {
    return <Redirect href="/login" />;
  }
  return (
    <FeedProvider intervalMs={4000}>
      <ShopTabsShell />
    </FeedProvider>
  );
}
