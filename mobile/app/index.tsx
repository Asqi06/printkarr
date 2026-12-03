import React from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { Redirect } from 'expo-router';
import { useSession } from '../src/api/client';
import { COLORS } from '../src/ui/tokens';

export default function IndexGate() {
  const { session, ready } = useSession();

  if (!ready) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={COLORS.secondary} />
      </View>
    );
  }

  if (!session) {
    return <Redirect href="/login" />;
  }

  if (session.role === 'admin') {
    return <Redirect href="/(admin)/ops" />;
  }
  if (session.role === 'shop_owner') {
    return <Redirect href="/(shop)/queue" />;
  }
  return <Redirect href="/(rider)/deliveries" />;
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    backgroundColor: COLORS.canvas,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
