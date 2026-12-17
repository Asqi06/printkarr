import { describe, expect, it } from 'vitest';
import { estimateOrderEta, haversineKm, HUB_COORDS, LOCALITY_COORDS } from './eta';

describe('Order ETA & Rider Distance Algorithm', () => {
  it('computes accurate Haversine distance from Chala Hub to Nani Daman', () => {
    const km = haversineKm(HUB_COORDS, LOCALITY_COORDS.daman_nani);
    expect(km).toBeGreaterThan(5.5);
    expect(km).toBeLessThan(8.5);
  });

  it('adds spiral binding & colour print time honestly', () => {
    const bw = estimateOrderEta({
      status: 'CONFIRMED',
      deliveryMode: 'address',
      pages: 20,
      copies: 1,
      printType: 'bw',
      binding: 'none',
      destCoords: LOCALITY_COORDS.rofel,
    });
    const colorSpiral = estimateOrderEta({
      status: 'CONFIRMED',
      deliveryMode: 'address',
      pages: 20,
      copies: 1,
      printType: 'color',
      binding: 'spiral',
      destCoords: LOCALITY_COORDS.rofel,
    });
    expect(colorSpiral.printMinutes).toBeGreaterThan(bw.printMinutes);
    expect(colorSpiral.bindingMinutes).toBe(4);
    expect(colorSpiral.remainingMinutes).toBeGreaterThan(bw.remainingMinutes);
  });

  it('shrinks ETA as live rider coordinates move closer to destination', () => {
    const dest = LOCALITY_COORDS.gidc;
    const far = estimateOrderEta({
      status: 'OUT_FOR_DELIVERY',
      deliveryMode: 'address',
      destCoords: dest,
      riderCoords: HUB_COORDS,
    });
    const near = estimateOrderEta({
      status: 'OUT_FOR_DELIVERY',
      deliveryMode: 'address',
      destCoords: dest,
      riderCoords: { lat: 20.365, lng: 72.922 },
    });
    expect(near.distanceRemainingKm).toBeLessThan(far.distanceRemainingKm);
    expect(near.remainingMinutes).toBeLessThanOrEqual(far.remainingMinutes);
  });

  it('sets zero transit for Chala Hub self-pickup and zero remaining when DELIVERED', () => {
    const pickup = estimateOrderEta({
      status: 'READY_FOR_PICKUP',
      deliveryMode: 'pickup',
      pages: 10,
    });
    expect(pickup.transitMinutes).toBe(0);
    expect(pickup.remainingMinutes).toBe(0);
    expect(pickup.etaBadge).toBe('Ready now');

    const delivered = estimateOrderEta({
      status: 'DELIVERED',
      deliveryMode: 'address',
      destCoords: LOCALITY_COORDS.gunjan,
    });
    expect(delivered.remainingMinutes).toBe(0);
    expect(delivered.etaBadge).toBe('Delivered');
  });
});
