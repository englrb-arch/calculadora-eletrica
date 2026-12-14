import { zodResolver } from '@hookform/resolvers/zod';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Pressable, StyleSheet, View } from 'react-native';

import { PanelPhotoButton } from '@/features/panelPhoto';
import { formatCurrency, formatNumber } from '@/shared/lib/format';
import { maskDateInput } from '@/shared/lib/forms/dateInput';
import { parseDecimalInput, parseIntegerInput } from '@/shared/lib/forms/numberInput';
import {
  AppText,
  Button,
  Card,
  colors,
  minTouchSize,
  spacing,
  TextField,
  type ChoiceOption,
} from '@/shared/ui';
import { FormChoiceChips } from '@/shared/ui/form/FormChoiceChips';
import { FormTextField } from '@/shared/ui/form/FormTextField';
import { translatedErrorType } from '@/shared/ui/form/useFieldErrorText';

import { energyFromBatteryPercent } from '../domain/batteryEnergy';
import { lastPriceFor, type RechargeHabits } from '../domain/habits';
import { chargeLocations, type ChargeLocation } from '../domain/recharge';
import {
  batteryLossFor,
  costModes,
  createRechargeFormSchema,
  energyModes,
  formatUnitPrice,
  type BatteryInfo,
  type CostMode,
  type EnergyMode,
  type RechargeFormInput,
  type RechargeFormValues,
} from '../domain/rechargeForm';
import { chargerTypes, type ChargerType } from '../domain/session';
import { rechargeUsages, suggestUsage, type RechargeUsage } from '../domain/usage';

export type RechargeFormProps = {
  defaultValues: RechargeFormInput;
  /** Odometer of the recharge before this one; lets the user type the km driven instead. */
  previousOdometerKm?: number;
  /** What the user usually does: suggestions for the charger type, station and price. */
  habits?: RechargeHabits;
  /** Price per kWh at home, from Settings; fills the cost when the location is home. */
  homePriceCentsPerKwh?: number;
  /** The vehicle's battery, used to estimate kWh from the battery percentage. */
  battery: BatteryInfo;
  submitting: boolean;
  onSubmit: (values: RechargeFormValues) => void;
  /** Checks the odometer against other readings; returns a translated message when it doesn't fit. */
  checkOdometer: (values: RechargeFormValues) => string | null;
};

