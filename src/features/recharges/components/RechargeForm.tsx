import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useRef } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { PanelPhotoButton } from '@/features/panelPhoto';
import { formatNumber } from '@/shared/lib/format';
import { maskDateInput } from '@/shared/lib/forms/dateInput';
import { parseDecimalInput, parseIntegerInput } from '@/shared/lib/forms/numberInput';
import { AppText, Button, Card, spacing, type ChoiceOption } from '@/shared/ui';
import { FormChoiceChips } from '@/shared/ui/form/FormChoiceChips';
import { FormTextField } from '@/shared/ui/form/FormTextField';
import { translatedErrorType } from '@/shared/ui/form/useFieldErrorText';

import { energyFromBatteryPercent } from '../domain/batteryEnergy';
import { chargeLocations, type ChargeLocation } from '../domain/recharge';
import {
  batteryLossFor,
  costModes,
  createRechargeFormSchema,
  energyModes,
  type BatteryInfo,
  type CostMode,
  type EnergyMode,
  type RechargeFormInput,
  type RechargeFormValues,
} from '../domain/rechargeForm';
import { rechargeUsages, suggestUsage, type RechargeUsage } from '../domain/usage';

export type RechargeFormProps = {
  defaultValues: RechargeFormInput;
  /** The vehicle's battery, used to estimate kWh from the battery percentage. */
  battery: BatteryInfo;
  submitting: boolean;
  onSubmit: (values: RechargeFormValues) => void;
  /** Checks the odometer against other readings; returns a translated message when it doesn't fit. */
  checkOdometer: (values: RechargeFormValues) => string | null;
};

export function RechargeForm({
  defaultValues,
  battery,
  submitting,
  onSubmit,
  checkOdometer,
}: RechargeFormProps) {
  const { t } = useTranslation();
  const { control, handleSubmit, setError, setValue, getValues } = useForm<
    RechargeFormInput,
    unknown,
    RechargeFormValues
  >({
    resolver: zodResolver(createRechargeFormSchema(battery)),
    defaultValues,
  });
  const location = useWatch({ control, name: 'location' });
  const energyMode = useWatch({ control, name: 'energyMode' });
  const costMode = useWatch({ control, name: 'costMode' });
  const byBattery = energyMode === 'battery';

  // Chargers that don't show kWh rarely show the total either: price per kWh is the natural input.
  useEffect(() => {
    if (byBattery && getValues('cost') === '') setValue('costMode', 'perKwh');
  }, [byBattery, getValues, setValue]);

  // Suggest the kind of use from the car's average speed, unless the user picked another one.
  const averageSpeed = parseDecimalInput(useWatch({ control, name: 'panelAverageSpeedKmh' }));
  const usage = useWatch({ control, name: 'usage' });
  const suggestedUsage = averageSpeed ? suggestUsage(averageSpeed) : null;
  const lastSuggestion = useRef<RechargeUsage | null>(null);
  useEffect(() => {
    const current = getValues('usage');
    if (suggestedUsage && (current === '' || current === lastSuggestion.current)) {
      setValue('usage', suggestedUsage);
    }
    lastSuggestion.current = suggestedUsage;
  }, [suggestedUsage, getValues, setValue]);

  const usageOptions: ChoiceOption<RechargeUsage | ''>[] = rechargeUsages.map((value) => ({
    value,
    label: t(`recharges.usages.${value}`),
  }));
  const locationOptions: ChoiceOption<ChargeLocation>[] = chargeLocations.map((value) => ({
    value,
    label: t(`recharges.locations.${value}`),
  }));
  const energyModeOptions: ChoiceOption<EnergyMode>[] = energyModes.map((value) => ({
    value,
    label: t(`recharges.energyModes.${value}`),
  }));
  const costModeOptions: ChoiceOption<CostMode>[] = costModes.map((value) => ({
    value,
    label: t(`recharges.costModes.${value}`),
  }));

  const submit = handleSubmit((values) => {
    const odometerProblem = checkOdometer(values);
    if (odometerProblem !== null) {
      setError(
        'odometerKm',
        { type: translatedErrorType, message: odometerProblem },
        { shouldFocus: true },
      );
      return;
    }
    onSubmit(values);
  });

  const percentHint = byBattery ? undefined : t('recharges.fields.optional');

  return (
    <View style={styles.form}>
      <FormTextField
        control={control}
        name="date"
        label={t('recharges.fields.date')}
        placeholder={t('recharges.fields.datePlaceholder')}
        inputMode="numeric"
        format={maskDateInput}
      />
      <FormChoiceChips
        control={control}
        name="location"
        label={t('recharges.fields.location')}
        options={locationOptions}
      />
      <FormChoiceChips
        control={control}
        name="energyMode"
        label={t('recharges.fields.energyMode')}
        options={energyModeOptions}
      />
      {!byBattery && (
        <FormTextField
          control={control}
          name="energyKwh"
          label={t('recharges.fields.energy')}
          placeholder={t('recharges.fields.energyPlaceholder')}
          hint={t('recharges.fields.energyHint')}
          inputMode="decimal"
        />
      )}
      <View style={styles.row}>
        <View style={styles.rowItem}>
          <FormTextField
            control={control}
            name="startPercent"
            label={t('recharges.fields.startPercent')}
            hint={percentHint}
            inputMode="numeric"
          />
        </View>
        <View style={styles.rowItem}>
          <FormTextField
            control={control}
            name="endPercent"
            label={t('recharges.fields.endPercent')}
            hint={percentHint}
            inputMode="numeric"
          />
        </View>
      </View>
      {byBattery && <BatteryEnergyPreview control={control} battery={battery} />}
      {location !== 'free' && (
        <>
          <FormChoiceChips
            control={control}
            name="costMode"
            label={t('recharges.fields.costMode')}
            options={costModeOptions}
          />
          {costMode === 'total' ? (
            <FormTextField
              key="total"
              control={control}
              name="cost"
              label={t('recharges.fields.costTotal')}
              placeholder={t('recharges.fields.costTotalPlaceholder')}
              inputMode="decimal"
            />
          ) : (
            <FormTextField
              key="perKwh"
              control={control}
              name="cost"
              label={t('recharges.fields.costPerKwh')}
              placeholder={t('recharges.fields.costPerKwhPlaceholder')}
              inputMode="decimal"
            />
          )}
        </>
      )}
      <FormTextField
        control={control}
        name="odometerKm"
        label={t('recharges.fields.odometer')}
        placeholder={t('recharges.fields.odometerPlaceholder')}
        inputMode="numeric"
      />

      <View style={styles.section}>
        <AppText variant="subtitle" accessibilityRole="header">
          {t('recharges.fields.panelTitle')}
        </AppText>
        <AppText variant="caption" color="textMuted">
          {t('recharges.fields.panelIntro')}
        </AppText>
      </View>
      <PanelPhotoButton
        onRead={(values) => {
          for (const [field, value] of Object.entries(values) as [keyof typeof values, string][]) {
            setValue(field, value, { shouldValidate: true, shouldDirty: true });
          }
        }}
      />
      <View style={styles.row}>
        <View style={styles.rowItem}>
          <FormTextField
            control={control}
            name="panelDistanceKm"
            label={t('recharges.fields.panelDistance')}
            placeholder={t('recharges.fields.panelDistancePlaceholder')}
            inputMode="decimal"
          />
        </View>
        <View style={styles.rowItem}>
          <FormTextField
            control={control}
            name="panelConsumptionKwhPer100Km"
            label={t('recharges.fields.panelConsumption')}
            placeholder={t('recharges.fields.panelConsumptionPlaceholder')}
            inputMode="decimal"
          />
        </View>
      </View>
      <View style={styles.row}>
        <View style={styles.rowItem}>
          <FormTextField
            control={control}
            name="panelAverageSpeedKmh"
            label={t('recharges.fields.panelSpeed')}
            placeholder={t('recharges.fields.panelSpeedPlaceholder')}
            inputMode="decimal"
          />
        </View>
        <View style={styles.rowItem}>
          <FormTextField
            control={control}
            name="panelAcPercent"
            label={t('recharges.fields.panelAc')}
            placeholder={t('recharges.fields.panelAcPlaceholder')}
            inputMode="numeric"
          />
        </View>
      </View>
      <FormChoiceChips
        control={control}
        name="usage"
        label={t('recharges.fields.usage')}
        options={usageOptions}
        clearTo=""
      />
      <AppText variant="caption" color="textMuted">
        {suggestedUsage && usage === suggestedUsage
          ? t('recharges.fields.usageSuggested', { speed: formatNumber(averageSpeed ?? 0) })
          : t('recharges.fields.usageHint')}
      </AppText>
      <Button label={t('common.save')} loading={submitting} onPress={() => void submit()} />
    </View>
  );
}

