import type { ChargeLocation, Recharge } from './recharge';
import { sortNewestFirst } from './rechargeForm';
import type { ChargerType } from './session';

/** What the user usually does, learned from past recharges, to fill new ones. */
export type RechargeHabits = {
  lastLocation?: ChargeLocation;
  /** Battery level the last recharge ended at (the user's usual target). */
  lastEndPercent?: number;
  chargerTypeByLocation: Partial<Record<ChargeLocation, ChargerType>>;
  /** Last price per kWh paid at each location, in cents (free ones left out). */
  priceByLocation: Partial<Record<ChargeLocation, number>>;
  /** Station names used at each location, most recent first (up to 4). */
  stationsByLocation: Partial<Record<ChargeLocation, string[]>>;
  /** Last price per kWh paid at each station, by lower-case name. */
  priceByStation: Record<string, number>;
};

export function learnHabits(recharges: readonly Recharge[]): RechargeHabits {
  const habits: RechargeHabits = {
    chargerTypeByLocation: {},
    priceByLocation: {},
    stationsByLocation: {},
    priceByStation: {},
  };
  const newestFirst = sortNewestFirst(recharges);
  habits.lastLocation = newestFirst[0]?.location;
  habits.lastEndPercent = newestFirst.find((item) => item.endPercent !== undefined)?.endPercent;

  for (const recharge of newestFirst) {
    const { location } = recharge;
    if (recharge.chargerType && !habits.chargerTypeByLocation[location]) {
      habits.chargerTypeByLocation[location] = recharge.chargerType;
    }
    const price =
      location !== 'free' && recharge.energyKwh > 0 && recharge.costCents > 0
        ? recharge.costCents / recharge.energyKwh
        : null;
    if (price !== null && habits.priceByLocation[location] === undefined) {
      habits.priceByLocation[location] = price;
    }
    const station = recharge.stationName?.trim();
    if (station) {
      const key = station.toLocaleLowerCase('pt-BR');
      const names = (habits.stationsByLocation[location] ??= []);
      if (names.length < 4 && !names.some((name) => name.toLocaleLowerCase('pt-BR') === key)) {
        names.push(station);
      }
      if (price !== null && habits.priceByStation[key] === undefined) {
        habits.priceByStation[key] = price;
      }
    }
  }
  return habits;
}

/** The last price per kWh paid at this station, or else at this location. */
export function lastPriceFor(
  habits: RechargeHabits,
  location: ChargeLocation,
  stationName: string,
): number | undefined {
  const station = stationName.trim().toLocaleLowerCase('pt-BR');
  return (station && habits.priceByStation[station]) || habits.priceByLocation[location];
}
