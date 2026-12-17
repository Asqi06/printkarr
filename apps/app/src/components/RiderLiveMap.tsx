import { useEffect, useMemo, useRef, useState } from 'react';
import * as maplibregl from 'maplibre-gl';
import maplibreWorkerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url';
import 'maplibre-gl/dist/maplibre-gl.css';

// Bundle MapLibre worker locally so GeoJSON routes work reliably inside Android APK WebView
maplibregl.setWorkerUrl(maplibreWorkerUrl);
import { Check, Clock, ExternalLink, Navigation, PhoneCall } from 'lucide-react';
import {
  estimateOrderEta,
  haversineKm,
  HUB_COORDS,
  LOCALITY_COORDS,
  type LatLng,
  type OrderRecord,
  type OrderStatus,
} from '@printkarr/core';
import { RiderApproachingStrip } from '@printkarr/ui';
import { isNativeAndroid, updateLiveDeliveryNotification } from '../native';
import { useApp } from '../store';

interface TrailPoint {
  lat: number;
  lng: number;
  ts: string;
}

interface LiveRiderData {
  lat: number;
  lng: number;
  heading?: number;
  speedKmh?: number;
  riderName?: string;
  riderPhone?: string;
  updatedAt?: string;
}

// Open-source raster/vector MapLibre style (zero API key, works cleanly in Web + Capacitor Android WebView)
const MAPLIBRE_OSM_STYLE: maplibregl.StyleSpecification = {
  version: 8,
  sources: {
    osm: {
      type: 'raster',
      tiles: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'],
      tileSize: 256,
      attribution: '© OpenStreetMap',
      maxzoom: 19,
    },
  },
  layers: [
    {
      id: 'osm-base',
      type: 'raster',
      source: 'osm',
      paint: {
        'raster-saturation': -0.25,
        'raster-contrast': 0.05,
      },
    },
  ],
};

function lerpCoord(a: LatLng, b: LatLng, t: number): LatLng {
  return {
    lat: a.lat + (b.lat - a.lat) * t,
    lng: a.lng + (b.lng - a.lng) * t,
  };
}

function makePinEl(kind: 'hub' | 'drop' | 'rider'): HTMLDivElement {
  const el = document.createElement('div');
  if (kind === 'hub') {
    el.style.cssText =
      'width:28px;height:28px;border-radius:99px;background:#14161F;color:#FFF;border:2px solid #FFF;box-shadow:0 3px 10px rgba(20,22,31,0.3);display:flex;align-items:center;justify-content:center;font:700 10px/1 Figtree,sans-serif;';
    el.textContent = 'PK';
    el.title = 'PrintKarr Chala Desk';
    return el;
  }
  if (kind === 'drop') {
    el.style.cssText =
      'width:22px;height:22px;border-radius:99px;background:#0B7A44;border:3px solid #FFF;box-shadow:0 3px 10px rgba(11,122,68,0.35);';
    el.title = 'Delivery drop';
    return el;
  }
  el.style.cssText = 'position:relative;width:28px;height:28px;display:flex;align-items:center;justify-content:center;';
  el.innerHTML =
    '<span class="pk-anim-rider-pulse" style="position:absolute;inset:0;border-radius:99px;background:rgba(36,64,230,0.35);"></span>' +
    '<span style="position:relative;width:20px;height:20px;border-radius:99px;background:#2440E6;border:3px solid #FFF;box-shadow:0 3px 12px rgba(36,64,230,0.45);display:flex;align-items:center;justify-content:center;"><span style="width:6px;height:6px;border-radius:99px;background:#FFE14D;"></span></span>';
  el.title = 'Live PrintKarr Rider';
  return el;
}

