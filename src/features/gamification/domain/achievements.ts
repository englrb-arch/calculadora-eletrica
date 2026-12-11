import type { ScoredExpense, ScoredRecharge } from './xp';

export const achievementIds = [
  'firstRecharge',
  'complete5',
  'complete20',
  'km1000',
  'km5000',
  'km10000',
  'saved500',
  'saved1000',
  'saved5000',
  'co2100',
  'co2500',
  'homeCharger',
  'serviceOnTrack',
  'underBudget',
] as const;
export type AchievementId = (typeof achievementIds)[number];

export type AchievementIcon =
  | 'flag-checkered'
  | 'clipboard-check-outline'
  | 'road-variant'
  | 'piggy-bank-outline'
  | 'leaf'
  | 'home-lightning-bolt-outline'
  | 'wrench-check-outline'
  | 'target';

export type Achievement = {
  id: AchievementId;
  icon: AchievementIcon;
  current: number;
  target: number;
  unlocked: boolean;
};

/** Everything the achievements look at, already computed from the user's records. */
export type AchievementInput = {
  recharges: readonly ScoredRecharge[];
  expenses: readonly ScoredExpense[];
  distanceKm: number;
  /** Energy savings against the combustion reference; null when it isn't set. */
  savedCents: number | null;
  co2Kg: number | null;
  /** True when a service reminder exists and is not overdue. */
  serviceOnTrack: boolean;
  /** Months closed (before the current one) under the monthly budget; null without budget. */
  monthsUnderBudget: number | null;
};

const isComplete = (recharge: ScoredRecharge) =>
  recharge.startPercent !== undefined &&
  recharge.endPercent !== undefined &&
  !!recharge.panelDistanceKm &&
  recharge.panelConsumptionKwhPer100Km !== undefined;

/** Every achievement with its progress; each one comes from real data, never from taps. */
export function computeAchievements(input: AchievementInput): Achievement[] {
  const complete = input.recharges.filter(isComplete).length;
  const home = input.recharges.filter((recharge) => recharge.location === 'home').length;
  const saved = Math.max(0, input.savedCents ?? 0) / 100;
  const co2 = Math.max(0, input.co2Kg ?? 0);
  const make = (
    id: AchievementId,
    icon: AchievementIcon,
    current: number,
    target: number,
  ): Achievement => ({
    id,
    icon,
    current: Math.min(current, target),
    target,
    unlocked: current >= target,
  });
  return [
    make('firstRecharge', 'flag-checkered', input.recharges.length, 1),
    make('complete5', 'clipboard-check-outline', complete, 5),
    make('complete20', 'clipboard-check-outline', complete, 20),
    make('km1000', 'road-variant', input.distanceKm, 1000),
    make('km5000', 'road-variant', input.distanceKm, 5000),
    make('km10000', 'road-variant', input.distanceKm, 10_000),
    make('saved500', 'piggy-bank-outline', saved, 500),
    make('saved1000', 'piggy-bank-outline', saved, 1000),
    make('saved5000', 'piggy-bank-outline', saved, 5000),
    make('co2100', 'leaf', co2, 100),
    make('co2500', 'leaf', co2, 500),
    make('homeCharger', 'home-lightning-bolt-outline', home, 10),
    make('serviceOnTrack', 'wrench-check-outline', input.serviceOnTrack ? 1 : 0, 1),
    make('underBudget', 'target', input.monthsUnderBudget ?? 0, 1),
  ];
}

/** Months before the current one whose spending stayed within the budget. */
export function monthsUnderBudget({
  recharges,
  expenses,
  budgetCents,
  currentMonth,
}: {
  recharges: readonly ScoredRecharge[];
  expenses: readonly ScoredExpense[];
  budgetCents: number;
  currentMonth: string;
}): number {
  const byMonth = new Map<string, number>();
  const add = (date: string, cents: number) => {
    const month = date.slice(0, 7);
    if (month < currentMonth) byMonth.set(month, (byMonth.get(month) ?? 0) + cents);
  };
  recharges.forEach((recharge) => add(recharge.date, recharge.costCents));
  expenses.forEach((expense) => add(expense.date, expense.amountCents));
  return [...byMonth.values()].filter((total) => total <= budgetCents).length;
}
