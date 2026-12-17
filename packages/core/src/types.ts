export type Lang = 'en' | 'gu' | 'hinglish';

export type ShopStatus = 'open' | 'busy' | 'closed';

export type PrintColorMode = 'bw' | 'color' | 'mixed';
export type PrintSides = 'single' | 'double';
export type PaperType = '75gsm' | '100gsm' | 'glossy' | 'cardstock' | 'sticker';
export type BindingType = 'none' | 'staple' | 'spiral' | 'wiro' | 'hardcover';
export type DeliveryMode = 'address' | 'pickup';

export type OrderStatus =
  | 'CREATED'
  | 'PAYMENT_PENDING'
  | 'CONFIRMED'
  | 'PRINT_QUEUE'
  | 'PRINTING'
  | 'PRINTED'
  | 'READY_FOR_PICKUP'
  | 'RIDER_ASSIGNED'
  | 'OUT_FOR_DELIVERY'
  | 'DELIVERED'
  | 'CANCELLED'
  | 'PAYMENT_FAILED'
  | 'PRINT_FAILED'
  | 'DELIVERY_FAILED'
  | 'REFUNDED';

export interface PrintSlab {
  minSides: number;
  maxSides: number | null;
  bwRate: number;
  colorRate: number;
}

export interface DeliveryConfig {
  /** Whether delivery pricing has been confirmed & published from admin config */
  confirmed: boolean;
  /** Distance formula parameters managed in admin (never hardcoded in UI without server config) */
  baseFee: number | null;
  baseKm: number;
  perExtraKm: number | null;
  lateNightFee: number;
  lateNightStartMinuteIst: number; // e.g. 23*60 + 30 = 1410
  lateNightEndMinuteIst: number;   // e.g. 6*60 = 360
  pickupFee: number;
  /** Admin toggle: show free-delivery progress bar ONLY when enabled in admin */
  freeDeliveryEnabled: boolean;
  freeDeliveryThreshold: number;
}

export interface PricingConfig {
  slabs: PrintSlab[];
  paperExtraPerSide: Record<PaperType, number>;
  specialtyPerPage: Partial<Record<PaperType, number>>;
  bindingFees: Record<BindingType, number>;
  delivery: DeliveryConfig;
}

export interface ServerBanner {
  id: string;
  title: string;
  body: string;
  ctaLabel?: string;
  ctaHref?: string;
  active: boolean;
}

export interface ServerConfig {
  shopStatus: ShopStatus;
  etaText: string;
  hoursText: string;
  supportPhone: string;
  whatsappNumber: string;
  hubAddress: string;
  pricing: PricingConfig;
  banners: ServerBanner[];
  updatedAt: string;
}

export interface MultiCopyTier {
  minQty: number;
  unitPrice: number;
  label: string;
}

export interface CatalogProduct {
  id: string;
  slug: string;
  name: string;
  shortName: string;
  category: string;
  price: number;
  mrp: number;
  pages: string;
  binding: string;
  paper: string;
  image: string;
  languages: string[];
  multiCopyTiers?: MultiCopyTier[];
  isBundle?: boolean;
  isAddon?: boolean;
  inStock: boolean;
  description: string;
}

export interface CartFileItem {
  draftId: string;
  name: string;
  fileExt: string;
  pages: number;
  copies: number;
  printType: PrintColorMode;
  colorPages: number;
  colorPageList?: number[];
  sides: PrintSides;
  paper: PaperType;
  binding: BindingType;
}

export interface CartProductItem {
  id: string;
  slug: string;
  name: string;
  price: number;
  mrp: number;
  qty: number;
  language: string;
  image: string;
  multiCopyTiers?: MultiCopyTier[];
}

export interface CartState {
  files: CartFileItem[];
  products: CartProductItem[];
}

export interface UserProfile {
  id: string;
  name: string;
  phone?: string;
  email?: string;
  role: 'customer' | 'admin' | 'rider';
}

export interface AddressRecord {
  id?: string;
  label?: string;
  name: string;
  phone: string;
  street: string;
  landmark?: string;
  pin: string;
  area?: string;
  lat?: number;
  lng?: number;
}

export interface OrderRecord {
  id: string;
  document: string;
  status: OrderStatus;
  total: number;
  createdAt: string;
  deliveryMode: DeliveryMode;
  etaText?: string;
  pages?: number;
  copies?: number;
  printType?: PrintColorMode;
  binding?: BindingType;
  localityId?: string;
  km?: number;
  destLabel?: string;
  destLat?: number;
  destLng?: number;
  paymentMethod?: 'razorpay' | 'wallet' | 'cod';
}
