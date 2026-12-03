import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { AppState, Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import * as Notifications from 'expo-notifications';

export const DEFAULT_API_BASE = 'https://printkarr.in';
const SESSION_KEY = 'pk_partner_session_v1';
const BASE_URL_KEY = 'pk_partner_api_base_v1';

export type MobileRole = 'admin' | 'shop_owner' | 'rider';

export interface MobileSession {
  token: string;
  role: MobileRole;
  profile: {
    role: MobileRole;
    userId?: string;
    shopId?: string;
    slug?: string;
    name: string;
    email?: string;
    phone?: string;
  };
  apiBase: string;
}

export interface MobileOrder {
  id: string;
  shopId?: string | null;
  shopName?: string;
  tokenNumber?: string | null;
  document: string;
  fileExt?: string;
  pages: number;
  copies: number;
  printType: string;
  sides?: string;
  paperGsm?: string;
  binding?: string;
  jobMode?: string;
  priority?: number;
  addons?: Array<{ id: string; label: string; price: number }>;
  addonsFee?: number;
  deliveryMode?: string;
  deliveryZone?: string;
  customerName: string;
  customerPhone: string;
  customerAddress?: string;
  customerArea?: string;
  customerPin?: string;
  notes?: string;
  total: number;
  status: string;
  paymentStatus: string;
  paymentMethod: string;
  printError?: string | null;
  awaitingVerification?: boolean;
  riderId?: string | null;
  riderLat?: number | null;
  riderLng?: number | null;
  riderUpdatedAt?: string | null;
  createdAt: string;
}

export interface ShopLeadItem {
  id: string;
  owner_name: string;
  shop_name: string;
  phone: string;
  city: string;
  daily_volume?: string | null;
  source?: string;
  status: string;
  notes?: string | null;
  created_at: string;
}

export interface ShopSummary {
  id: string;
  slug: string;
  name: string;
  owner_name: string;
  phone: string;
  area: string;
  plan?: string;
  auto_print?: number | boolean;
  agentOnline?: boolean;
  entitlements?: {
    plan: string;
    planLabel: string;
    isActive: boolean;
    isTrial: boolean;
    daysLeft: number;
    canAutoPrint: boolean;
    canPrintPasses: boolean;
  };
}

export interface PrintPassItem {
  id: string;
  customer_name: string;
  phone: string;
  bw_credits: number;
  color_credits: number;
  total_paid: number;
}

export interface HisaabBucket {
  orders: number;
  bwPages: number;
  colorPages: number;
  totalRevenue: number;
  cashPaid: number;
  upiPaid: number;
  unpaidCash: number;
  addonsRevenue: number;
  passSales: number;
}

export interface FeedPayload {
  ok: boolean;
  role: MobileRole;
  serverTime: string;
  latestOrderId: string | null;
  stats: Record<string, number>;
  orders: MobileOrder[];
  leads?: ShopLeadItem[];
  shops?: ShopSummary[];
  riders?: Array<{ id: string; name: string; phone?: string; email?: string; role?: string }>;
  shop?: ShopSummary;
  entitlements?: ShopSummary['entitlements'];
  agentOnline?: boolean;
  pausedOrderId?: string | null;
  pausedReason?: string | null;
  hisaab?: { todayDate: string; today: HisaabBucket; last7Days: HisaabBucket };
  passes?: PrintPassItem[];
}

export async function loadSavedBaseUrl(): Promise<string> {
  try {
    const saved = await SecureStore.getItemAsync(BASE_URL_KEY);
    return saved && saved.startsWith('http') ? saved.replace(/\/$/, '') : DEFAULT_API_BASE;
  } catch {
    return DEFAULT_API_BASE;
  }
}

export async function loginMobile(input: {
  apiBase?: string;
  mode: 'shop' | 'admin' | 'rider';
  slug?: string;
  pin?: string;
  email?: string;
  password?: string;
}): Promise<MobileSession> {
  const apiBase = (input.apiBase || DEFAULT_API_BASE).trim().replace(/\/$/, '');
  const res = await fetch(`${apiBase}/api/mobile/auth`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.ok || !data.token) {
    throw new Error(data.error || 'Sign-in failed. Check credentials and internet connection.');
  }
  const session: MobileSession = {
    token: data.token,
    role: data.role,
    profile: data.profile,
    apiBase,
  };
  await SecureStore.setItemAsync(SESSION_KEY, JSON.stringify(session));
  await SecureStore.setItemAsync(BASE_URL_KEY, apiBase);
  return session;
}

export async function registerAndroidNotificationChannel(): Promise<void> {
  if (Platform.OS !== 'android') return;
  try {
    await Notifications.setNotificationChannelAsync('printkarr_orders_urgent', {
      name: 'Urgent Print Orders',
      importance: Notifications.AndroidImportance.MAX,
      sound: 'order_ring.wav',
      vibrationPattern: [0, 350, 200, 350, 200, 500],
      enableLights: true,
      lightColor: '#D44819',
      lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
    });
  } catch {}
}

// Gracefully attempts native FCM device token registration if Firebase is later configured in the APK.
export async function tryRegisterPushToken(session: MobileSession): Promise<void> {
  try {
    await registerAndroidNotificationChannel();
    const { status: existing } = await Notifications.getPermissionsAsync();
    let finalStatus = existing;
    if (existing !== 'granted') {
      const req = await Notifications.requestPermissionsAsync();
      finalStatus = req.status;
    }
    if (finalStatus !== 'granted') return;

    const devicePush = await Notifications.getDevicePushTokenAsync().catch(() => null);
    const fcmToken = typeof devicePush?.data === 'string' ? devicePush.data : '';
    if (!fcmToken || fcmToken.length < 16) return;

    await fetch(`${session.apiBase}/api/mobile/push-token`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${session.token}`,
      },
      body: JSON.stringify({
        fcmToken,
        platform: Platform.OS,
        deviceName: `${Platform.OS}-partner`,
      }),
    });
  } catch {
    // Safe no-op before google-services.json is added
  }
}

export function getMobileFileUrl(session: MobileSession, orderId: string): string {
  return `${session.apiBase}/api/mobile/file/${encodeURIComponent(orderId)}?token=${encodeURIComponent(session.token)}`;
}

interface SessionContextValue {
  session: MobileSession | null;
  ready: boolean;
  setSession: (next: MobileSession | null) => Promise<void>;
  signOut: () => Promise<void>;
}

const SessionContext = createContext<SessionContextValue>({
  session: null,
  ready: false,
  setSession: async () => {},
  signOut: async () => {},
});

export function SessionProvider({ children }: { children: React.ReactNode }) {
  const [session, setSessionState] = useState<MobileSession | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const raw = await SecureStore.getItemAsync(SESSION_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as MobileSession;
          if (parsed?.token && parsed?.role) {
            setSessionState(parsed);
            tryRegisterPushToken(parsed);
          }
        }
      } catch {
      } finally {
        setReady(true);
      }
    })();
  }, []);

  const setSession = useCallback(async (next: MobileSession | null) => {
    setSessionState(next);
    if (next) {
      await SecureStore.setItemAsync(SESSION_KEY, JSON.stringify(next));
      tryRegisterPushToken(next);
    } else {
      await SecureStore.deleteItemAsync(SESSION_KEY);
    }
  }, []);

  const signOut = useCallback(async () => {
    setSessionState(null);
    await SecureStore.deleteItemAsync(SESSION_KEY);
  }, []);

  return React.createElement(
    SessionContext.Provider,
    { value: { session, ready, setSession, signOut } },
    children
  );
}

export function useSession() {
  return useContext(SessionContext);
}

export function useLiveFeed(intervalMs = 5000) {
  const { session, signOut } = useSession();
  const [data, setData] = useState<FeedPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [incomingOrder, setIncomingOrder] = useState<MobileOrder | null>(null);

  const seenIdsRef = useRef<Set<string>>(new Set());
  const initializedRef = useRef(false);

  const fetchNow = useCallback(
    async (isManual = false) => {
      if (!session) return;
      if (isManual) setRefreshing(true);
      try {
        const res = await fetch(`${session.apiBase}/api/mobile/feed`, {
          headers: { Authorization: `Bearer ${session.token}` },
        });
        if (res.status === 401) {
          await signOut();
          return;
        }
        const json = (await res.json()) as FeedPayload & { error?: string };
        if (!res.ok || !json.ok) {
          throw new Error(json.error || 'Could not refresh live feed.');
        }

        const orders = json.orders || [];
        if (!initializedRef.current) {
          for (const o of orders) seenIdsRef.current.add(o.id);
          initializedRef.current = true;
        } else {
          const brandNew = orders.find(
            (o) =>
              !seenIdsRef.current.has(o.id) &&
              ['CONFIRMED', 'PRINT_QUEUE', 'CREATED', 'RIDER_ASSIGNED'].includes(o.status)
          );
          for (const o of orders) seenIdsRef.current.add(o.id);
          if (brandNew) {
            setIncomingOrder(brandNew);
            // Also post a local high-priority notification so it logs in Android shade
            Notifications.scheduleNotificationAsync({
              content: {
                title: `New Print Order · ${brandNew.tokenNumber || brandNew.id}`,
                body: `${brandNew.customerName} · ${brandNew.pages}p × ${brandNew.copies} · ₹${Math.round(brandNew.total)}`,
                sound: 'order_ring.wav',
              },
              trigger: null,
            }).catch(() => {});
          }
        }

        setData(json);
        setError(null);
      } catch (e: any) {
        setError(e?.message || 'Offline — retrying automatically');
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [session, signOut]
  );

  useEffect(() => {
    initializedRef.current = false;
    seenIdsRef.current.clear();
    setLoading(true);
    fetchNow();
    const timer = setInterval(() => fetchNow(false), intervalMs);
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') fetchNow(false);
    });
    return () => {
      clearInterval(timer);
      sub.remove();
    };
  }, [fetchNow, intervalMs]);

  const mutate = useCallback(
    async (payload: Record<string, unknown>) => {
      if (!session) throw new Error('Not signed in');
      const res = await fetch(`${session.apiBase}/api/mobile/feed`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.token}`,
        },
        body: JSON.stringify(payload),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.ok) {
        throw new Error(json.error || 'Action failed');
      }
      await fetchNow(false);
      return json;
    },
    [session, fetchNow]
  );

  const triggerTestAlert = useCallback(() => {
    const sample = data?.orders?.[0] || {
      id: 'PK-DEMO1234',
      tokenNumber: 'A-12',
      document: 'Semester-Project-Report.pdf',
      pages: 18,
      copies: 1,
      printType: 'bw',
      customerName: 'Test Order Alert',
      customerPhone: '9016703180',
      total: 36,
      status: 'CONFIRMED',
      paymentStatus: 'paid',
      paymentMethod: 'upi',
      createdAt: new Date().toISOString(),
    };
    setIncomingOrder(sample);
  }, [data]);

  return {
    data,
    loading,
    refreshing,
    error,
    refresh: () => fetchNow(true),
    mutate,
    incomingOrder,
    dismissIncoming: () => setIncomingOrder(null),
    triggerTestAlert,
  };
}
