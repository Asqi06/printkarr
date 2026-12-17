import { Capacitor } from '@capacitor/core';
import { App as CapApp } from '@capacitor/app';
import { StatusBar, Style } from '@capacitor/status-bar';
import { SplashScreen } from '@capacitor/splash-screen';
import { Network } from '@capacitor/network';
import type { AppRoute } from './store';

export interface NativeCallbacks {
  onBack: () => boolean;
  onOnlineChange: (online: boolean) => void;
  onDeepLink: (route: AppRoute) => void;
  onSharedFile: (file: File) => void;
}

function parseDeepLink(rawUrl: string): AppRoute | null {
  try {
    const u = new URL(rawUrl);
    const p = u.pathname.replace(/\/+$/, '') || '/';
    if (p === '/upload' || p === '/order' || p.endsWith('/order')) return { name: 'upload' };
    if (p === '/shop') return { name: 'shop' };
    if (p === '/cart') return { name: 'cart' };
    if (p === '/orders') return { name: 'orders' };
    if (p === '/track' || p.endsWith('/track')) {
      const id = u.searchParams.get('order') || u.searchParams.get('id');
      return id ? { name: 'track', orderId: id } : { name: 'orders' };
    }
    return { name: 'home' };
  } catch {
    return null;
  }
}

function base64ToFile(base64: string, fileName: string, mimeType: string): File {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return new File([bytes], fileName, { type: mimeType || 'application/pdf' });
}

/**
 * Initialize Capacitor Android native bridges cleanly.
 * Safe no-op on plain web browsers.
 */
export function initNativeBridge(cb: NativeCallbacks): () => void {
  const cleanups: Array<() => void> = [];

  // Listen for Android Share-a-PDF-to-PrintKarr intent forwarded by MainActivity.java
  const handleShared = (ev: Event) => {
    const detail = (ev as CustomEvent<{ name?: string; mime?: string; base64?: string }>).detail;
    if (!detail?.base64) return;
    try {
      const file = base64ToFile(detail.base64, detail.name || 'shared-document.pdf', detail.mime || 'application/pdf');
      cb.onSharedFile(file);
    } catch {}
  };
  window.addEventListener('pk-shared-file', handleShared);
  cleanups.push(() => window.removeEventListener('pk-shared-file', handleShared));

  // Check if MainActivity buffered a shared file before React mounted
  const pending = (window as any).__PK_PENDING_SHARE__;
  if (pending?.base64) {
    delete (window as any).__PK_PENDING_SHARE__;
    try {
      cb.onSharedFile(base64ToFile(pending.base64, pending.name || 'shared-document.pdf', pending.mime || 'application/pdf'));
    } catch {}
  }

  if (!Capacitor.isNativePlatform()) {
    return () => cleanups.forEach((fn) => fn());
  }

  // Native StatusBar & SplashScreen
  void StatusBar.setStyle({ style: Style.Light }).catch(() => {});
  void StatusBar.setBackgroundColor({ color: '#FFFFFF' }).catch(() => {});
  void SplashScreen.hide().catch(() => {});

  // Hardware Back button -> pops in-app navigation stack, exits only from Home
  const backPromise = CapApp.addListener('backButton', ({ canGoBack }) => {
    const handled = cb.onBack();
    if (!handled && !canGoBack) {
      void CapApp.exitApp();
    }
  });
  cleanups.push(() => {
    void backPromise.then((h) => h.remove());
  });

  // Deep Links (printkarr:// or https://app.printkarr.in/*)
  const urlPromise = CapApp.addListener('appUrlOpen', ({ url }) => {
    const target = parseDeepLink(url);
    if (target) cb.onDeepLink(target);
  });
  cleanups.push(() => {
    void urlPromise.then((h) => h.remove());
  });

  // Native Network Status
  void Network.getStatus()
    .then((s) => cb.onOnlineChange(s.connected))
    .catch(() => {});
  const netPromise = Network.addListener('networkStatusChange', (s) => {
    cb.onOnlineChange(s.connected);
  });
  cleanups.push(() => {
    void netPromise.then((h) => h.remove());
  });

  return () => cleanups.forEach((fn) => fn());
}

export interface LiveDeliveryNotificationPayload {
  orderId: string;
  title: string;
  body: string;
  progressPct: number;
  isDelivered: boolean;
}

export function isNativeAndroid(): boolean {
  return Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android';
}

/**
 * Updates the ongoing silent Android Notification Centre progress tracker (every ~5-6s during delivery).
 * On plain browsers, falls back safely without nagging permissions.
 */
export function updateLiveDeliveryNotification(payload: LiveDeliveryNotificationPayload): void {
  try {
    const bridge = (window as any)?.PrintKarrNative;
    if (bridge && typeof bridge.updateDeliveryNotification === 'function') {
      bridge.updateDeliveryNotification(
        payload.orderId,
        payload.title,
        payload.body,
        Math.max(0, Math.min(100, Math.round(payload.progressPct))),
        Boolean(payload.isDelivered)
      );
      return;
    }
    if (typeof Notification !== 'undefined' && Notification.permission === 'granted' && payload.isDelivered) {
      new Notification(payload.title, { body: payload.body, tag: `pk_${payload.orderId}` });
    }
  } catch {}
}
