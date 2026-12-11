/** The kind of charger: slow alternating current or fast direct current. */
export const chargerTypes = ['ac', 'dc'] as const;
export type ChargerType = (typeof chargerTypes)[number];

/** Reads a charging time as minutes: "150", "2h30", "2h", "2:30", "45 min". */
export function parseDurationInput(text: string): number | null {
  const normalized = text.trim().toLowerCase().replace(/\s+/g, '');
  if (normalized === '') return null;
  const minutesOnly = /^(\d+)(min|m)?$/.exec(normalized);
  if (minutesOnly) return Number(minutesOnly[1]);
  const hours = /^(\d+)(?:h|:)(\d{1,2})?(?:min|m)?$/.exec(normalized);
  if (hours) {
    const minutes = Number(hours[2] ?? 0);
    return minutes < 60 ? Number(hours[1]) * 60 + minutes : null;
  }
  return null;
}

/** "2h30", "2h", "45 min". */
export function formatDuration(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (hours === 0) return `${rest} min`;
  return rest === 0 ? `${hours}h` : `${hours}h${String(rest).padStart(2, '0')}`;
}

/** Average power of a session in kW. */
export function averagePowerKw(energyKwh: number, durationMinutes: number): number {
  return energyKwh / (durationMinutes / 60);
}
