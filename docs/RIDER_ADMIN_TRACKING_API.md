# PrintKarr Live Delivery Tracking & MapLibre GL JS API Contract

This document defines the shared telemetry contract between:
1. **Customer APK (`in.printkarr.app`)** — renders **MapLibre GL JS** (`apps/app/src/components/RiderLiveMap.tsx`) + ETA algorithm (`packages/core/src/eta.ts`).
2. **Delivery (Rider) APK (to be built next)** — sends live GPS pings while delivering.
3. **Admin APK (to be built next)** — renders all active riders simultaneously on one MapLibre GL JS fleet map.

All endpoints live on `https://printkarr.in/api/order/track` (`printkarr-astro/src/pages/api/order/track.ts`).

---

## 1. Authentication (Rider & Admin APKs)

Sign in via existing `POST /api/mobile/auth` (`{ mode: "rider" | "admin", email, password }`) to obtain a signed Bearer token, then pass:
```
Authorization: Bearer <mobile-token>
```
*(Web Admin/Rider panels using the `pk_session` cookie are also accepted automatically.)*

---

## 2. Rider APK → Push Live GPS Ping (`POST /api/order/track`)

Call every 5–10 seconds while a rider is delivering an order:

```json
POST https://printkarr.in/api/order/track
Authorization: Bearer <rider-token>
Content-Type: application/json

{
  "orderId": "PK-12345",
  "lat": 20.3914,
  "lng": 72.8952,
  "heading": 42,
  "speedKmh": 24,
  "accuracy": 8,
  "riderName": "Rohan",
  "riderPhone": "+91 90167 03180",
  "status": "OUT_FOR_DELIVERY"
}
```

- Stores per-order telemetry in Cloudflare KV (`rider_loc:<orderId>`, 6h TTL) with a rolling **40-point GeoJSON breadcrumb trail** (`trail`).
- Updates `rider_fleet_index` automatically so the **Admin APK** sees the rider live (and removes the rider from active fleet when `status === "DELIVERED"`).
- Optional `status` (`RIDER_ASSIGNED` | `OUT_FOR_DELIVERY` | `DELIVERED`) also updates the order in D1.

---

## 3. Customer APK → Poll Order & MapLibre Route (`GET /api/order/track?id=PK-12345`)

No auth required for tracking by Order ID (returns no sensitive address PII, only status, print specs for ETA, hub coords, rider coords & breadcrumb trail):

```json
{
  "ok": true,
  "orderId": "PK-12345",
  "status": "OUT_FOR_DELIVERY",
  "pages": 24,
  "copies": 1,
  "colorMode": "bw",
  "binding": "spiral",
  "deliveryMode": "address",
  "hub": { "lat": 20.3872, "lng": 72.8885, "label": "PrintKarr Chala Desk, Vapi" },
  "rider": {
    "orderId": "PK-12345",
    "riderId": "usr_rider1",
    "lat": 20.3914,
    "lng": 72.8952,
    "speedKmh": 24,
    "riderName": "Rohan",
    "riderPhone": "+91 90167 03180",
    "updatedAt": "2026-12-17T13:35:00.000Z"
  },
  "trail": [
    { "lat": 20.3872, "lng": 72.8885, "ts": "2026-12-17T13:30:00.000Z" },
    { "lat": 20.3914, "lng": 72.8952, "ts": "2026-12-17T13:35:00.000Z" }
  ]
}
```

---

## 4. Admin APK → Live All-Riders Fleet Map (`GET /api/order/track?fleet=1`)

Requires Admin Bearer token (or Admin cookie):

```json
GET https://printkarr.in/api/order/track?fleet=1
Authorization: Bearer <admin-token>
```

Returns `{ ok: true, hub, activeCount, riders: RiderTelemetry[] }` (all active riders updated within the last 2 hours) ready to plot directly as MapLibre GL JS markers and polylines in the upcoming Admin APK.

---

## 5. ETA Algorithm (`packages/core/src/eta.ts`)

Shared between Customer APK, Rider APK, and Admin APK:
- **Print & queue time:** `2 min setup + (bwSides / 14) + (colorSides / 6) + queueBuffer (4m open / 12m busy)`
- **Binding time:** Staple `+1m`, Spiral `+4m`, Wiro `+6m`, Hardcover `+10m`
- **Check & flat pack:** `+3m`
- **Rider pickup + road-adjusted Haversine transit:** `haversineKm(riderOrHub, dest) × 1.28 road factor` at `21 km/h` (Vapi) / `27 km/h` (Daman) or live rider `speedKmh` (clamped `12–40 km/h`) + `2m` handover.
