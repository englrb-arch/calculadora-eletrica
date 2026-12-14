import { useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { chargingLossOf, useVehicle, VehicleRequiredState } from '@/features/vehicle';
import { formatNumber } from '@/shared/lib/format';
import { todayIsoDate } from '@/shared/lib/forms/dateInput';
import { createId } from '@/shared/lib/id';
import {
  AppText,
  ConfirmDeleteButton,
  EmptyState,
  ErrorState,
  LoadingState,
  spacing,
} from '@/shared/ui';

import { measureChargingLoss } from '../domain/chargingLoss';
import type { Recharge } from '../domain/recharge';
import { learnHabits } from '../domain/habits';
import { previousOdometerKm, validateOdometerReading } from '../domain/odometer';
import { formatDuration } from '../domain/session';
import {
  energyModeOf,
  sortNewestFirst,
  toRecharge,
  toRechargeFormInput,
  type RechargeFormInput,
  type RechargeFormValues,
} from '../domain/rechargeForm';
import type { ChargeDraft } from './ChargeTimer';
import { useDeleteRecharge, useRecharges, useSaveRecharge } from '../hooks/useRecharges';
import { RechargeForm } from './RechargeForm';

export type RechargeEditorProps = {
  /** Omit to create a new recharge. */
  rechargeId?: string;
  /** Called after a successful save or delete. */
  onDone: () => void;
  /** Values to start a new recharge with (e.g. from the charge timer). */
  draft?: ChargeDraft;
  /** Shown after a new recharge is saved (e.g. a reward); it calls `done` to leave. */
  renderAfterSave?: (recharge: Recharge, done: () => void) => ReactNode;
};

/** Creates, edits or deletes a recharge. */
export function RechargeEditor({
  rechargeId,
  onDone,
  draft,
  renderAfterSave,
}: RechargeEditorProps) {
  const { t } = useTranslation();
  const vehicle = useVehicle();
  const recharges = useRecharges();
  const save = useSaveRecharge();
  const remove = useDeleteRecharge();
  const [saved, setSaved] = useState<Recharge | null>(null);

  if (saved && renderAfterSave) return renderAfterSave(saved, onDone);
  if (vehicle.isPending || recharges.isPending) return <LoadingState />;
  if (vehicle.isError || recharges.isError) {
    return (
      <ErrorState
        error={vehicle.error ?? recharges.error}
        onRetry={() => {
          void vehicle.refetch();
          void recharges.refetch();
        }}
      />
    );
  }
  if (vehicle.data === null) return <VehicleRequiredState />;

  const currentVehicle = vehicle.data;
  const existing = rechargeId ? recharges.data.find((item) => item.id === rechargeId) : undefined;
  if (rechargeId !== undefined && existing === undefined) {
    return <EmptyState title={t('common.errorTitle')} message={t('recharges.notFound')} />;
  }

  const [lastRecharge] = sortNewestFirst(recharges.data);
  // Learned from the other recharges, to fill the usual values.
  const habits = learnHabits(recharges.data.filter((item) => item.id !== existing?.id));
  const previousKm = previousOdometerKm(recharges.data, currentVehicle.initialOdometerKm, existing);

  const checkOdometer = (values: RechargeFormValues) => {
    const issue = validateOdometerReading(
      { id: existing?.id, date: values.date, odometerKm: values.odometerKm },
      recharges.data,
      currentVehicle.initialOdometerKm,
    );
    return issue && t(`recharges.odometer.${issue.code}`, { limit: formatNumber(issue.limitKm) });
  };

  const handleSubmit = (values: RechargeFormValues) => {
    const recharge = toRecharge(values, {
      id: existing?.id ?? createId(),
      vehicleId: currentVehicle.id,
    });
    save.mutate(recharge, {
      onSuccess: () => (renderAfterSave && !existing ? setSaved(recharge) : onDone()),
    });
  };

  return (
    <View style={styles.container}>
      <RechargeForm
        defaultValues={withDraft(
          toRechargeFormInput(
            existing ?? null,
            todayIsoDate(),
            lastRecharge ? energyModeOf(lastRecharge) : undefined,
            currentVehicle.homePriceCentsPerKwh,
            previousKm,
            habits,
          ),
          existing ? undefined : draft,
        )}
        previousOdometerKm={previousKm}
        habits={habits}
        homePriceCentsPerKwh={currentVehicle.homePriceCentsPerKwh}
        battery={{
          capacityKwh: currentVehicle.batteryCapacityKwh,
          chargingLossPercent: chargingLossOf(currentVehicle),
          measuredLoss: measureChargingLoss(
            recharges.data.filter((item) => item.id !== existing?.id),
            currentVehicle.batteryCapacityKwh,
          ).byLocation,
        }}
        submitting={save.isPending}
        onSubmit={handleSubmit}
        checkOdometer={checkOdometer}
      />
      {save.isError && (
        <AppText color="danger" accessibilityLiveRegion="polite">
          {t('recharges.saveFailed')}
        </AppText>
      )}

      {existing !== undefined && (
        <ConfirmDeleteButton
          label={t('recharges.delete')}
          confirmLabel={t('recharges.confirmDelete')}
          loading={remove.isPending}
          onConfirm={() => remove.mutate(existing.id, { onSuccess: onDone })}
        />
      )}
      {remove.isError && (
        <AppText color="danger" accessibilityLiveRegion="polite">
          {t('recharges.deleteFailed')}
        </AppText>
      )}
    </View>
  );
}

/** A new recharge started from the charge timer: battery % mode with its values. */
function withDraft(input: RechargeFormInput, draft?: ChargeDraft): RechargeFormInput {
  if (!draft) return input;
  const byBattery = draft.startPercent !== undefined && draft.endPercent !== undefined;
  return {
    ...input,
    ...(byBattery && {
      energyMode: 'battery' as const,
      costMode: input.cost === '' ? ('perKwh' as const) : input.costMode,
      startPercent: String(draft.startPercent),
      endPercent: String(draft.endPercent),
    }),
    ...(draft.durationMinutes !== undefined && {
      durationMinutes: formatDuration(draft.durationMinutes),
    }),
  };
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.md,
  },
});
