import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useMutation } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import type { TFunction } from 'i18next';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { formatNumber } from '@/shared/lib/format';
import {
  CurrentPositionError,
  getCurrentPosition,
  type Coordinates,
} from '@/shared/lib/location/currentPosition';
import {
  AppText,
  Button,
  colors,
  minTouchSize,
  SegmentedControl,
  spacing,
  TextField,
} from '@/shared/ui';

import { formatTravelTime, type Place, type RouteSummary } from '../domain/place';
import { RouteServiceError, useRouteService } from '../services/routeService';

export type RouteFinderProps = {
  /** Called with the driving distance once origin and destination are known. */
  onRoute: (route: RouteSummary, destination: Place) => void;
};

type OriginMode = 'here' | 'city';

/** Finds the destination (and origin) by name and gets the driving distance, like a maps app. */
export function RouteFinder({ onRoute }: RouteFinderProps) {
  const { t } = useTranslation();
  const service = useRouteService();
  const [destination, setDestination] = useState<Place | null>(null);
  const [originMode, setOriginMode] = useState<OriginMode>('here');
  const [originPlace, setOriginPlace] = useState<Place | null>(null);

  const route = useMutation({
    mutationFn: async ({ to, from }: { to: Place; from: Coordinates | null }) => {
      const origin = from ?? (await getCurrentPosition());
      return service.route(origin, to);
    },
    onSuccess: (summary, { to }) => onRoute(summary, to),
  });
  const { mutate } = route;

  // Recalculate whenever both ends are known.
  useEffect(() => {
    if (!destination) return;
    if (originMode === 'city' && !originPlace) return;
    mutate({ to: destination, from: originMode === 'city' ? originPlace : null });
  }, [destination, originMode, originPlace, mutate]);

  return (
    <View style={styles.container}>
      <PlaceSearch
        label={t('routes.destination')}
        placeholder={t('routes.destinationPlaceholder')}
        selected={destination}
        onSelect={setDestination}
      />
      <SegmentedControl
        label={t('routes.origin')}
        options={[
          { value: 'here', label: t('routes.originHere') },
          { value: 'city', label: t('routes.originCity') },
        ]}
        value={originMode}
        onChange={setOriginMode}
      />
      {originMode === 'city' && (
        <PlaceSearch
          label={t('routes.originField')}
          placeholder={t('routes.originPlaceholder')}
          selected={originPlace}
          onSelect={setOriginPlace}
        />
      )}
      {route.isPending && (
        <AppText variant="caption" color="textMuted" accessibilityLiveRegion="polite">
          {t('routes.calculating')}
        </AppText>
      )}
      {route.isSuccess && destination && (
        <View
          accessible
          accessibilityLiveRegion="polite"
          accessibilityLabel={t('routes.result', {
            km: formatNumber(route.data.distanceKm),
            time: formatTravelTime(route.data.durationMinutes),
            name: destination.name,
          })}
          style={styles.result}>
          <MaterialCommunityIcons name="map-marker-distance" size={20} color={colors.primary} />
          <AppText style={styles.resultText}>
            {t('routes.result', {
              km: formatNumber(route.data.distanceKm),
              time: formatTravelTime(route.data.durationMinutes),
              name: destination.name,
            })}
          </AppText>
        </View>
      )}
      {route.isError && (
        <AppText variant="caption" color="danger" accessibilityLiveRegion="polite">
          {errorText(t, route.error)}
        </AppText>
      )}
      <AppText variant="caption" color="textMuted" style={styles.regular}>
        {t('routes.attribution')}
      </AppText>
    </View>
  );
}

function PlaceSearch({
  label,
  placeholder,
  selected,
  onSelect,
}: {
  label: string;
  placeholder: string;
  selected: Place | null;
  onSelect: (place: Place | null) => void;
}) {
  const { t } = useTranslation();
  const service = useRouteService();
  const [query, setQuery] = useState('');
  const search = useMutation({ mutationFn: (text: string) => service.searchPlaces(text) });

  if (selected) {
    return (
      <View style={styles.selected}>
        <MaterialCommunityIcons name="map-marker" size={20} color={colors.primary} />
        <View style={styles.placeTexts}>
          <AppText variant="caption" color="textMuted">
            {label}
          </AppText>
          <AppText style={styles.placeName}>{selected.name}</AppText>
          {selected.detail !== '' && (
            <AppText variant="caption" color="textMuted" style={styles.regular}>
              {selected.detail}
            </AppText>
          )}
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('routes.change', { label })}
          onPress={() => {
            onSelect(null);
            search.reset();
          }}
          style={({ pressed }) => [styles.change, pressed && styles.pressed]}>
          <AppText variant="caption" color="primary">
            {t('routes.changeShort')}
          </AppText>
        </Pressable>
      </View>
    );
  }

  const run = () => {
    if (query.trim().length >= 2) search.mutate(query.trim());
  };

  return (
    <View style={styles.search}>
      <View style={styles.searchRow}>
        <View style={styles.searchInput}>
          <TextField
            label={label}
            placeholder={placeholder}
            value={query}
            onChangeText={setQuery}
            returnKeyType="search"
            onSubmitEditing={run}
            autoCorrect={false}
          />
        </View>
        <Button
          label={t('routes.search')}
          variant="secondary"
          loading={search.isPending}
          onPress={run}
          style={styles.searchButton}
        />
      </View>
      {search.isError && (
        <AppText variant="caption" color="danger">
          {errorText(t, search.error)}
        </AppText>
      )}
      {search.isSuccess && search.data.length === 0 && (
        <AppText variant="caption" color="textMuted">
          {t('routes.notFound')}
        </AppText>
      )}
      {search.isSuccess &&
        search.data.map((place) => (
          <Pressable
            key={place.id}
            accessibilityRole="button"
            accessibilityLabel={[place.name, place.detail].filter(Boolean).join(', ')}
            onPress={() => onSelect(place)}
            style={({ pressed }) => [styles.option, pressed && styles.pressed]}>
            <MaterialCommunityIcons name="map-marker-outline" size={20} color={colors.textMuted} />
            <View style={styles.placeTexts}>
              <AppText style={styles.placeName}>{place.name}</AppText>
              {place.detail !== '' && (
                <AppText variant="caption" color="textMuted" style={styles.regular}>
                  {place.detail}
                </AppText>
              )}
            </View>
          </Pressable>
        ))}
    </View>
  );
}

type Translate = TFunction;

function errorText(t: Translate, error: Error): string {
  if (error instanceof CurrentPositionError) return t(`routes.errors.position_${error.reason}`);
  if (error instanceof RouteServiceError) return t(`routes.errors.${error.reason}`);
  return t('routes.errors.network');
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.md,
  },
  search: {
    gap: spacing.sm,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: spacing.sm,
  },
  searchInput: {
    flex: 1,
  },
  searchButton: {
    minHeight: minTouchSize,
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    minHeight: minTouchSize,
    paddingVertical: spacing.xs,
    borderBottomWidth: 1,
    borderBottomColor: colors.divider,
  },
  selected: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.sm,
    borderRadius: 12,
    backgroundColor: colors.primarySoft,
  },
  placeTexts: {
    flex: 1,
    gap: 2,
  },
  placeName: {
    fontWeight: '600',
  },
  change: {
    minHeight: minTouchSize,
    justifyContent: 'center',
    paddingHorizontal: spacing.sm,
  },
  result: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  resultText: {
    flex: 1,
    fontWeight: '600',
  },
  regular: {
    fontWeight: '400',
  },
  pressed: {
    opacity: 0.6,
  },
});