/** Shows, as the user types, how the battery percentage becomes kWh. */
function BatteryEnergyPreview({
  control,
  battery,
}: {
  control: RechargeFormControl;
  battery: BatteryInfo;
}) {
  const { t } = useTranslation();
  const start = parseIntegerInput(useWatch({ control, name: 'startPercent' }));
  const end = parseIntegerInput(useWatch({ control, name: 'endPercent' }));
  const location = useWatch({ control, name: 'location' });
  const ready = start !== null && end !== null && start <= 100 && end <= 100 && end > start;

  if (!ready) {
    return (
      <AppText variant="caption" color="textMuted">
        {t('recharges.batteryEstimate.missing')}
      </AppText>
    );
  }

  const loss = batteryLossFor(battery, location);
  const energy = energyFromBatteryPercent({
    capacityKwh: battery.capacityKwh,
    chargingLossPercent: loss.percent,
    startPercent: start,
    endPercent: end,
  });
  return (
    <Card accessibilityLiveRegion="polite">
      <AppText>
        {t('recharges.batteryEstimate.formula', {
          capacity: formatNumber(battery.capacityKwh, 1),
          start,
          end,
          battery: formatNumber(energy.batteryKwh, 1),
        })}
      </AppText>
      <AppText variant="caption" color="textMuted">
        {loss.measured
          ? t('recharges.batteryEstimate.gridMeasured', {
              grid: formatNumber(energy.gridKwh, 1),
              loss: loss.percent,
              location: t(`recharges.locationsIn.${location}`),
            })
          : t('recharges.batteryEstimate.grid', {
              grid: formatNumber(energy.gridKwh, 1),
              loss: loss.percent,
            })}
      </AppText>
    </Card>
  );
}

type RechargeFormControl = ReturnType<
  typeof useForm<RechargeFormInput, unknown, RechargeFormValues>
>['control'];

const styles = StyleSheet.create({
  form: {
    gap: spacing.md,
  },
  row: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  rowItem: {
    flex: 1,
  },
  section: {
    gap: spacing.xs,
    marginTop: spacing.sm,
  },
});
