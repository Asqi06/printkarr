import type { BindingType, DeliveryMode, OrderStatus, PrintColorMode, ShopStatus } from './types';

export interface LatLng {
  lat: number;
  lng: number;
}

export const HUB_COORDS: LatLng & { label: string } = {
  lat: 20.3872,
  lng: 72.8885,
  label: 'PrintKarr Chala Desk, Vapi',
};

/**
 * Representative real GPS coordinates for Vapi & Daman localities served from Chala Hub.
 */
export const LOCALITY_COORDS: Record<string, LatLng & { label: string }> = {
  pickup: { lat: 20.3872, lng: 72.8885, label: 'Chala Hub Self-Pickup' },
  chala: { lat: 20.3886, lng: 72.8938, label: 'Chala / Sarjan Residency' },
  rofel: { lat: 20.3992, lng: 72.8975, label: 'ROFEL / Namdha Hostels' },
  gunjan: { lat: 20.3712, lng: 72.9056, label: 'Gunjan / Koparli Road' },
  station: { lat: 20.3736, lng: 72.9098, label: 'Vapi Railway Station / Bazar' },
  gidc: { lat: 20.3621, lng: 72.9278, label: 'GIDC Phase 1–3 / VIA' },
  chanod: { lat: 20.3515, lng: 72.9364, label: 'Chanod Colony / Dungra' },
  daman_nani: { lat: 20.4152, lng: 72.8322, label: 'Nani Daman / Kachigam' },
  daman_moti: { lat: 20.3974, lng: 72.8328, label: 'Moti Daman / Fort' },
};

const BINDING_MINUTES: Record<BindingType, number> = {
  none: 0,
  staple: 1,
  spiral: 4,
  wiro: 6,
  hardcover: 10,
};

/**
 * Great-circle Haversine distance in km between two GPS points.
 */
export function haversineKm(a: LatLng, b: LatLng): number {
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const sinLat = Math.sin(dLat / 2);
  const sinLng = Math.sin(dLng / 2);
  const h =
    sinLat * sinLat +
    Math.cos((a.lat * Math.PI) / 180) * Math.cos((b.lat * Math.PI) / 180) * sinLng * sinLng;
  return Math.round(R * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h)) * 100) / 100;
}

export interface EtaInput {
  status: OrderStatus;
  deliveryMode: DeliveryMode;
  pages?: number;
  copies?: number;
  printType?: PrintColorMode;
  colorPages?: number;
  binding?: BindingType;
  shopStatus?: ShopStatus;
  destCoords?: LatLng;
  riderCoords?: LatLng | null;
  riderSpeedKmh?: number;
  fallbackKm?: number;
}

export interface EtaBreakdownItem {
  key: 'print' | 'binding' | 'pack' | 'dispatch' | 'transit';
  label: string;
  minutes: number;
  done: boolean;
}

export interface OrderEtaEstimate {
  printMinutes: number;
  bindingMinutes: number;
  packMinutes: number;
  dispatchMinutes: number;
  transitMinutes: number;
  remainingMinutes: number;
  minEtaMinutes: number;
  maxEtaMinutes: number;
  distanceRemainingKm: number;
  phaseLabel: string;
  etaBadge: string;
  breakdown: EtaBreakdownItem[];
}

/**
 * Deterministic, honest ETA algorithm combining:
 * 1. Desk print speed (14 B&W sides/min, 6 colour sides/min) + queue buffer
 * 2. Binding finishing time (staple/spiral/wiro/hardcover)
 * 3. Quality check & flat pack (3 min)
 * 4. Rider dispatch (4 min) + road-adjusted Haversine transit at Vapi/Daman two-wheeler speeds
 */
