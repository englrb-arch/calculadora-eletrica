import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import {
  co2AvoidedKg,
  compareWithCombustion,
  computeSummary,
  computeUsageBreakdown,
} from '@/features/dashboard/model';
import { useCombustionReference } from '@/features/dashboard';
import { useExpenses } from '@/features/expenses';
import { useRecharges } from '@/features/recharges';
import { useReminderStates } from '@/features/reminders';
import { useVehicle } from '@/features/vehicle';
import { todayIsoDate } from '@/shared/lib/forms/dateInput';

import { computeAchievements, monthsUnderBudget, type Achievement } from '../domain/achievements';
import {
  challengeXp,
  completedChallenges,
  monthChallenges,
  type Challenge,
} from '../domain/challenges';
import { efficiencyScore, type EfficiencyScore } from '../domain/score';
import { levelFor, totalXp, type Level, type ScoredRecharge } from '../domain/xp';
import { useGameSettingsRepository, type GameSettings } from '../services/gameSettingsRepository';

export const gameKeys = { settings: ['game', 'settings'] as const };

export function useGameSettings() {
  const repository = useGameSettingsRepository();
  return useQuery({ queryKey: gameKeys.settings, queryFn: () => repository.get() });
}

export function useSaveGameSettings() {
  const repository = useGameSettingsRepository();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (settings: GameSettings) => repository.save(settings),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: gameKeys.settings }),
  });
}

export type GameProgress = {
  settings: GameSettings;
  xp: number;
  level: Level;
  achievements: Achievement[];
  /** Unlocked but not celebrated yet. */
  newAchievements: Achievement[];
  initialOdometerKm: number;
  recharges: readonly ScoredRecharge[];
  /** This month's challenges. */
  challenges: Challenge[];
  /** Challenges met in closed months (each worth `challengeXp`). */
  challengesDone: number;
  score: EfficiencyScore | null;
};

/** Points, level and achievements, all computed from the records; null while loading. */
export function useGameProgress(): GameProgress | null {
  const settings = useGameSettings();
  const vehicle = useVehicle();
  const recharges = useRecharges();
  const expenses = useExpenses();
  const reference = useCombustionReference();
  const reminders = useReminderStates();
  if (
    !settings.data ||
    !vehicle.data ||
    !recharges.data ||
    !expenses.data ||
    reference.data === undefined ||
    reminders === null
  ) {
    return null;
  }

  const input = {
    initialOdometerKm: vehicle.data.initialOdometerKm,
    recharges: recharges.data,
    expenses: expenses.data,
  };
  const summary = computeSummary(input);
  const usage = computeUsageBreakdown(input);
  const km = (kind: 'city' | 'highway') => usage.find((row) => row.usage === kind)?.distanceKm ?? 0;
  const comparison =
    reference.data && summary.distanceKm > 0
      ? compareWithCombustion({
          distanceKm: summary.distanceKm,
          cityKm: km('city'),
          highwayKm: km('highway'),
          electricCostCents: summary.energyCostCents,
          reference: reference.data,
        })
      : null;
  const service = reminders.find((state) => state.reminder.kind === 'service');
  const achievements = computeAchievements({
    recharges: recharges.data,
    expenses: expenses.data,
    distanceKm: summary.distanceKm,
    savedCents: comparison?.savingsCents ?? null,
    co2Kg: comparison
      ? co2AvoidedKg({ liters: comparison.liters, gridKwh: summary.energyKwh })
      : null,
    serviceOnTrack: service !== undefined && service.status !== 'overdue',
    monthsUnderBudget:
      vehicle.data.monthlyBudgetCents === undefined
        ? null
        : monthsUnderBudget({
            recharges: recharges.data,
            expenses: expenses.data,
            budgetCents: vehicle.data.monthlyBudgetCents,
            currentMonth: todayIsoDate().slice(0, 7),
          }),
  });
  const today = todayIsoDate();
  const challengeInput = {
    initialOdometerKm: vehicle.data.initialOdometerKm,
    recharges: recharges.data,
    expenses: expenses.data,
    budgetCents: vehicle.data.monthlyBudgetCents,
  };
  const challengesDone = completedChallenges(challengeInput, today);
  const xp = totalXp(recharges.data, expenses.data) + challengesDone * challengeXp;
  const seen = new Set(settings.data.seenAchievements);
  return {
    settings: settings.data,
    xp,
    level: levelFor(xp),
    achievements,
    newAchievements: achievements.filter((item) => item.unlocked && !seen.has(item.id)),
    initialOdometerKm: vehicle.data.initialOdometerKm,
    recharges: recharges.data,
    challenges: monthChallenges(challengeInput, today.slice(0, 7), today),
    challengesDone,
    score: efficiencyScore({
      initialOdometerKm: vehicle.data.initialOdometerKm,
      recharges: recharges.data,
      today,
      serviceOnTrack: service !== undefined && service.status !== 'overdue',
    }),
  };
}

/** Remembers that these achievements were celebrated. */
export function useMarkAchievementsSeen() {
  const save = useSaveGameSettings();
  return (settings: GameSettings, ids: readonly string[]) => {
    if (ids.length === 0) return;
    save.mutate({
      ...settings,
      seenAchievements: [...new Set([...settings.seenAchievements, ...ids])],
    });
  };
}
