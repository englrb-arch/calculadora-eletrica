import { createServiceContext } from '@/shared/lib/di/createServiceContext';
import type { Coordinates } from '@/shared/lib/location/currentPosition';

import type { Place, RouteSummary } from '../domain/place';

export interface RouteService {
  /** Places matching a name or address, in Brazil, best first. */
  searchPlaces(query: string): Promise<Place[]>;
  /** Driving distance and time between two points. */
  route(from: Coordinates, to: Coordinates): Promise<RouteSummary>;
}

export class RouteServiceError extends Error {
  constructor(readonly reason: 'network' | 'no_route') {
    super(`Route service failed: ${reason}`);
    this.name = 'RouteServiceError';
  }
}

type NominatimResult = {
  place_id: number;
  lat: string;
  lon: string;
  name?: string;
  display_name: string;
  address?: Record<string, string | undefined>;
};

type OsrmResponse = {
  code: string;
  routes?: { distance: number; duration: number }[];
};

const nominatimUrl = 'https://nominatim.openstreetmap.org/search';
const osrmUrl = 'https://router.project-osrm.org/route/v1/driving';

/**
 * OpenStreetMap services: Nominatim to find places and the OSRM demo server for driving routes.
 * Both are free and need no key; their usage policies ask for occasional, user-triggered requests,
 * which is how the app uses them (no search-as-you-type).
 */
export function createOsmRouteService(fetchFn: typeof fetch = fetch): RouteService {
  const getJson = async <T>(url: string): Promise<T> => {
    let response: Response;
    try {
      response = await fetchFn(url, { headers: { Accept: 'application/json' } });
    } catch {
      throw new RouteServiceError('network');
    }
    if (!response.ok) throw new RouteServiceError('network');
    return (await response.json()) as T;
  };

  return {
    async searchPlaces(query) {
      const params = new URLSearchParams({
        q: query,
        format: 'jsonv2',
        limit: '5',
        countrycodes: 'br',
        addressdetails: '1',
        'accept-language': 'pt-BR',
      });
      const results = await getJson<NominatimResult[]>(`${nominatimUrl}?${params.toString()}`);
      // The same city can come as both its boundary and its center; keep one of each name.
      const seen = new Set<string>();
      return results.map(toPlace).filter((place) => {
        const key = `${place.name}|${place.detail}`;
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      });
    },

    async route(from, to) {
      const path = `${from.lon},${from.lat};${to.lon},${to.lat}`;
      const body = await getJson<OsrmResponse>(`${osrmUrl}/${path}?overview=false`);
      const route = body.code === 'Ok' ? body.routes?.[0] : undefined;
      if (!route) throw new RouteServiceError('no_route');
      return { distanceKm: route.distance / 1000, durationMinutes: route.duration / 60 };
    },
  };
}

function toPlace(result: NominatimResult): Place {
  const address = result.address ?? {};
  const city =
    address.city ?? address.town ?? address.village ?? address.municipality ?? address.suburb;
  const name = result.name || city || result.display_name.split(',')[0] || result.display_name;
  const detail = [city !== name ? city : undefined, address.state].filter(Boolean).join(' · ');
  return {
    id: String(result.place_id),
    name,
    detail,
    lat: Number(result.lat),
    lon: Number(result.lon),
  };
}

export const [RouteServiceProvider, useRouteService] =
  createServiceContext<RouteService>('RouteService');
