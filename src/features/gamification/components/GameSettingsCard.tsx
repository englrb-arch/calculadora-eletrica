import { useTranslation } from 'react-i18next';
import { StyleSheet, Switch, View } from 'react-native';

import { AppText, Card, colors, spacing } from '@/shared/ui';

import { useGameSettings, useSaveGameSettings } from '../hooks/useGame';

/** Turns game mode (levels, medals, celebrations) on or off. */
export function GameSettingsCard() {
  const { t } = useTranslation();
  const settings = useGameSettings();
  const save = useSaveGameSettings();
  if (!settings.data) return null;
  const current = settings.data;

  return (
    <Card>
      <View style={styles.row}>
        <View style={styles.texts}>
          <AppText variant="subtitle" accessibilityRole="header">
            {t('game.settings.title')}
          </AppText>
          <AppText variant="caption" color="textMuted" style={styles.regular}>
            {t('game.settings.intro')}
          </AppText>
        </View>
        <Switch
          accessibilityLabel={t('game.settings.title')}
          value={current.enabled}
          onValueChange={(enabled) => save.mutate({ ...current, enabled })}
          trackColor={{ true: colors.success, false: colors.track }}
        />
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  texts: {
    flex: 1,
    gap: 2,
  },
  regular: {
    fontWeight: '400',
  },
});
