/**
 * distanceService.ts
 * Server-side driving distance calculation via OSRM (free, no API key).
 * Falls back gracefully when the routing service is unavailable.
 * All monetary values in integer paise.
 */

import { IRestaurantSettings } from '../models/RestaurantSettings';

export interface DistanceResult {
  distanceKm: number;
  durationMinutes: number;
  source: 'osrm' | 'unavailable';
}

export interface DeliveryQuote {
  distanceKm: number;
  durationMinutes: number;
  deliveryChargePaise: number;
  isFree: boolean;
  isOutOfRange: boolean;
  routingSource: 'osrm' | 'unavailable';
  pricingModel: 'SLAB' | 'PER_KM';
  error?: string;
}

// Public OSRM demo server — driving profile
const OSRM_BASE = 'https://router.project-osrm.org/route/v1/driving';

// Simple in-memory cache: key = "lat1,lon1|lat2,lon2" → result + timestamp
const routeCache = new Map<string, { result: DistanceResult; ts: number }>();
const CACHE_TTL_MS = 10 * 60 * 1000; // 10 minutes

function cacheKey(lat1: number, lon1: number, lat2: number, lon2: number): string {
  // Round to 4 decimal places (~11m precision) to improve cache hit rate
  return `${lat1.toFixed(4)},${lon1.toFixed(4)}|${lat2.toFixed(4)},${lon2.toFixed(4)}`;
}

export async function getDrivingDistance(
  fromLat: number, fromLon: number,
  toLat: number, toLon: number
): Promise<DistanceResult> {
  const key = cacheKey(fromLat, fromLon, toLat, toLon);
  const cached = routeCache.get(key);
  if (cached && Date.now() - cached.ts < CACHE_TTL_MS) {
    return cached.result;
  }

  try {
    const url = `${OSRM_BASE}/${fromLon},${fromLat};${toLon},${toLat}?overview=false`;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000); // 8s timeout

    const res = await fetch(url, { signal: controller.signal });
    clearTimeout(timeout);

    if (!res.ok) throw new Error(`OSRM HTTP ${res.status}`);

    const json = await res.json() as {
      code: string;
      routes?: Array<{ distance: number; duration: number }>;
    };

    if (json.code !== 'Ok' || !json.routes?.length) {
      throw new Error('OSRM returned no route');
    }

    const route = json.routes[0];
    const result: DistanceResult = {
      distanceKm: Math.round((route.distance / 1000) * 100) / 100, // metres → km, 2dp
      durationMinutes: Math.round(route.duration / 60),
      source: 'osrm',
    };

    routeCache.set(key, { result, ts: Date.now() });
    return result;
  } catch {
    return { distanceKm: -1, durationMinutes: -1, source: 'unavailable' };
  }
}

export function validateCoordinates(lat: number, lon: number): boolean {
  return (
    typeof lat === 'number' && typeof lon === 'number' &&
    isFinite(lat) && isFinite(lon) &&
    lat >= -90 && lat <= 90 &&
    lon >= -180 && lon <= 180
  );
}

export function calculateDeliveryCharge(
  distanceKm: number,
  settings: IRestaurantSettings
): { chargePaise: number; isOutOfRange: boolean; isFree: boolean } {
  const maxKm = settings.deliveryMaxDistanceKm ?? 10;

  if (distanceKm > maxKm) {
    return { chargePaise: 0, isOutOfRange: true, isFree: false };
  }

  let chargePaise = 0;

  if (settings.deliveryPricingModel === 'SLAB') {
    const slabs = settings.deliverySlabs ?? [];
    // Sort slabs by upToKm ascending
    const sorted = [...slabs].sort((a, b) => a.upToKm - b.upToKm);
    const slab = sorted.find(s => distanceKm <= s.upToKm);
    chargePaise = slab ? slab.chargePaise : 0;
  } else {
    // PER_KM model
    const baseCharge = settings.deliveryBaseChargePaise ?? 2000;
    const baseKm = settings.deliveryBaseKm ?? 2;
    const perKmCharge = settings.deliveryPerKmChargePaise ?? 500;
    const extra = Math.max(0, distanceKm - baseKm);
    chargePaise = baseCharge + Math.ceil(extra) * perKmCharge;
  }

  // Free delivery check
  const isFree =
    settings.freeDeliveryEnabled === true &&
    settings.freeDeliveryAbovePaise > 0 &&
    settings.freeDeliveryMaxDistanceKm != null &&
    distanceKm <= settings.freeDeliveryMaxDistanceKm;

  return { chargePaise: isFree ? 0 : chargePaise, isOutOfRange: false, isFree };
}

export async function getDeliveryQuote(
  customerLat: number, customerLon: number,
  settings: IRestaurantSettings,
  subtotalPaise: number
): Promise<DeliveryQuote> {
  const restLat = settings.restaurantLatitude;
  const restLon = settings.restaurantLongitude;

  if (!restLat || !restLon || !validateCoordinates(restLat, restLon)) {
    return {
      distanceKm: -1, durationMinutes: -1,
      deliveryChargePaise: settings.deliveryChargePaise ?? 0,
      isFree: false, isOutOfRange: false,
      routingSource: 'unavailable',
      pricingModel: settings.deliveryPricingModel ?? 'SLAB',
      error: 'Restaurant location not configured',
    };
  }

  if (!validateCoordinates(customerLat, customerLon)) {
    return {
      distanceKm: -1, durationMinutes: -1,
      deliveryChargePaise: 0,
      isFree: false, isOutOfRange: false,
      routingSource: 'unavailable',
      pricingModel: settings.deliveryPricingModel ?? 'SLAB',
      error: 'Invalid customer coordinates',
    };
  }

  const dist = await getDrivingDistance(restLat, restLon, customerLat, customerLon);

  if (dist.source === 'unavailable') {
    return {
      distanceKm: -1, durationMinutes: -1,
      deliveryChargePaise: settings.deliveryChargePaise ?? 0,
      isFree: false, isOutOfRange: false,
      routingSource: 'unavailable',
      pricingModel: settings.deliveryPricingModel ?? 'SLAB',
      error: 'Routing service unavailable. Delivery charge will be confirmed by manager.',
    };
  }

  const { chargePaise, isOutOfRange, isFree } = calculateDeliveryCharge(dist.distanceKm, settings);

  // Override with free delivery if subtotal qualifies
  const freeByAmount =
    settings.freeDeliveryEnabled &&
    settings.freeDeliveryAbovePaise > 0 &&
    subtotalPaise >= settings.freeDeliveryAbovePaise;

  return {
    distanceKm: dist.distanceKm,
    durationMinutes: dist.durationMinutes,
    deliveryChargePaise: (isFree || freeByAmount) ? 0 : chargePaise,
    isFree: isFree || freeByAmount,
    isOutOfRange,
    routingSource: 'osrm',
    pricingModel: settings.deliveryPricingModel ?? 'SLAB',
  };
}