export function RiderLiveMap({
  order,
  onStatusSync,
}: {
  order: OrderRecord;
  onStatusSync?: (status: OrderStatus) => void;
}) {
  const { apiBaseUrl, config } = useApp();
  const [liveStatus, setLiveStatus] = useState<OrderStatus>(order.status);
  const [rider, setRider] = useState<LiveRiderData | null>(null);
  const [serverDest, setServerDest] = useState<(LatLng & { label?: string }) | null>(null);
  const [trail, setTrail] = useState<TrailPoint[]>([]);
  const [lastPolled, setLastPolled] = useState<string>('');
  const [mapReady, setMapReady] = useState(false);
  const [mapFailed, setMapFailed] = useState(false);

  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const riderMarkerRef = useRef<maplibregl.Marker | null>(null);

  useEffect(() => {
    setLiveStatus(order.status);
  }, [order.status]);

  // Poll live Rider/Admin APK telemetry endpoint (/api/order/track?id=...) every 6s during active delivery
  useEffect(() => {
    let active = true;
    const poll = async () => {
      try {
        const res = await fetch(`${apiBaseUrl}/api/order/track?id=${encodeURIComponent(order.id)}`, {
          headers: { Accept: 'application/json' },
        });
        if (!res.ok) return;
        const data = (await res.json()) as {
          ok?: boolean;
          status?: OrderStatus;
          rider?: LiveRiderData | null;
          dest?: { lat: number; lng: number; label?: string } | null;
          trail?: TrailPoint[];
        };
        if (!active || !data?.ok) return;
        if (data.status && data.status !== liveStatus) {
          setLiveStatus(data.status);
          onStatusSync?.(data.status);
        }
        if (data.rider) setRider(data.rider);
        if (data.dest && Number.isFinite(data.dest.lat) && Number.isFinite(data.dest.lng)) {
          setServerDest(data.dest);
        }
        if (Array.isArray(data.trail)) setTrail(data.trail);
        setLastPolled(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
      } catch {
        // Offline or local dev preview keeps route and ETA functional
      }
    };
    void poll();
    const intervalMs = liveStatus === 'OUT_FOR_DELIVERY' || liveStatus === 'RIDER_ASSIGNED' ? 6000 : 12000;
    const timer = setInterval(poll, intervalMs);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [apiBaseUrl, order.id, liveStatus]);

  const dest = useMemo(() => {
    if (serverDest) return { lat: serverDest.lat, lng: serverDest.lng, label: serverDest.label || order.destLabel || 'Customer location' };
    if (typeof order.destLat === 'number' && typeof order.destLng === 'number') {
      return { lat: order.destLat, lng: order.destLng, label: order.destLabel || 'Customer location' };
    }
    if (order.localityId && LOCALITY_COORDS[order.localityId]) {
      return LOCALITY_COORDS[order.localityId];
    }
    return LOCALITY_COORDS.rofel;
  }, [serverDest, order.destLat, order.destLng, order.destLabel, order.localityId]);

  const riderPoint: LatLng = useMemo(() => {
    if (rider && Number.isFinite(rider.lat) && Number.isFinite(rider.lng)) {
      return { lat: rider.lat, lng: rider.lng };
    }
    if (liveStatus === 'DELIVERED') return dest;
    if (liveStatus === 'OUT_FOR_DELIVERY') return lerpCoord(HUB_COORDS, dest, 0.55);
    if (liveStatus === 'RIDER_ASSIGNED') return lerpCoord(HUB_COORDS, dest, 0.12);
    return HUB_COORDS;
  }, [rider, liveStatus, dest]);

  const eta = useMemo(
    () =>
      estimateOrderEta({
        status: liveStatus,
        deliveryMode: order.deliveryMode,
        pages: order.pages || 10,
        copies: order.copies || 1,
        printType: order.printType || 'bw',
        binding: order.binding || 'none',
        shopStatus: config.shopStatus,
        destCoords: dest,
        riderCoords: rider ? { lat: rider.lat, lng: rider.lng } : liveStatus === 'OUT_FOR_DELIVERY' ? riderPoint : null,
        riderSpeedKmh: rider?.speedKmh,
        fallbackKm: order.km,
      }),
    [liveStatus, order, config.shopStatus, dest, rider, riderPoint]
  );

  // Initialize MapLibre GL JS map once
  useEffect(() => {
    const container = mapContainerRef.current;
    if (!container || mapRef.current) return;

    try {
      const map = new maplibregl.Map({
        container,
        style: MAPLIBRE_OSM_STYLE,
        center: [HUB_COORDS.lng, HUB_COORDS.lat],
        zoom: 13.2,
        attributionControl: false,
        dragRotate: false,
        pitchWithRotate: false,
      });

      map.addControl(new maplibregl.AttributionControl({ compact: true }), 'bottom-left');

      map.on('load', () => {
        setMapReady(true);

        // Planned route line (Hub -> Drop)
        map.addSource('planned-route', {
          type: 'geojson',
          data: {
            type: 'Feature',
            properties: {},
            geometry: {
              type: 'LineString',
              coordinates: [
                [HUB_COORDS.lng, HUB_COORDS.lat],
                [dest.lng, dest.lat],
              ],
            },
          },
        });
        map.addLayer({
          id: 'planned-route-line',
          type: 'line',
          source: 'planned-route',
          paint: {
            'line-color': '#555B6B',
            'line-width': 2.5,
            'line-dasharray': [2, 2],
            'line-opacity': 0.7,
          },
        });

        // Live rider breadcrumb trail line (connected to Rider APK GPS pings)
        map.addSource('rider-trail', {
          type: 'geojson',
          data: {
            type: 'Feature',
            properties: {},
            geometry: {
              type: 'LineString',
              coordinates: [
                [HUB_COORDS.lng, HUB_COORDS.lat],
                [riderPoint.lng, riderPoint.lat],
              ],
            },
          },
        });
        map.addLayer({
          id: 'rider-trail-line',
          type: 'line',
          source: 'rider-trail',
          paint: {
            'line-color': '#2440E6',
            'line-width': 4,
            'line-opacity': 0.92,
          },
        });

        // Markers: Chala Hub + Drop + Live Rider
        new maplibregl.Marker({ element: makePinEl('hub') })
          .setLngLat([HUB_COORDS.lng, HUB_COORDS.lat])
          .addTo(map);

        if (order.deliveryMode === 'address') {
          new maplibregl.Marker({ element: makePinEl('drop') })
            .setLngLat([dest.lng, dest.lat])
            .addTo(map);

          riderMarkerRef.current = new maplibregl.Marker({ element: makePinEl('rider') })
            .setLngLat([riderPoint.lng, riderPoint.lat])
            .addTo(map);

          const bounds = new maplibregl.LngLatBounds(
            [Math.min(HUB_COORDS.lng, dest.lng), Math.min(HUB_COORDS.lat, dest.lat)],
            [Math.max(HUB_COORDS.lng, dest.lng), Math.max(HUB_COORDS.lat, dest.lat)]
          );
          map.fitBounds(bounds, { padding: 42, maxZoom: 15, duration: 0 });
        }
      });

      map.on('error', () => {
        // Keep map visible even if a single tile fails offline
      });

      mapRef.current = map;
      return () => {
        map.remove();
        mapRef.current = null;
        riderMarkerRef.current = null;
      };
    } catch {
      setMapFailed(true);
    }
  }, [dest.lat, dest.lng, order.deliveryMode]);

  // Smoothly move Rider marker & update GeoJSON breadcrumb trail on every GPS ping
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;

    if (riderMarkerRef.current) {
      riderMarkerRef.current.setLngLat([riderPoint.lng, riderPoint.lat]);
    }

    const trailCoords: [number, number][] =
      trail.length >= 2
        ? trail.map((t) => [t.lng, t.lat])
        : [
            [HUB_COORDS.lng, HUB_COORDS.lat],
            [riderPoint.lng, riderPoint.lat],
          ];

    const src = map.getSource('rider-trail') as maplibregl.GeoJSONSource | undefined;
    if (src) {
      src.setData({
        type: 'Feature',
        properties: {},
        geometry: { type: 'LineString', coordinates: trailCoords },
      });
    }
  }, [riderPoint.lat, riderPoint.lng, trail, mapReady]);

  // Compute real live progress percentage (20% Confirmed -> 45% Printing -> 60% Dispatched -> 62..96% by GPS distance -> 100% Delivered)
  const totalRouteKm = Math.max(0.4, haversineKm(HUB_COORDS, dest) * 1.28);
  const deliveryProgressPct = useMemo(() => {
    if (liveStatus === 'DELIVERED') return 100;
    if (liveStatus === 'OUT_FOR_DELIVERY') {
      const ratio = Math.max(0, Math.min(1, 1 - eta.distanceRemainingKm / totalRouteKm));
      return Math.round(62 + ratio * 34);
    }
    if (liveStatus === 'RIDER_ASSIGNED') return 58;
    if (liveStatus === 'PRINTED' || liveStatus === 'READY_FOR_PICKUP') return 52;
    if (liveStatus === 'PRINTING') return 38;
    return 20;
  }, [liveStatus, eta.distanceRemainingKm, totalRouteKm]);

  // Push silent live progress updates into Android Notification Centre every ~6s
  useEffect(() => {
    const isDelivered = liveStatus === 'DELIVERED';
    const isNear = liveStatus === 'OUT_FOR_DELIVERY' && eta.distanceRemainingKm <= 0.6;
    const title = isDelivered
      ? `Order delivered · ${order.id}`
      : isNear
        ? `Rider arriving at your gate · ${eta.etaBadge}`
        : liveStatus === 'OUT_FOR_DELIVERY'
          ? `Rider is ${eta.distanceRemainingKm} km away · ${eta.etaBadge}`
          : `${eta.phaseLabel} · ${eta.etaBadge}`;

    const body = isDelivered
      ? `${order.document} delivered safely from PrintKarr Chala Desk.`
      : `${order.id} · ${rider?.riderName || 'Chala Rider'} heading to ${order.destLabel || dest.label}. Tap to track live.`;

    updateLiveDeliveryNotification({
      orderId: order.id,
      title,
      body,
      progressPct: deliveryProgressPct,
      isDelivered,
    });
  }, [order.id, order.document, order.destLabel, dest.label, liveStatus, eta.distanceRemainingKm, eta.etaBadge, eta.phaseLabel, rider?.riderName, deliveryProgressPct]);

  const mapsUrl = `https://www.google.com/maps/dir/?api=1&origin=${HUB_COORDS.lat},${HUB_COORDS.lng}&destination=${dest.lat},${dest.lng}&travelmode=two-wheeler`;
  const riderPhone = rider?.riderPhone || config.supportPhone;

  return (
    <section className="pk-card" style={{ overflow: 'hidden' }} aria-label="Live MapLibre rider map and ETA">
      {/* Rider Dispatching / Approaching Road-to-Doorstep Arrival Animation */}
      {order.deliveryMode === 'address' && (
        <RiderApproachingStrip
          progressPct={deliveryProgressPct}
          distanceKm={eta.distanceRemainingKm}
          etaBadge={eta.etaBadge}
          status={liveStatus}
          riderName={rider?.riderName}
          showNotifHint={isNativeAndroid()}
        />
      )}

      {/* Top ETA Algorithm Header */}
      <div style={{ padding: '12px 14px', borderBottom: '1px solid var(--pk-line)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
        <div style={{ minWidth: 0 }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 12, fontWeight: 700, color: 'var(--pk-cobalt)' }}>
            <Clock size={14} aria-hidden="true" />
            <span>{eta.phaseLabel}</span>
          </span>
          <p className="pk-num" style={{ margin: '2px 0 0', fontSize: 20, fontWeight: 700, color: 'var(--pk-ink)' }}>
            {eta.etaBadge}
          </p>
        </div>
        {order.deliveryMode === 'address' && (
          <div style={{ textAlign: 'right', flexShrink: 0 }}>
            <span className="pk-num" style={{ display: 'block', fontSize: 13, fontWeight: 700, color: 'var(--pk-ink)' }}>
              {eta.distanceRemainingKm} km
            </span>
            <span style={{ display: 'block', fontSize: 11, color: 'var(--pk-grey)' }}>
              {rider ? 'Live Rider GPS' : lastPolled ? `Synced ${lastPolled}` : 'MapLibre · Vapi–Daman'}
            </span>
          </div>
        )}
      </div>

      {/* MapLibre GL JS Live Interactive Map (with automatic WebGL-less fallback) */}
      <div style={{ position: 'relative', height: 220, background: '#EDF1F8', borderBottom: '1px solid var(--pk-line)' }}>
        {!mapFailed ? (
          <div ref={mapContainerRef} style={{ width: '100%', height: '100%' }} />
        ) : (
          <div style={{ height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: 16, textAlign: 'center', color: 'var(--pk-grey)', fontSize: 13 }}>
            <strong style={{ color: 'var(--pk-ink)' }}>Chala Hub → {order.destLabel || dest.label}</strong>
            <span className="pk-num" style={{ marginTop: 4 }}>{eta.distanceRemainingKm} km · {eta.etaBadge}</span>
          </div>
        )}

        <a
          href={mapsUrl}
          target="_blank"
          rel="noopener noreferrer"
          style={{
            position: 'absolute',
            right: 10,
            top: 10,
            zIndex: 5,
            minHeight: 34,
            padding: '0 10px',
            borderRadius: 8,
            background: 'rgba(255,255,255,0.95)',
            border: '1px solid var(--pk-line)',
            color: 'var(--pk-ink)',
            fontSize: 11,
            fontWeight: 700,
            textDecoration: 'none',
            display: 'inline-flex',
            alignItems: 'center',
            gap: 4,
            boxShadow: '0 2px 8px rgba(20,22,31,0.12)',
          }}
        >
          <Navigation size={12} color="#2440E6" aria-hidden="true" />
          Directions
          <ExternalLink size={11} aria-hidden="true" />
        </a>
      </div>

      {/* Transparent ETA Algorithm Breakdown */}
      <div style={{ padding: '12px 14px', display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--pk-ink)' }}>ETA breakdown</span>
          <span style={{ fontSize: 11, color: 'var(--pk-grey)' }}>
            {order.pages || 10}p × {order.copies || 1} · {(order.binding || 'none') === 'none' ? 'No binding' : order.binding}
          </span>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
          {eta.breakdown.map((b) => (
            <span
              key={b.key}
              className="pk-num"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 4,
                padding: '4px 8px',
                borderRadius: 8,
                fontSize: 11,
                fontWeight: 600,
                background: b.done ? 'var(--pk-green-soft)' : 'var(--pk-mist)',
                color: b.done ? 'var(--pk-green)' : 'var(--pk-ink)',
                border: b.done ? '1px solid rgba(11,122,68,0.22)' : '1px solid var(--pk-line)',
              }}
            >
              {b.done && <Check size={11} strokeWidth={2.5} aria-hidden="true" />}
              {b.label} · {b.minutes}m
            </span>
          ))}
        </div>

        {order.deliveryMode === 'address' && (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingTop: 8, borderTop: '1px dashed var(--pk-line)', gap: 10 }}>
            <div style={{ minWidth: 0 }}>
              <span style={{ display: 'block', fontSize: 13, fontWeight: 700, color: 'var(--pk-ink)' }}>
                {rider?.riderName || 'Chala Dispatch Rider'}
              </span>
              <span style={{ display: 'block', fontSize: 11, color: 'var(--pk-grey)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                Drop: {order.destLabel || dest.label}
              </span>
            </div>
            <a
              href={`tel:${riderPhone.replace(/\s+/g, '')}`}
              className="pk-btn pk-btn--secondary"
              style={{ minHeight: 38, padding: '0 12px', fontSize: 12, flexShrink: 0 }}
            >
              <PhoneCall size={14} aria-hidden="true" /> Call rider
            </a>
          </div>
        )}
      </div>
    </section>
  );
}
