import type { Coordinates } from '@/shared/lib/location/currentPosition';

/** A place found by name: a city, an address or a point of interest. */
export type Place = Coordinates & {
  id: string;
  name: string;
  /** Where it is, e.g. "Campinas · São Paulo". */
  detail: string;
};

export type RouteSummary = {
  distanceKm: number;
  durationMinutes: number;
};

/** "1h16", "45 min". */
export function formatTravelTime(minutes: number): string {
  const rounded = Math.round(minutes);
  const hours = Math.floor(rounded / 60);
  const rest = rounded % 60;
  if (hours === 0) return `${rest} min`;
  return `${hours}h${String(rest).padStart(2, '0')}`;
}
