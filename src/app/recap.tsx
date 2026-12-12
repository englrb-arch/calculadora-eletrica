import { useLocalSearchParams, useRouter } from 'expo-router';

import { RecapStories } from '@/features/gamification';
import { Screen } from '@/shared/ui';

export default function RecapScreen() {
  const { month } = useLocalSearchParams<{ month: string }>();
  const router = useRouter();
  const close = () => (router.canGoBack() ? router.back() : router.replace('/'));
  if (!month || !/^\d{4}-\d{2}$/.test(month)) return null;
  return (
    <Screen>
      <RecapStories month={month} onClose={close} />
    </Screen>
  );
}
