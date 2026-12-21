import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { initNativeBridge } from './native';
import {
  calculateCartEstimate,
  createApiClient,
  DEFAULT_CATEGORIES,
  DEFAULT_PRICING_CONFIG,
  getDictionary,
  READY_PRODUCTS,
  type CartFileItem,
  type CartProductItem,
  type CartState,
  type DeliveryMode,
  type Dictionary,
  type Lang,
  type OrderRecord,
  type ReadyProduct,
  type ServerConfig,
  type UserProfile,
} from '@printkarr/core';

export interface SavedAddress {
  name: string;
  phone: string;
  address: string;
  pin: string;
  locationId?: string;
}

export interface LocationState {
  id: string;
  label: string;
  km: number;
  zone: 'vapi' | 'daman';
  serviceable: boolean;
  lat?: number;
  lng?: number;
}

export interface UploadedDraft {
  draftId: string;
  name: string;
  fileExt: string;
  pages: number;
  sizeBytes: number;
  status: 'uploading' | 'ready' | 'failed';
  progress: number;
  error?: string;
  preset?: 'photo' | 'binding' | 'sticker';
  localPreviewUrl?: string;
}

import type { SpecialtySlug } from './screens/SpecialtyGuideScreen';

export type AppRoute =
  | { name: 'home' }
  | { name: 'shop'; category?: string }
  | { name: 'product'; slug: string }
  | { name: 'search'; q?: string }
  | { name: 'upload'; preset?: 'photo' | 'binding' | 'sticker' }
  | { name: 'settings'; draftId: string }
  | { name: 'guide'; slug: SpecialtySlug }
  | { name: 'cart' }
  | { name: 'orders' }
  | { name: 'track'; orderId: string }
  | { name: 'account' }
  | { name: 'help'; orderId?: string };

const KEYS = {
  cart: 'pk_app_cart_v2',
  loc: 'pk_app_loc_v2',
  user: 'pk_app_user_v2',
  address: 'pk_app_addr_v2',
  orders: 'pk_app_orders_v2',
  lang: 'pk_app_lang_v3',
  drafts: 'pk_app_drafts_v2',
  recentSearch: 'pk_app_recent_search_v2',
};

const DEFAULT_LOCATION: LocationState = {
  id: 'chala',
  label: 'Chala, Vapi',
  km: 1.0,
  zone: 'vapi',
  serviceable: true,
};

const FALLBACK_CONFIG: ServerConfig = {
  shopStatus: 'open',
  etaText: '30–45 min in Vapi',
  hoursText: '8:00 AM – 10:00 PM',
  supportPhone: '+91 90167 03180',
  whatsappNumber: '919016703180',
  hubAddress: 'Sarjan Residency, near Saga Casa, Chala, Vapi 396191',
  pricing: DEFAULT_PRICING_CONFIG,
  banners: [],
  updatedAt: '',
};

function loadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function saveJson(key: string, val: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(val));
  } catch {}
}

export interface ToastMsg {
  id: number;
  text: string;
  tone: 'info' | 'success' | 'error';
}

export type NavDirection = 'push' | 'pop' | 'tab';

