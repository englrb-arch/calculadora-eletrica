import { useTranslation } from 'react-i18next';
import { FlatList, StyleSheet, View } from 'react-native';

import { useVehicle, VehicleRequiredState } from '@/features/vehicle';
import { Button, EmptyState, ErrorState, LoadingState, spacing } from '@/shared/ui';

import { sortNewestFirst } from '../domain/rechargeForm';
import { useRecharges } from '../hooks/useRecharges';
import { RechargeListItem } from './RechargeListItem';

export type RechargesOverviewProps = {
  onAdd: () => void;
  onSelect: (id: string) => void;
  onSetupVehicle: () => void;
  /** Opens the "when does the charge end" calculator. */
  onOpenTimer?: () => void;
};

/** The recharge history, or what to do first when there is none. */
export function RechargesOverview({
  onAdd,
  onSelect,
  onSetupVehicle,
  onOpenTimer,
}: RechargesOverviewProps) {
  const { t } = useTranslation();
  const vehicle = useVehicle();
  const recharges = useRecharges();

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
  if (vehicle.data === null) return <VehicleRequiredState onSetupVehicle={onSetupVehicle} />;
  if (recharges.data.length === 0) {
    return (
      <EmptyState
        title={t('recharges.emptyTitle')}
        message={t('recharges.emptyMessage')}
        action={<Button label={t('recharges.addFirst')} onPress={onAdd} />}
      />
    );
  }

  return (
    <FlatList
      data={sortNewestFirst(recharges.data)}
      keyExtractor={(item) => item.id}
      renderItem={({ item }) => <RechargeListItem recharge={item} onPress={onSelect} />}
      ListHeaderComponent={
        <View style={styles.header}>
          <Button label={t('recharges.add')} onPress={onAdd} />
          {onOpenTimer && (
            <Button label={t('chargeTimer.open')} variant="secondary" onPress={onOpenTimer} />
          )}
        </View>
      }
      contentContainerStyle={styles.list}
    />
  );
}

const styles = StyleSheet.create({
  header: {
    gap: spacing.sm,
  },
  list: {
    gap: spacing.sm,
    padding: spacing.md,
  },
});