export function RechargeForm({
  defaultValues,
  previousOdometerKm,
  habits,
  homePriceCentsPerKwh,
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
  const getOdometer = useCallback(() => getValues('odometerKm'), [getValues]);

  // The home tariff fills the price per kWh at home and leaves when another location is picked.
  const tariff = homePriceCentsPerKwh === undefined ? null : formatUnitPrice(homePriceCentsPerKwh);
  const cost = useWatch({ control, name: 'cost' });
  const tariffApplied =
    tariff !== null && location === 'home' && costMode === 'perKwh' && cost === tariff;
  const previousLocation = useRef(location);
  useEffect(() => {
    if (tariff === null || previousLocation.current === location) return;
    previousLocation.current = location;
    if (location === 'home' && getValues('cost') === '') {
      setValue('costMode', 'perKwh');
      setValue('cost', tariff);
    } else if (location !== 'home' && getValues('cost') === tariff) {
      setValue('cost', '');
    }
  }, [location, tariff, getValues, setValue]);

  // The charger type follows the location (home is usually AC), unless the user picked another.
  const lastTypeLocation = useRef(location);
  useEffect(() => {
    if (!habits || lastTypeLocation.current === location) return;
    const before = habits.chargerTypeByLocation[lastTypeLocation.current] ?? '';
    lastTypeLocation.current = location;
    if (getValues('chargerType') === before) {
      setValue('chargerType', habits.chargerTypeByLocation[location] ?? '');
    }
  }, [location, habits, getValues, setValue]);

  const stationName = useWatch({ control, name: 'stationName' });
  const knownStations = (habits?.stationsByLocation[location] ?? []).filter(
    (name) => name.toLocaleLowerCase('pt-BR') !== stationName.trim().toLocaleLowerCase('pt-BR'),
  );
  const lastPrice =
    habits && location !== 'home' && location !== 'free'
      ? lastPriceFor(habits, location, stationName)
      : undefined;
  const lastPriceText = lastPrice === undefined ? null : formatUnitPrice(lastPrice);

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
  const chargerTypeOptions: ChoiceOption<ChargerType | ''>[] = chargerTypes.map((value) => ({
    value,
    label: t(`recharges.chargerTypes.${value}`),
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
      <OdometerFields
        control={control}
        setValue={setValue}
        getOdometer={getOdometer}
        previousKm={previousOdometerKm}
      />
      {location !== 'home' && (
        <FormTextField
          control={control}
          name="stationName"
          label={t('recharges.fields.station')}
          placeholder={t('recharges.fields.stationPlaceholder')}
          hint={t('recharges.fields.stationHint')}
        />
      )}
      {location !== 'home' && knownStations.length > 0 && (
        <View style={styles.chips}>
          {knownStations.map((name) => (
            <SuggestionChip
              key={name}
              label={name}
              accessibilityLabel={t('recharges.fields.useStation', { name })}
              onPress={() => setValue('stationName', name, { shouldDirty: true })}
            />
          ))}
        </View>
      )}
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
              hint={tariffApplied ? t('recharges.fields.homeTariffApplied') : undefined}
              inputMode="decimal"
            />
          )}
          {lastPriceText !== null && !(costMode === 'perKwh' && cost === lastPriceText) && (
            <SuggestionChip
              label={t('recharges.fields.useLastPrice', {
                price: formatCurrency(lastPrice ?? 0),
              })}
              onPress={() => {
                setValue('costMode', 'perKwh');
                setValue('cost', lastPriceText, { shouldValidate: true, shouldDirty: true });
              }}
            />
          )}
        </>
      )}
      <View style={styles.section}>
        <AppText variant="subtitle" accessibilityRole="header">
          {t('recharges.fields.sessionTitle')}
        </AppText>
        <AppText variant="caption" color="textMuted">
          {t('recharges.fields.sessionIntro')}
        </AppText>
      </View>
      <FormChoiceChips
        control={control}
        name="chargerType"
        label={t('recharges.fields.chargerType')}
        options={chargerTypeOptions}
        clearTo=""
      />
      <FormTextField
        control={control}
        name="durationMinutes"
        label={t('recharges.fields.duration')}
        placeholder={t('recharges.fields.durationPlaceholder')}
        hint={t('recharges.fields.durationHint')}
        autoCapitalize="none"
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

/**
 * Odometer and "km driven since the last recharge", kept in step: typing one updates the other.
 * The car panel's km fill it in while the odometer still shows the last reading.
 */
function OdometerFields({
  control,
  setValue,
  getOdometer,
  previousKm,
}: {
  control: RechargeFormControl;
  setValue: RechargeFormSetValue;
  getOdometer: () => string;
  previousKm?: number;
}) {
  const { t } = useTranslation();
  const odometerText = useWatch({ control, name: 'odometerKm' });
  const panelDistance = parseDecimalInput(useWatch({ control, name: 'panelDistanceKm' }));
  const odometer = parseIntegerInput(odometerText);

  // What the user typed in "km driven" stays while it still matches the odometer; once the
  // odometer is typed directly, the km driven follow it.
  const [distanceText, setDistanceText] = useState('');
  const typedKm = parseIntegerInput(distanceText);
  const matchesOdometer =
    previousKm !== undefined && odometer !== null && previousKm + (typedKm ?? 0) === odometer;
  const derived =
    previousKm !== undefined && odometer !== null && odometer > previousKm
      ? String(odometer - previousKm)
      : '';
  const distance = matchesOdometer ? distanceText : derived;

  // The panel's trip km, read by photo or typed, fill the odometer while it's still at the last
  // reading (or at the one the panel km filled before).
  const appliedPanelKm = useRef<number | null>(null);
  useEffect(() => {
    if (previousKm === undefined || !panelDistance) return;
    const current = parseIntegerInput(getOdometer());
    const untouched =
      current === previousKm ||
      (appliedPanelKm.current !== null && current === previousKm + appliedPanelKm.current);
    if (!untouched) return;
    appliedPanelKm.current = Math.round(panelDistance);
    setValue('odometerKm', String(previousKm + appliedPanelKm.current), { shouldValidate: true });
  }, [panelDistance, previousKm, setValue, getOdometer]);
  const fromPanel =
    previousKm !== undefined &&
    !!panelDistance &&
    Math.round(panelDistance) > 0 &&
    odometer === previousKm + Math.round(panelDistance) &&
    distanceText === '';

  if (previousKm === undefined) {
    return (
      <FormTextField
        control={control}
        name="odometerKm"
        label={t('recharges.fields.odometer')}
        placeholder={t('recharges.fields.odometerPlaceholder')}
        inputMode="numeric"
      />
    );
  }

  const unchanged = odometer === previousKm;
  return (
    <View style={styles.odometer}>
      <View style={styles.row}>
        <View style={styles.rowItem}>
          <TextField
            label={t('recharges.fields.distanceSinceLast')}
            placeholder={t('recharges.fields.distanceSinceLastPlaceholder')}
            inputMode="numeric"
            value={distance}
            onChangeText={(text) => {
              setDistanceText(text);
              appliedPanelKm.current = null;
              const km = parseIntegerInput(text);
              setValue('odometerKm', String(previousKm + (km ?? 0)), { shouldValidate: true });
            }}
          />
        </View>
        <View style={styles.rowItem}>
          <FormTextField
            control={control}
            name="odometerKm"
            label={t('recharges.fields.odometer')}
            placeholder={t('recharges.fields.odometerPlaceholder')}
            inputMode="numeric"
          />
        </View>
      </View>
      <AppText
        variant="caption"
        color={unchanged ? 'warning' : 'textMuted'}
        accessibilityLiveRegion="polite">
        {unchanged
          ? t('recharges.fields.odometerUnchanged', { km: formatNumber(previousKm) })
          : fromPanel
            ? t('recharges.fields.odometerFromPanel', { km: formatNumber(previousKm) })
            : t('recharges.fields.odometerHint', { km: formatNumber(previousKm) })}
      </AppText>
    </View>
  );
}

/** A tappable suggestion that fills a field with something used before. */
function SuggestionChip({
  label,
  accessibilityLabel,
  onPress,
}: {
  label: string;
  accessibilityLabel?: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      onPress={onPress}
      style={({ pressed }) => [styles.suggestion, pressed && styles.suggestionPressed]}>
      <MaterialCommunityIcons name="history" size={16} color={colors.primary} />
      <AppText variant="caption" color="primary">
        {label}
      </AppText>
    </Pressable>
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

type RechargeFormMethods = ReturnType<
  typeof useForm<RechargeFormInput, unknown, RechargeFormValues>
>;
type RechargeFormControl = RechargeFormMethods['control'];
type RechargeFormSetValue = RechargeFormMethods['setValue'];

const styles = StyleSheet.create({
  form: {
    gap: spacing.md,
  },
  odometer: {
    gap: spacing.xs,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginTop: -spacing.sm,
  },
  suggestion: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: spacing.xs,
    minHeight: minTouchSize - 8,
    paddingHorizontal: spacing.md,
    borderRadius: 999,
    backgroundColor: colors.primarySoft,
  },
  suggestionPressed: {
    opacity: 0.7,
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