interface AppContextValue {
  route: AppRoute;
  navDir: NavDirection;
  navKey: number;
  navigate: (next: AppRoute, dir?: NavDirection) => void;
  goBack: () => void;
  lang: Lang;
  setLang: (l: Lang) => void;
  t: Dictionary;
  online: boolean;
  config: ServerConfig;
  products: ReadonlyArray<ReadyProduct>;
  categories: typeof DEFAULT_CATEGORIES;
  apiBaseUrl: string;
  api: ReturnType<typeof createApiClient>;
  location: LocationState;
  setLocation: (loc: LocationState) => void;
  locSheetOpen: boolean;
  setLocSheetOpen: (open: boolean) => void;
  ratesSheetOpen: boolean;
  setRatesSheetOpen: (open: boolean) => void;
  shopSearchQuery: string;
  setShopSearchQuery: (q: string) => void;
  user: UserProfile | null;
  setUser: (u: UserProfile | null) => void;
  savedAddress: SavedAddress | null;
  setSavedAddress: (addr: SavedAddress | null) => void;
  drafts: UploadedDraft[];
  upsertDraft: (d: UploadedDraft) => void;
  removeDraft: (draftId: string) => void;
  cart: CartState;
  deliveryMode: DeliveryMode;
  setDeliveryMode: (m: DeliveryMode) => void;
  addProduct: (p: ReadyProduct, delta?: number, language?: string) => void;
  setProductQty: (productId: string, qty: number, language?: string) => void;
  getProductQty: (productId: string) => number;
  addOrUpdateFile: (f: CartFileItem) => void;
  removeFile: (draftId: string) => void;
  updateFileCopies: (draftId: string, delta: number) => void;
  clearCart: () => void;
  cartDropKey: number;
  cartEstimate: ReturnType<typeof calculateCartEstimate>;
  cartItemCount: number;
  orders: OrderRecord[];
  recordOrder: (o: OrderRecord, opts?: { justConfirmed?: boolean }) => void;
  updateOrderStatus: (orderId: string, status: OrderRecord['status']) => void;
  justConfirmedOrderId: string | null;
  clearJustConfirmed: () => void;
  recentSearches: string[];
  addRecentSearch: (q: string) => void;
  incomingSharedFile: File | null;
  consumeSharedFile: () => void;
  toast: ToastMsg | null;
  showToast: (text: string, tone?: ToastMsg['tone']) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const apiBaseUrl = (import.meta as any).env?.VITE_API_BASE_URL || '';
  const api = useMemo(() => createApiClient({ baseUrl: apiBaseUrl }), [apiBaseUrl]);

  const [history, setHistory] = useState<AppRoute[]>([{ name: 'home' }]);
  const [navDir, setNavDir] = useState<NavDirection>('tab');
  const [navKey, setNavKey] = useState(1);
  const route = history[history.length - 1];

  const [lang, setLangState] = useState<Lang>(() => loadJson<Lang>(KEYS.lang, 'en'));
  const t = useMemo(() => getDictionary(lang), [lang]);
  const [online, setOnline] = useState<boolean>(() => (typeof navigator !== 'undefined' ? navigator.onLine : true));
  const [config, setConfig] = useState<ServerConfig>(FALLBACK_CONFIG);
  const [location, setLocationState] = useState<LocationState>(() => loadJson(KEYS.loc, DEFAULT_LOCATION));
  const [locSheetOpen, setLocSheetOpen] = useState(false);
  const [ratesSheetOpen, setRatesSheetOpen] = useState(false);
  const [shopSearchQuery, setShopSearchQuery] = useState('');
  const [user, setUserState] = useState<UserProfile | null>(() => loadJson<UserProfile | null>(KEYS.user, null));
  const [savedAddress, setSavedAddressState] = useState<SavedAddress | null>(() =>
    loadJson<SavedAddress | null>(KEYS.address, null)
  );
  const [drafts, setDrafts] = useState<UploadedDraft[]>(() => loadJson<UploadedDraft[]>(KEYS.drafts, []));
  const [cart, setCart] = useState<CartState>(() => loadJson<CartState>(KEYS.cart, { files: [], products: [] }));
  const [deliveryMode, setDeliveryMode] = useState<DeliveryMode>('address');
  const [orders, setOrders] = useState<OrderRecord[]>(() => loadJson<OrderRecord[]>(KEYS.orders, []));
  const [recentSearches, setRecentSearches] = useState<string[]>(() => loadJson<string[]>(KEYS.recentSearch, []));
  const [toast, setToast] = useState<ToastMsg | null>(null);
  const [cartDropKey, setCartDropKey] = useState(0);
  const [justConfirmedOrderId, setJustConfirmedOrderId] = useState<string | null>(null);
  const [incomingSharedFile, setIncomingSharedFile] = useState<File | null>(null);
  const historyRef = useRef<AppRoute[]>(history);
  historyRef.current = history;

  const consumeSharedFile = useCallback(() => setIncomingSharedFile(null), []);
  const clearJustConfirmed = useCallback(() => setJustConfirmedOrderId(null), []);

  const showToast = useCallback((text: string, tone: ToastMsg['tone'] = 'info') => {
    const id = Date.now();
    setToast({ id, text, tone });
    setTimeout(() => {
      setToast((cur) => (cur?.id === id ? null : cur));
    }, 3000);
  }, []);

  const TAB_ROUTES = new Set<AppRoute['name']>(['home', 'shop', 'upload', 'orders', 'account']);

