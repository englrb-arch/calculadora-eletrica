import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { AnimatedNumber, AppText, BarCompare, Card, colors, Disclosure, Gauge } from '@/shared/ui';

import type { EfficiencyScore } from '../domain/score';
import { useGameProgress } from '../hooks/useGame';

function grade(total: number): { key: 'excellent' | 'great' | 'good' | 'improve'; color: string } {
  if (total >= 85) return { key: 'excellent', color: colors.success };
  if (total >= 70) return { key: 'great', color: colors.primary };
  if (total >= 50) return { key: 'good', color: colors.accent };
  return { key: 'improve', color: colors.warning };
}

/** The 0–100 efficiency grade as a meter, with what makes it and a tip for the weakest part. */
export function ScoreCard() {
  const game = useGameProgress();
  if (!game || !game.settings.enabled || !game.score) return null;
  return <ScoreView score={game.score} />;
}

function ScoreView({ score }: { score: EfficiencyScore }) {
  const { t } = useTranslation();
  const { key, color } = grade(score.total);
  return (
    <Card>
      <AppText variant="subtitle" accessibilityRole="header">
        {t('game.score.title')}
      </AppText>
      <View
        accessible
        accessibilityLabel={t('game.score.label', {
          total: score.total,
          grade: t(`game.score.grades.${key}`),
        })}
        style={styles.gauge}>
        <Gauge value={score.total / 100} color={color} width={220}>
          <AnimatedNumber style={styles.total} value={score.total} duration={1000} />
          <AppText variant="caption" style={{ color }}>
            {t(`game.score.grades.${key}`)}
          </AppText>
        </Gauge>
      </View>
      <AppText variant="caption" color="textMuted" style={styles.tip}>
        {t(`game.score.tips.${score.weakest}`)}
      </AppText>
      <Disclosure label={t('game.score.breakdown')}>
        <BarCompare
          rows={score.parts.map((part) => ({
            key: part.part,
            label: t(`game.score.parts.${part.part}`),
            value: part.points,
            valueLabel: `${part.points} / ${part.max}`,
            color,
          }))}
        />
        <AppText variant="caption" color="textMuted">
          {t('game.score.note')}
        </AppText>
      </Disclosure>
    </Card>
  );
}

const styles = StyleSheet.create({
  gauge: {
    alignItems: 'center',
  },
  total: {
    fontSize: 44,
    lineHeight: 48,
    fontWeight: '900',
  },
  tip: {
    textAlign: 'center',
    fontWeight: '400',
  },
});
