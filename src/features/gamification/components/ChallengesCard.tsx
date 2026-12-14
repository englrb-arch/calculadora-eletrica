import { MaterialCommunityIcons } from '@expo/vector-icons';
import type { ComponentProps } from 'react';
import type { TFunction } from 'i18next';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { formatCurrency, formatNumber } from '@/shared/lib/format';
import { AppText, Card, colors, Ring, spacing } from '@/shared/ui';

import { challengeXp, type Challenge, type ChallengeKind } from '../domain/challenges';
import { useGameProgress } from '../hooks/useGame';

type IconName = ComponentProps<typeof MaterialCommunityIcons>['name'];

const icons: Record<ChallengeKind, IconName> = {
  spend: 'wallet-outline',
  consumption: 'lightning-bolt-outline',
  homeShare: 'home-lightning-bolt-outline',
  completeData: 'clipboard-check-outline',
};

/** This month's challenges with a ring each; hidden when game mode is off. */
export function ChallengesCard() {
  const { t } = useTranslation();
  const game = useGameProgress();
  if (!game || !game.settings.enabled || game.challenges.length === 0) return null;

  return (
    <Card>
      <View style={styles.header}>
        <AppText variant="subtitle" accessibilityRole="header" style={styles.title}>
          {t('game.challenges.title')}
        </AppText>
        <AppText variant="caption" color="primary">
          {t('game.challenges.reward', { xp: challengeXp })}
        </AppText>
      </View>
      {game.challenges.map((challenge) => (
        <ChallengeRow key={challenge.kind} challenge={challenge} />
      ))}
    </Card>
  );
}

function ChallengeRow({ challenge }: { challenge: Challenge }) {
  const { t } = useTranslation();
  const { kind, onTrack } = challenge;
  // Spending fills as money goes out, so it turns orange when off pace instead of green.
  const color =
    kind === 'spend'
      ? onTrack
        ? colors.primary
        : colors.warning
      : onTrack
        ? colors.success
        : colors.primary;
  const title = t(`game.challenges.kinds.${kind}`, { target: targetText(challenge) });
  const status = statusText(t, challenge);
  return (
    <View accessible accessibilityLabel={`${title}, ${status}`} style={styles.row}>
      <Ring progress={challenge.progress} color={color} size={48} strokeWidth={6}>
        <MaterialCommunityIcons
          name={onTrack && kind !== 'spend' ? 'check' : icons[kind]}
          size={20}
          color={color}
        />
      </Ring>
      <View style={styles.texts}>
        <AppText style={styles.rowTitle}>{title}</AppText>
        <AppText variant="caption" style={{ color: onTrack ? colors.success : colors.textMuted }}>
          {status}
        </AppText>
      </View>
    </View>
  );
}

function targetText({ kind, target }: Challenge): string {
  if (kind === 'spend') return formatCurrency(target);
  if (kind === 'consumption') return formatNumber(target, 1);
  return `${formatNumber(target)}%`;
}

type Translate = TFunction;

function statusText(t: Translate, { kind, current, onTrack }: Challenge): string {
  if (current === null) return t('game.challenges.waiting');
  const value =
    kind === 'spend'
      ? formatCurrency(current)
      : kind === 'consumption'
        ? formatNumber(current, 1)
        : `${formatNumber(current)}%`;
  return t(`game.challenges.status.${kind}.${onTrack ? 'ok' : 'notYet'}`, { value });
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: spacing.sm,
  },
  title: {
    flex: 1,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  texts: {
    flex: 1,
    gap: 2,
  },
  rowTitle: {
    fontWeight: '600',
  },
});