  const navigate = useCallback((next: AppRoute, dir?: NavDirection) => {
    setNavDir(dir || (TAB_ROUTES.has(next.name) ? 'tab' : 'push'));
    setNavKey((k) => k + 1);
    setHistory((prev) => [...prev.slice(-15), next]);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const goBack = useCallback(() => {
    setNavDir('pop');
    setNavKey((k) => k + 1);
    setHistory((prev) => (prev.length > 1 ? prev.slice(0, -1) : [{ name: 'home' }]));
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const setLang = useCallback((next: Lang) => {
    setLangState(next);
    saveJson(KEYS.lang, next);
    document.documentElement.lang = next === 'gu' ? 'gu-IN' : 'en-IN';
  }, []);

  const setLocation = useCallback((loc: LocationState) => {
    setLocationState(loc);
    saveJson(KEYS.loc, loc);
  }, []);

  const setSavedAddress = useCallback((addr: SavedAddress | null) => {
    setSavedAddressState(addr);
    saveJson(KEYS.address, addr);
  }, []);

  const setUser = useCallback((u: UserProfile | null) => {
    setUserState(u);
    saveJson(KEYS.user, u);
    if (u) {
      setSavedAddressState((prev) => {
        const merged: SavedAddress = {
          name: prev?.name || u.name || '',
          phone: prev?.phone || u.phone || '',
          address: prev?.address || '',
          pin: prev?.pin || '396191',
          locationId: prev?.locationId,
        };
        saveJson(KEYS.address, merged);
        return merged;
      });
    }
  }, []);

  // Online / Offline listeners + Capacitor Android native bridge (Back button, Deep links, Share-PDF intent)
  useEffect(() => {
    const onOnline = () => setOnline(true);
    const onOffline = () => setOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);

    const stopNative = initNativeBridge({
      onBack: () => {
        if (historyRef.current.length > 1) {
          goBack();
          return true;
        }
        return false;
      },
      onOnlineChange: (isOnline) => setOnline(isOnline),
      onDeepLink: (nextRoute) => navigate(nextRoute, 'push'),
      onSharedFile: (file) => {
        setIncomingSharedFile(file);
        navigate({ name: 'upload' }, 'push');
        showToast(`Received ${file.name}`, 'success');
      },
    });

    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
      stopNative();
    };
  }, [goBack, navigate, showToast]);

  // Load live server config from /api/config (prices, delivery toggles, banners, shop status)
  useEffect(() => {
    let active = true;
    api
      .getConfig()
      .then((cfg) => {
        if (active && cfg && cfg.pricing) setConfig(cfg);
      })
      .catch(() => {
        // Offline or local Vite dev without Worker proxy: keeps unconfirmed delivery fallback safely
      });
    return () => {
      active = false;
    };
  }, [api]);

  // Persist cart & drafts across login, refresh, and Capacitor APK restart
  useEffect(() => saveJson(KEYS.cart, cart), [cart]);
  useEffect(() => saveJson(KEYS.drafts, drafts.map((d) => ({ ...d, localPreviewUrl: undefined }))), [drafts]);
  useEffect(() => saveJson(KEYS.orders, orders), [orders]);

  const upsertDraft = useCallback((draft: UploadedDraft) => {
    setDrafts((prev) => {
      const idx = prev.findIndex((d) => d.draftId === draft.draftId);
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = draft;
        return copy;
      }
      return [draft, ...prev];
    });
  }, []);

  const removeDraft = useCallback((draftId: string) => {
    setDrafts((prev) => prev.filter((d) => d.draftId !== draftId));
  }, []);

  const addProduct = useCallback((p: ReadyProduct, delta = 1, language?: string) => {
    const langChoice = language || p.languages[0] || 'English';
    if (delta > 0) setCartDropKey((k) => k + 1);
    setCart((prev) => {
      const idx = prev.products.findIndex((x) => x.id === p.id && x.language === langChoice);
      const nextProducts = [...prev.products];
      if (idx >= 0) {
        const nextQty = Math.max(0, nextProducts[idx].qty + delta);
        if (nextQty <= 0) nextProducts.splice(idx, 1);
        else nextProducts[idx] = { ...nextProducts[idx], qty: nextQty };
      } else if (delta > 0) {
        const item: CartProductItem = {
          id: p.id,
          slug: p.slug,
          name: p.name,
          price: p.price,
          mrp: p.mrp,
          qty: delta,
          language: langChoice,
          image: p.image,
          multiCopyTiers: p.multiCopyTiers,
        };
        nextProducts.push(item);
      }
      return { ...prev, products: nextProducts };
    });
  }, []);

  const setProductQty = useCallback((productId: string, qty: number, language?: string) => {
    setCart((prev) => {
      const nextProducts = prev.products
        .map((x) =>
          x.id === productId && (!language || x.language === language) ? { ...x, qty: Math.max(0, Math.floor(qty)) } : x
        )
        .filter((x) => x.qty > 0);
      return { ...prev, products: nextProducts };
    });
  }, []);

  const getProductQty = useCallback(
    (productId: string) => cart.products.filter((x) => x.id === productId).reduce((s, x) => s + x.qty, 0),
    [cart.products]
  );

  const addOrUpdateFile = useCallback((file: CartFileItem) => {
    setCartDropKey((k) => k + 1);
    setCart((prev) => {
      const idx = prev.files.findIndex((f) => f.draftId === file.draftId);
      const nextFiles = [...prev.files];
      if (idx >= 0) nextFiles[idx] = file;
      else nextFiles.push(file);
      return { ...prev, files: nextFiles };
    });
  }, []);

  const removeFile = useCallback((draftId: string) => {
    setCart((prev) => ({ ...prev, files: prev.files.filter((f) => f.draftId !== draftId) }));
  }, []);

  const updateFileCopies = useCallback((draftId: string, delta: number) => {
    setCart((prev) => ({
      ...prev,
      files: prev.files.map((f) =>
        f.draftId === draftId ? { ...f, copies: Math.max(1, Math.min(200, f.copies + delta)) } : f
      ),
    }));
  }, []);

  const clearCart = useCallback(() => {
    setCart({ files: [], products: [] });
  }, []);

  const recordOrder = useCallback((order: OrderRecord, opts?: { justConfirmed?: boolean }) => {
    setOrders((prev) => [order, ...prev.filter((o) => o.id !== order.id)].slice(0, 30));
    if (opts?.justConfirmed) setJustConfirmedOrderId(order.id);
  }, []);

  const updateOrderStatus = useCallback((orderId: string, status: OrderRecord['status']) => {
    setOrders((prev) => prev.map((o) => (o.id === orderId ? { ...o, status } : o)));
  }, []);

  const addRecentSearch = useCallback((term: string) => {
    const clean = term.trim().slice(0, 48);
    if (!clean) return;
    setRecentSearches((prev) => {
      const next = [clean, ...prev.filter((x) => x.toLowerCase() !== clean.toLowerCase())].slice(0, 6);
      saveJson(KEYS.recentSearch, next);
      return next;
    });
  }, []);

  const cartEstimate = useMemo(
    () =>
      calculateCartEstimate({
        cart,
        config: config.pricing,
        deliveryMode,
        distanceKm: location.km,
      }),
    [cart, config.pricing, deliveryMode, location.km]
  );

  const cartItemCount = useMemo(
    () => cart.files.length + cart.products.reduce((s, p) => s + p.qty, 0),
    [cart]
  );

  const value: AppContextValue = {
    route,
    navDir,
    navKey,
    navigate,
    goBack,
    lang,
    setLang,
    t,
    online,
    config,
    products: READY_PRODUCTS,
    categories: DEFAULT_CATEGORIES,
    apiBaseUrl,
    api,
    location,
    setLocation,
    locSheetOpen,
    setLocSheetOpen,
    ratesSheetOpen,
    setRatesSheetOpen,
    shopSearchQuery,
    setShopSearchQuery,
    user,
    setUser,
    savedAddress,
    setSavedAddress,
    drafts,
    upsertDraft,
    removeDraft,
    cart,
    deliveryMode,
    setDeliveryMode,
    addProduct,
    setProductQty,
    getProductQty,
    addOrUpdateFile,
    removeFile,
    updateFileCopies,
    clearCart,
    cartDropKey,
    cartEstimate,
    cartItemCount,
    orders,
    recordOrder,
    updateOrderStatus,
    justConfirmedOrderId,
    clearJustConfirmed,
    recentSearches,
    addRecentSearch,
    incomingSharedFile,
    consumeSharedFile,
    toast,
    showToast,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
