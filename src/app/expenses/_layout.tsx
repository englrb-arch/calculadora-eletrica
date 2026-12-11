import { Stack } from 'expo-router/stack';
import { useTranslation } from 'react-i18next';

import { colors } from '@/shared/ui';

export default function ExpensesLayout() {
  const { t } = useTranslation();
  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: colors.background },
        headerTintColor: colors.text,
        headerTitleStyle: { fontSize: 28, fontWeight: '800' },
        headerShadowVisible: false,
        contentStyle: { backgroundColor: colors.background },
      }}>
      <Stack.Screen name="index" options={{ title: t('tabs.expenses') }} />
      <Stack.Screen name="new" options={{ title: t('expenses.newTitle') }} />
      <Stack.Screen name="[id]" options={{ title: t('expenses.editTitle') }} />
      <Stack.Screen name="reminders/index" options={{ title: t('reminders.title') }} />
      <Stack.Screen name="reminders/new" options={{ title: t('reminders.newTitle') }} />
      <Stack.Screen name="reminders/[id]" options={{ title: t('reminders.editTitle') }} />
    </Stack>
  );
}
