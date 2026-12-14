import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useEffect, useState, type ComponentProps } from 'react';
import type { TFunction } from 'i18next';
import { useTranslation } from 'react-i18next';
import {
  AccessibilityInfo,
  Animated,
  Easing,
  Pressable,
  StyleSheet,
  View,
  type LayoutChangeEvent,
} from 'react-native';

import { formatCurrency, formatDate, formatNumber } from '@/shared/lib/format';
import {
  AppText,
  Button,
  Confetti,
  LoadingState,
  spacing,
  storyBackgrounds,
  storyText,
  storyTrack,
} from '@/shared/ui';

import { monthRecap, type MonthRecap } from '../domain/recap';
import { useGameSettings, useSaveGameSettings } from '../hooks/useGame';
import { monthName, useRecapData } from '../hooks/useRecap';

type IconName = ComponentProps<typeof MaterialCommunityIcons>['name'];

type Story = {
  icon: IconName;
  kicker: string;
  headline: string;
  lines: string[];
};

const storyMs = 6000;

/** A month told in five full-screen cards: tap right to go on, left to go back. */
export function RecapStories({ month, onClose }: { month: string; onClose: () => void }) {
  const { t } = useTranslation();
  const data = useRecapData();
  const settings = useGameSettings();
  const save = useSaveGameSettings();
  const [index, setIndex] = useState(0);
  const [width, setWidth] = useState(0);
  const [reduceMotion, setReduceMotion] = useState(false);
  const [progress] = useState(() => new Animated.Value(0));

  const stories = data ? buildStories(t, monthRecap(data.input, month)) : [];
  const last = Math.max(0, stories.length - 1);

  // Opening a recap counts as seen, so the dashboard stops announcing it.
  const current = settings.data;
  useEffect(() => {
    if (current && (current.lastRecapSeen ?? '') < month) {
      save.mutate({ ...current, lastRecapSeen: month });
    }
    // Once per recap opened.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [current === undefined, month]);

  useEffect(() => {
    void AccessibilityInfo.isReduceMotionEnabled().then(setReduceMotion);
  }, []);

  // Each card advances by itself after a few seconds, unless the user reduces motion.
  useEffect(() => {
    progress.setValue(0);
    if (reduceMotion || stories.length === 0 || index >= last) return;
    const animation = Animated.timing(progress, {
      toValue: 1,
      duration: storyMs,
      easing: Easing.linear,
      useNativeDriver: false,
    });
    animation.start(({ finished }) => {
      if (finished) setIndex((value) => Math.min(value + 1, last));
    });
    return () => animation.stop();
  }, [index, last, progress, reduceMotion, stories.length]);

  if (!data) return <LoadingState />;
  const story = stories[index]!;
  const background = storyBackgrounds[index % storyBackgrounds.length];

  return (
    <View style={[styles.screen, { backgroundColor: background }]}>
      <View style={styles.bars} importantForAccessibility="no-hide-descendants">
        {stories.map((_, position) => (
          <View key={position} style={styles.barTrack}>
            {position < index || (position === index && index === last) ? (
              <View style={[styles.barFill, { width: '100%' }]} />
            ) : position === index ? (
              <Animated.View
                style={[
                  styles.barFill,
                  {
                    width: progress.interpolate({
                      inputRange: [0, 1],
                      outputRange: ['0%', '100%'],
                    }),
                  },
                ]}
              />
            ) : null}
          </View>
        ))}
      </View>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={[story.kicker, story.headline, ...story.lines].join('. ')}
        accessibilityHint={t('game.recap.hint')}
        onLayout={(event: LayoutChangeEvent) => setWidth(event.nativeEvent.layout.width)}
        onPress={(event) => {
          const back = width > 0 && event.nativeEvent.locationX < width / 3;
          setIndex((value) => (back ? Math.max(0, value - 1) : Math.min(last, value + 1)));
        }}
        style={styles.card}>
        <MaterialCommunityIcons name={story.icon} size={56} color={storyText} />
        <AppText style={styles.kicker}>{story.kicker}</AppText>
        <AppText style={styles.headline}>{story.headline}</AppText>
        {story.lines.map((line) => (
          <AppText key={line} style={styles.line}>
            {line}
          </AppText>
        ))}
      </Pressable>

      <View style={styles.footer}>
        {index === last ? (
          <Button label={t('game.recap.close')} variant="secondary" onPress={onClose} />
        ) : (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('game.recap.skip')}
            onPress={onClose}
            style={styles.skip}>
            <AppText style={styles.skipText}>{t('game.recap.skip')}</AppText>
          </Pressable>
        )}
      </View>
      {index === last && <Confetti />}
    </View>
  );
}

type Translate = TFunction;

function buildStories(t: Translate, recap: MonthRecap): Story[] {
  const name = monthName(recap.month);
  const stories: Story[] = [
    {
      icon: 'car-electric',
      kicker: t('game.recap.introKicker', { month: name }),
      headline: t('game.recap.km', { km: formatNumber(recap.distanceKm) }),
      lines: [
        t('game.recap.recharges', { count: recap.rechargeCount }),
        ...(recap.consumptionKwhPer100Km !== null
          ? [t('game.recap.consumption', { value: formatNumber(recap.consumptionKwhPer100Km, 1) })]
          : []),
      ],
    },
    {
      icon: 'wallet-outline',
      kicker: t('game.recap.spentKicker'),
      headline: formatCurrency(recap.totalCostCents),
      lines: [
        t('game.recap.split', {
          energy: formatCurrency(recap.energyCostCents),
          other: formatCurrency(recap.otherCostCents),
        }),
        ...(recap.costPerKmCents !== null
          ? [t('game.recap.perKm', { value: formatCurrency(recap.costPerKmCents) })]
          : []),
        ...(recap.costChangePercent !== null
          ? [
              recap.costChangePercent <= 0
                ? t('game.recap.lessThanBefore', { percent: Math.abs(recap.costChangePercent) })
                : t('game.recap.moreThanBefore', { percent: recap.costChangePercent }),
            ]
          : []),
      ],
    },
  ];
  if (recap.best) {
    stories.push({
      icon: 'crown',
      kicker: t('game.recap.bestKicker'),
      headline: t('game.recap.bestValue', { value: formatCurrency(recap.best.costPerKmCents) }),
      lines: [
        t('game.recap.bestDetail', {
          date: formatDate(recap.best.date),
          km: formatNumber(recap.best.distanceKm),
        }),
      ],
    });
  }
  if (recap.savedCents !== null && recap.savedCents > 0) {
    stories.push({
      icon: 'piggy-bank-outline',
      kicker: t('game.recap.savedKicker'),
      headline: formatCurrency(recap.savedCents),
      lines: [
        ...(recap.co2Kg !== null && recap.co2Kg > 0
          ? [t('game.recap.co2', { value: formatNumber(recap.co2Kg) })]
          : []),
      ],
    });
  }
  stories.push({
    icon: 'trophy-outline',
    kicker: t('game.recap.xpKicker'),
    headline: t('game.recap.xp', { xp: formatNumber(recap.xpEarned) }),
    lines: [
      t('game.recap.challenges', { met: recap.challengesMet, total: recap.challengesTotal }),
      t('game.recap.closing'),
    ],
  });
  return stories;
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    padding: spacing.md,
    borderRadius: 20,
    overflow: 'hidden',
  },
  bars: {
    flexDirection: 'row',
    gap: 4,
  },
  barTrack: {
    flex: 1,
    height: 4,
    borderRadius: 2,
    backgroundColor: storyTrack,
    overflow: 'hidden',
  },
  barFill: {
    height: 4,
    backgroundColor: storyText,
  },
  card: {
    flex: 1,
    justifyContent: 'center',
    gap: spacing.md,
    paddingVertical: spacing.xl,
  },
  kicker: {
    color: storyText,
    fontSize: 16,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  headline: {
    color: storyText,
    fontSize: 44,
    lineHeight: 50,
    fontWeight: '900',
  },
  line: {
    color: storyText,
    fontSize: 18,
    lineHeight: 26,
  },
  footer: {
    alignItems: 'center',
  },
  skip: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
  },
  skipText: {
    color: storyText,
    fontWeight: '600',
  },
});
