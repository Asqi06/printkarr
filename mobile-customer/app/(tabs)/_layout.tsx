import React from 'react';
import { Tabs } from 'expo-router';
import { Home, Printer, Route, User } from 'lucide-react-native';
import { FloatingTabBar } from '../../src/ui/FloatingTabBar';

export default function CustomerTabsLayout() {
  return (
    <Tabs
      tabBar={(props) => <FloatingTabBar {...props} />}
      screenOptions={{
        headerShown: false,
        animation: 'none',
      }}
    >
      <Tabs.Screen
        name="home"
        options={{
          title: 'Home',
          tabBarIcon: ({ color, size }) => <Home size={size} color={color} strokeWidth={2.1} />,
        }}
      />
      <Tabs.Screen
        name="print"
        options={{
          title: 'Print',
          tabBarIcon: ({ color, size }) => <Printer size={size} color={color} strokeWidth={2.1} />,
        }}
      />
      <Tabs.Screen
        name="track"
        options={{
          title: 'Track',
          tabBarIcon: ({ color, size }) => <Route size={size} color={color} strokeWidth={2.1} />,
        }}
      />
      <Tabs.Screen
        name="account"
        options={{
          title: 'Profile',
          tabBarIcon: ({ color, size }) => <User size={size} color={color} strokeWidth={2.1} />,
        }}
      />
    </Tabs>
  );
}
