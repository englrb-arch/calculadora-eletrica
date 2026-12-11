/** Only what the points need, so the game doesn't depend on other features' models. */
export type ScoredRecharge = {
  id: string;
  date: string;
  odometerKm: number;
  energyKwh: number;
  costCents: number;
  location?: string;
  startPercent?: number;
  endPercent?: number;
  usage?: string;
  panelDistanceKm?: number;
  panelConsumptionKwhPer100Km?: number;
  chargerType?: string;
  durationMinutes?: number;
};

export type ScoredExpense = { date: string; amountCents: number };

export type XpBreakdown = {
  base: number;
  battery: number;
  panel: number;
  usage: number;
  session: number;
};

/** Points for one recharge: registering it, plus a bonus for each detail that sharpens the numbers. */
export function rechargeXp(recharge: ScoredRecharge): XpBreakdown {
  return {
    base: 10,
    battery: recharge.startPercent !== undefined && recharge.endPercent !== undefined ? 10 : 0,
    panel: recharge.panelDistanceKm && recharge.panelConsumptionKwhPer100Km !== undefined ? 10 : 0,
    usage: recharge.usage ? 5 : 0,
    session: recharge.chargerType && recharge.durationMinutes ? 5 : 0,
  };
}

export function totalOf(breakdown: XpBreakdown): number {
  return breakdown.base + breakdown.battery + breakdown.panel + breakdown.usage + breakdown.session;
}

export const expenseXp = 5;

export function totalXp(
  recharges: readonly ScoredRecharge[],
  expenses: readonly ScoredExpense[],
): number {
  return (
    recharges.reduce((sum, recharge) => sum + totalOf(rechargeXp(recharge)), 0) +
    expenses.length * expenseXp
  );
}

/** XP needed to reach each level (index 0 = level 1). */
export const levelThresholds = [0, 50, 150, 300, 500, 800, 1200, 1700, 2400, 3200] as const;

export type Level = {
  /** 1-based. */
  number: number;
  xp: number;
  /** XP where this level starts and the next begins (null at the top level). */
  floorXp: number;
  nextXp: number | null;
  /** Progress to the next level, 0 to 1 (1 at the top level). */
  progress: number;
};

export function levelFor(xp: number): Level {
  let index = 0;
  while (index + 1 < levelThresholds.length && xp >= levelThresholds[index + 1]!) index += 1;
  const floorXp = levelThresholds[index]!;
  const nextXp = levelThresholds[index + 1] ?? null;
  return {
    number: index + 1,
    xp,
    floorXp,
    nextXp,
    progress: nextXp === null ? 1 : (xp - floorXp) / (nextXp - floorXp),
  };
}
