import { useCombustionReference } from '@/features/dashboard';
import { useExpenses } from '@/features/expenses';
import { useRecharges } from '@/features/recharges';
import { useVehicle } from '@/features/vehicle';
import { todayIsoDate } from '@/shared/lib/forms/dateInput';

import { recapMonths, type RecapInput } from '../domain/recap';

/** What the recaps need, plus the closed months that have records (newest first). */
export function useRecapData(): { input: RecapInput; months: string[] } | null {
  const vehicle = useVehicle();
  const recharges = useRecharges();
  const expenses = useExpenses();
  const reference = useCombustionReference();
  if (!vehicle.data || !recharges.data || !expenses.data || reference.data === undefined) {
    return null;
  }
  const input: RecapInput = {
    initialOdometerKm: vehicle.data.initialOdometerKm,
    recharges: recharges.data,
    expenses: expenses.data,
    reference: reference.data,
    budgetCents: vehicle.data.monthlyBudgetCents,
  };
  return { input, months: recapMonths(input, todayIsoDate().slice(0, 7)) };
}

/** "novembro de 2026". */
export function monthName(month: string): string {
  const [year, monthNumber] = month.split('-').map(Number) as [number, number];
  return new Date(Date.UTC(year, monthNumber - 1, 15)).toLocaleDateString('pt-BR', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  });
}
