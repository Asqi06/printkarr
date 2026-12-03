import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { AppState } from 'react-native';
import * as SecureStore from 'expo-secure-store';

export const API_BASE = 'https://printkarr.in';
const PROFILE_KEY = 'pk_customer_profile_v2';

export interface LocalityItem {
  id: string;
  name: string;
  zone: 'vapi' | 'daman';
  approxKm: number;
}

export const FALLBACK_LOCALITIES: LocalityItem[] = [
  { id: 'chala', name: 'Chala / Saga Casa / Sarjan Residency', zone: 'vapi', approxKm: 1.0 },
  { id: 'rofel', name: 'ROFEL Campus / Namdha / Hostels', zone: 'vapi', approxKm: 2.2 },
  { id: 'gunjan', name: 'Gunjan / Koparli Road / Galaxy High St', zone: 'vapi', approxKm: 2.8 },
  { id: 'station', name: 'Vapi Railway Station / Bazar', zone: 'vapi', approxKm: 3.6 },
  { id: 'gidc_ph1_2', name: 'GIDC Phase 1 & 2 / VIA Club', zone: 'vapi', approxKm: 4.5 },
  { id: 'morarji', name: 'Morarji Circle / NH-48 / CM Circle', zone: 'vapi', approxKm: 5.2 },
  { id: 'chanod', name: 'Chanod Colony / Dungra Road', zone: 'vapi', approxKm: 6.2 },
  { id: 'salvav', name: 'Salvav / GIDC 4th Phase', zone: 'vapi', approxKm: 7.5 },
  { id: 'daman_kachigam', name: 'Daman - Kachigam / Dabhel', zone: 'daman', approxKm: 7.8 },
  { id: 'daman_nani', name: 'Daman - Nani Daman / Seaface', zone: 'daman', approxKm: 11.5 },
  { id: 'daman_moti', name: 'Daman - Moti Daman / Fort', zone: 'daman', approxKm: 14.0 },
];

export const BINDING_FEES: Record<string, number> = {
  none: 0,
  staple: 5,
  spiral: 30,
  wiro: 45,
  hardcover: 120,
};

export interface CustomerProfile {
  name: string;
  phone: string;
  locality: string;
  address: string;
  pin: string;
  lastOrderId?: string;
  onboarded?: boolean;
}

export interface CustomerOrder {
  id: string;
  tokenNumber?: string | null;
  shopName: string;
  document: string;
  pages: number;
  copies: number;
  printType: string;
  sides: string;
  paperGsm: string;
  binding: string;
  deliveryMode: string;
  deliveryZone: string;
  customerName: string;
  customerPhone: string;
  customerAddress: string;
  customerArea: string;
  customerPin: string;
  total: number;
  status: string;
  paymentStatus: string;
  paymentMethod: string;
  riderLat: number | null;
  riderLng: number | null;
  riderUpdatedAt: string | null;
  createdAt: string;
}

export interface UploadedDraft {
  draftId: string;
  guestToken: string;
  document: string;
  pages: number;
  fileType: 'pdf' | 'image';
  fileExt: string;
  jobMode: 'document' | 'id_card' | 'passport';
}

export interface PrintPreset {
  mode: 'document' | 'id_card' | 'passport';
  printType?: 'bw' | 'color' | 'mixed';
  paperGsm?: '75gsm' | '100gsm';
  binding?: 'none' | 'staple' | 'spiral' | 'wiro' | 'hardcover';
  passportCount?: number;
  ts: number;
}

export function estimateCustomerQuote(input: {
  pages: number;
  copies: number;
  printType: 'bw' | 'color' | 'mixed';
  colorPageEstimate?: number;
  paperGsm: '75gsm' | '100gsm';
  binding: string;
  deliveryMode: 'address' | 'express' | 'pickup';
  locality: LocalityItem;
}) {
  const safePages = Math.max(1, Math.floor(input.pages || 1));
  const copies = Math.max(1, Math.min(500, Math.floor(input.copies || 1)));
  let colorPages = 0;
  let bwPages = safePages;

  if (input.printType === 'color') {
    colorPages = safePages;
    bwPages = 0;
  } else if (input.printType === 'mixed') {
    colorPages = Math.min(safePages, Math.max(0, input.colorPageEstimate || 1));
    bwPages = Math.max(0, safePages - colorPages);
  }

  const totalSides = (bwPages + colorPages) * copies;
  let bwRate = 3.0;
  let colorRate = 6.0;
  if (totalSides >= 500) {
    bwRate = 1.5;
    colorRate = 3.2;
  } else if (totalSides >= 200) {
    bwRate = 1.9;
    colorRate = 3.8;
  } else if (totalSides >= 100) {
    bwRate = 2.2;
    colorRate = 4.5;
  } else if (totalSides >= 50) {
    bwRate = 2.5;
    colorRate = 5.0;
  }

  const printCost = bwPages * copies * bwRate + colorPages * copies * colorRate;
  const paperAdd = input.paperGsm === '100gsm' ? safePages * copies * 0.5 : 0;
  const bindingFee = (BINDING_FEES[input.binding] || 0) * copies;

  let deliveryFee = 0;
  if (input.deliveryMode !== 'pickup') {
    const extraKm = Math.max(0, (input.locality?.approxKm || 3.5) - 2.0);
    deliveryFee = 20 + Math.round(extraKm * 6) + (input.deliveryMode === 'express' ? 25 : 0);
  }

  const subtotal = Math.round((printCost + paperAdd + bindingFee) * 100) / 100;
  const total = Math.round((subtotal + deliveryFee) * 100) / 100;

  return { bwRate, colorRate, subtotal, deliveryFee, total };
}

