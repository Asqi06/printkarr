import { useState } from 'react';
import { AddToCartFoldBadge } from '@printkarr/ui';
import { AppProvider, useApp } from './store';
import { AppHeader, BottomNav, LocationModal, RatesModal, StickyCartBar, ToastBanner } from './components/AppChrome';
import { SplashScreen } from './components/SplashScreen';
import { HomeScreen } from './screens/HomeScreen';
import { UploadScreen } from './screens/UploadScreen';
import { SettingsScreen } from './screens/SettingsScreen';
import { ProductScreen, SearchScreen, ShopScreen } from './screens/ShopScreens';
import { CartScreen } from './screens/CartScreen';
import { AccountScreen, HelpScreen, OrdersScreen, TrackScreen } from './screens/OrdersAndAccountScreens';
import { SpecialtyGuideScreen } from './screens/SpecialtyGuideScreen';

function AppRouter() {
  const { route, navDir, navKey, cartDropKey, t } = useApp();
  const [showSplash, setShowSplash] = useState(true);
  const loopSplash =
    typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('splash') === 'loop';

  const isSubScreen =
    route.name === 'settings' ||
    route.name === 'product' ||
    route.name === 'search' ||
    route.name === 'guide' ||
    route.name === 'cart' ||
    route.name === 'track' ||
    route.name === 'help';

  const titles: Record<string, string> = {
    settings: t.app.settingsTitle,
    product: t.app.readyPrints,
    search: t.app.searchPrefix,
    guide: t.app.specialtyTitle,
    cart: t.app.cartTitle,
    track: t.app.trackOrder,
    help: t.app.helpSupport,
  };

  return (
    <div className="pk-column">
      <AppHeader showBack={isSubScreen} title={titles[route.name]} />

      <main id="main" style={{ flex: 1, overflowX: 'clip' }}>
        <div
          key={navKey}
          className={navDir === 'pop' ? 'pk-screen-pop' : navDir === 'tab' ? 'pk-screen-tab' : 'pk-screen-push'}
        >
          {route.name === 'home' && <HomeScreen />}
          {route.name === 'shop' && <ShopScreen initialCategory={route.category} />}
          {route.name === 'product' && <ProductScreen slug={route.slug} />}
          {route.name === 'search' && <SearchScreen />}
          {route.name === 'upload' && <UploadScreen preset={route.preset} />}
          {route.name === 'settings' && <SettingsScreen draftId={route.draftId} />}
          {route.name === 'guide' && <SpecialtyGuideScreen slug={route.slug} />}
          {route.name === 'cart' && <CartScreen />}
          {route.name === 'orders' && <OrdersScreen />}
          {route.name === 'track' && <TrackScreen orderId={route.orderId} />}
          {route.name === 'account' && <AccountScreen />}
          {route.name === 'help' && <HelpScreen orderId={route.orderId} />}
        </div>
      </main>

      <StickyCartBar bottomOffset={route.name === 'product' ? 84 : isSubScreen ? 16 : 84} />
      {!isSubScreen && <BottomNav />}
      <LocationModal />
      <RatesModal />
      <AddToCartFoldBadge triggerKey={cartDropKey} />
      <ToastBanner />
      {showSplash && <SplashScreen loopForever={loopSplash} onDone={() => setShowSplash(false)} />}
    </div>
  );
}

export function App() {
  return (
    <AppProvider>
      <AppRouter />
    </AppProvider>
  );
}
