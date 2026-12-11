export type OdometerReading = {
  id?: string;
  date: string;
  odometerKm: number;
};

export type OdometerIssue = {
  code: 'belowInitial' | 'belowPrevious' | 'aboveNext';
  limitKm: number;
};

/**
 * Checks that a reading fits the readings already recorded: it can't go below the initial odometer,
 * below a reading from an earlier day, or above a reading from a later day. Readings from the same
 * day are not compared, since their order within the day is unknown.
 */
export function validateOdometerReading(
  reading: OdometerReading,
  others: readonly OdometerReading[],
  initialOdometerKm: number,
): OdometerIssue | null {
  if (reading.odometerKm < initialOdometerKm) {
    return { code: 'belowInitial', limitKm: initialOdometerKm };
  }

  const comparable = others.filter((other) => reading.id === undefined || other.id !== reading.id);
  const earlier = comparable.filter((other) => other.date < reading.date);
  const later = comparable.filter((other) => other.date > reading.date);

  // With no earlier/later readings these are -Infinity/Infinity, so the checks below pass.
  const previousMax = Math.max(...earlier.map((other) => other.odometerKm));
  if (reading.odometerKm < previousMax) {
    return { code: 'belowPrevious', limitKm: previousMax };
  }

  const nextMin = Math.min(...later.map((other) => other.odometerKm));
  if (reading.odometerKm > nextMin) {
    return { code: 'aboveNext', limitKm: nextMin };
  }

  return null;
}

/**
 * The odometer reading right before a recharge: for a new one, the highest reading so far; for an
 * existing one, the reading of the recharge just before it. The initial odometer when there's none.
 */
export function previousOdometerKm(
  readings: readonly OdometerReading[],
  initialOdometerKm: number,
  current?: OdometerReading,
): number {
  if (!current) {
    return readings.reduce((max, reading) => Math.max(max, reading.odometerKm), initialOdometerKm);
  }
  const before = readings.filter(
    (reading) =>
      reading.id !== current.id &&
      (reading.date < current.date ||
        (reading.date === current.date && reading.odometerKm < current.odometerKm)),
  );
  return before.reduce((max, reading) => Math.max(max, reading.odometerKm), initialOdometerKm);
}