export function estimateOrderEta(input: EtaInput): OrderEtaEstimate {
  const pages = Math.max(1, Math.floor(input.pages || 10));
  const copies = Math.max(1, Math.floor(input.copies || 1));
  const totalPages = pages * copies;
  const printType = input.printType || 'bw';
  const colorCount =
    printType === 'color'
      ? totalPages
      : printType === 'mixed'
        ? Math.min(totalPages, Math.max(0, (input.colorPages || 0) * copies))
        : 0;
  const bwCount = Math.max(0, totalPages - colorCount);

  const queueBuffer = input.shopStatus === 'busy' ? 12 : 4;
  const rawPrint = 2 + bwCount / 14 + colorCount / 6 + queueBuffer;
  const printMinutes = Math.max(3, Math.ceil(rawPrint));
  const bindingMinutes = (BINDING_MINUTES[input.binding || 'none'] || 0) * Math.min(copies, 8);
  const packMinutes = 3;

  const isPickup = input.deliveryMode === 'pickup';
  const dest = input.destCoords || LOCALITY_COORDS.chala;
  const origin =
    input.riderCoords && (input.status === 'OUT_FOR_DELIVERY' || input.status === 'RIDER_ASSIGNED')
      ? input.riderCoords
      : HUB_COORDS;

  const straightKm = input.destCoords ? haversineKm(origin, dest) : Math.max(0.5, input.fallbackKm ?? 1.5);
  // Multiply straight-line GPS by 1.28 road-winding factor for Vapi/Daman streets
  const roadKm = isPickup ? 0 : Math.round(straightKm * 1.28 * 10) / 10;

  const defaultSpeed = roadKm > 6 ? 27 : 21; // km/h urban Vapi vs Vapi–Daman road
  const speedKmh = input.riderSpeedKmh
    ? Math.max(12, Math.min(40, input.riderSpeedKmh))
    : defaultSpeed;

  const dispatchMinutes = isPickup ? 0 : 4;
  const transitMinutes = isPickup ? 0 : Math.max(3, Math.ceil((roadKm / speedKmh) * 60) + 2);

  const st = input.status;
  const printDone = ['PRINTED', 'READY_FOR_PICKUP', 'RIDER_ASSIGNED', 'OUT_FOR_DELIVERY', 'DELIVERED'].includes(st);
  const packDone = ['READY_FOR_PICKUP', 'RIDER_ASSIGNED', 'OUT_FOR_DELIVERY', 'DELIVERED'].includes(st);
  const dispatchDone = ['OUT_FOR_DELIVERY', 'DELIVERED'].includes(st);
  const allDone = st === 'DELIVERED';

  let remainingMinutes = 0;
  let phaseLabel = 'Queued at Chala desk';

  if (allDone) {
    remainingMinutes = 0;
    phaseLabel = 'Delivered';
  } else if (st === 'OUT_FOR_DELIVERY') {
    remainingMinutes = transitMinutes;
    phaseLabel = 'Rider on the way';
  } else if (st === 'RIDER_ASSIGNED') {
    remainingMinutes = 2 + transitMinutes;
    phaseLabel = 'Rider picking up from desk';
  } else if (st === 'READY_FOR_PICKUP' || st === 'PRINTED') {
    remainingMinutes = isPickup ? 0 : dispatchMinutes + transitMinutes;
    phaseLabel = isPickup ? 'Ready at Chala Hub' : 'Packed — assigning rider';
  } else if (st === 'PRINTING') {
    remainingMinutes = Math.ceil(printMinutes * 0.5) + bindingMinutes + packMinutes + dispatchMinutes + transitMinutes;
    phaseLabel = 'Printing & binding now';
  } else {
    remainingMinutes = printMinutes + bindingMinutes + packMinutes + dispatchMinutes + transitMinutes;
    phaseLabel = 'Confirmed at Chala desk';
  }

  const minEtaMinutes = remainingMinutes === 0 ? 0 : Math.max(2, remainingMinutes - 2);
  const maxEtaMinutes = remainingMinutes === 0 ? 0 : remainingMinutes + Math.max(3, Math.round(remainingMinutes * 0.15));

  const etaBadge = allDone
    ? 'Delivered'
    : remainingMinutes === 0
      ? 'Ready now'
      : `${minEtaMinutes}–${maxEtaMinutes} min`;

  const breakdown: EtaBreakdownItem[] = [
    { key: 'print', label: 'Print & queue', minutes: printMinutes, done: printDone },
    ...(bindingMinutes > 0
      ? [{ key: 'binding' as const, label: `${input.binding} binding`, minutes: bindingMinutes, done: printDone }]
      : []),
    { key: 'pack', label: 'Check & flat pack', minutes: packMinutes, done: packDone },
    ...(!isPickup
      ? [
          { key: 'dispatch' as const, label: 'Rider pickup', minutes: dispatchMinutes, done: dispatchDone },
          { key: 'transit' as const, label: `Transit (~${roadKm} km)`, minutes: transitMinutes, done: allDone },
        ]
      : []),
  ];

  return {
    printMinutes,
    bindingMinutes,
    packMinutes,
    dispatchMinutes,
    transitMinutes,
    remainingMinutes,
    minEtaMinutes,
    maxEtaMinutes,
    distanceRemainingKm: allDone ? 0 : roadKm,
    phaseLabel,
    etaBadge,
    breakdown,
  };
}