export async function uploadCustomerFiles(formData: FormData): Promise<UploadedDraft> {
  const res = await fetch(`${API_BASE}/api/mobile/customer/upload`, {
    method: 'POST',
    body: formData,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.ok) {
    throw new Error(data.error || 'Upload failed. Check file format (PDF/JPG/PNG, max 20 MB).');
  }
  return data as UploadedDraft;
}

export async function createCustomerOrder(payload: Record<string, unknown>): Promise<{
  ok: boolean;
  mode: 'cod' | 'razorpay';
  orderId: string;
  splitOrderId?: string;
  razorpayOrderId?: string;
  keyId?: string;
  amountPaise?: number;
  total?: number;
}> {
  const res = await fetch(`${API_BASE}/api/order/create`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.ok) {
    throw new Error(data.error || 'Could not place order. Please verify your details.');
  }
  return data;
}

export async function fetchCustomerOrders(query: string): Promise<CustomerOrder[]> {
  const q = query.trim();
  if (!q) return [];
  const res = await fetch(`${API_BASE}/api/mobile/customer/orders?q=${encodeURIComponent(q)}`);
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.ok) return [];
  return (data.orders || []) as CustomerOrder[];
}

interface CustomerContextValue {
  ready: boolean;
  profile: CustomerProfile;
  saveProfile: (patch: Partial<CustomerProfile>) => Promise<void>;
  resetProfile: () => Promise<void>;
  localities: LocalityItem[];
  orders: CustomerOrder[];
  refreshOrders: () => Promise<void>;
  draft: UploadedDraft | null;
  setDraft: (d: UploadedDraft | null) => void;
  preset: PrintPreset | null;
  applyPreset: (p: Omit<PrintPreset, 'ts'>) => void;
}

const DEFAULT_PROFILE: CustomerProfile = {
  name: '',
  phone: '',
  locality: 'chala',
  address: '',
  pin: '396191',
  onboarded: false,
};

const CustomerContext = createContext<CustomerContextValue>({
  ready: false,
  profile: DEFAULT_PROFILE,
  saveProfile: async () => {},
  resetProfile: async () => {},
  localities: FALLBACK_LOCALITIES,
  orders: [],
  refreshOrders: async () => {},
  draft: null,
  setDraft: () => {},
  preset: null,
  applyPreset: () => {},
});

export function CustomerProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [profile, setProfile] = useState<CustomerProfile>(DEFAULT_PROFILE);
  const [localities, setLocalities] = useState<LocalityItem[]>(FALLBACK_LOCALITIES);
  const [orders, setOrders] = useState<CustomerOrder[]>([]);
  const [draft, setDraft] = useState<UploadedDraft | null>(null);
  const [preset, setPreset] = useState<PrintPreset | null>(null);

  useEffect(() => {
    SecureStore.getItemAsync(PROFILE_KEY)
      .then((raw) => {
        if (raw) {
          const parsed = JSON.parse(raw);
          setProfile((prev) => ({ ...prev, ...parsed }));
        }
      })
      .catch(() => {})
      .finally(() => setReady(true));

    fetch(`${API_BASE}/api/mobile/customer/bootstrap`)
      .then((r) => r.json())
      .then((data) => {
        if (data?.ok && Array.isArray(data.localities) && data.localities.length > 0) {
          setLocalities(data.localities);
        }
      })
      .catch(() => {});
  }, []);

  const saveProfile = useCallback(async (patch: Partial<CustomerProfile>) => {
    setProfile((prev) => {
      const next = { ...prev, ...patch };
      SecureStore.setItemAsync(PROFILE_KEY, JSON.stringify(next)).catch(() => {});
      return next;
    });
  }, []);

  const resetProfile = useCallback(async () => {
    setProfile(DEFAULT_PROFILE);
    setOrders([]);
    setDraft(null);
    await SecureStore.deleteItemAsync(PROFILE_KEY).catch(() => {});
  }, []);

  const applyPreset = useCallback((p: Omit<PrintPreset, 'ts'>) => {
    setPreset({ ...p, ts: Date.now() });
  }, []);

  const refreshOrders = useCallback(async () => {
    const query =
      profile.phone.replace(/\D/g, '').length >= 10
        ? profile.phone
        : profile.lastOrderId || '';
    if (!query) return;
    const list = await fetchCustomerOrders(query);
    setOrders(list);
  }, [profile.phone, profile.lastOrderId]);

  useEffect(() => {
    refreshOrders();
    const timer = setInterval(refreshOrders, 6000);
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active') refreshOrders();
    });
    return () => {
      clearInterval(timer);
      sub.remove();
    };
  }, [refreshOrders]);

  return React.createElement(
    CustomerContext.Provider,
    {
      value: {
        ready,
        profile,
        saveProfile,
        resetProfile,
        localities,
        orders,
        refreshOrders,
        draft,
        setDraft,
        preset,
        applyPreset,
      },
    },
    children
  );
}

export function useCustomer() {
  return useContext(CustomerContext);
}
