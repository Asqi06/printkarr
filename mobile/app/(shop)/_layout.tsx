import React from 'react';
import { Redirect, Tabs } from 'expo-router';
import { Printer, QrCode, Ticket, Wallet } from 'lucide-react-native';
import { useSession } from '../../src/api/client';
import { FeedProvider, useFeed } from '../../src/api/FeedContext';
import { FloatingTabBar } from '../../src/ui/FloatingTabBar';
import { IncomingOrderOverlay } from '../../src/ui/IncomingOrderOverlay';

function ShopTabsShell() {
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
          name="queue"
          options={{
            title: 'Queue',
            tabBarIcon: ({ color, size }) => <Printer size={size} color={color} strokeWidth={2.1} />,
          }}
        />
        <Tabs.Screen
          name="hisaab"
          options={{
            title: 'Payouts',
            tabBarIcon: ({ color, size }) => <Wallet size={size} color={color} strokeWidth={2.1} />,
          }}
        />
        <Tabs.Screen
          name="passes"
          options={{
            title: 'Passes',
            tabBarIcon: ({ color, size }) => <Ticket size={size} color={color} strokeWidth={2.1} />,
          }}
        />
        <Tabs.Screen
          name="counter"
          options={{
            title: 'Hub',
            tabBarIcon: ({ color, size }) => <QrCode size={size} color={color} strokeWidth={2.1} />,
          }}
        />
      </Tabs>

      <IncomingOrderOverlay
        order={incomingOrder}
        acceptLabel="Slide to Start Printing"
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
