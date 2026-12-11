export type Coordinates = { lat: number; lon: number };

export type PositionError = 'unsupported' | 'denied' | 'unavailable';

export class CurrentPositionError extends Error {
  constructor(readonly reason: PositionError) {
    super(`Current position ${reason}`);
    this.name = 'CurrentPositionError';
  }
}

/** The device's position, asking for permission when needed (browser geolocation). */
export function getCurrentPosition(): Promise<Coordinates> {
  const geolocation = globalThis.navigator?.geolocation;
  if (!geolocation) return Promise.reject(new CurrentPositionError('unsupported'));
  return new Promise((resolve, reject) => {
    geolocation.getCurrentPosition(
      (position) => resolve({ lat: position.coords.latitude, lon: position.coords.longitude }),
      (error) =>
        reject(
          new CurrentPositionError(
            error.code === error.PERMISSION_DENIED ? 'denied' : 'unavailable',
          ),
        ),
      { enableHighAccuracy: false, timeout: 15_000, maximumAge: 300_000 },
    );
  });
}
