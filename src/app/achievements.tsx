import { useRouter } from 'expo-router';

import { AchievementsOverview } from '@/features/gamification';
import { ScrollScreen } from '@/shared/ui';

export default function AchievementsScreen() {
  const router = useRouter();
  return (
    <ScrollScreen>
      <AchievementsOverview
        onOpenRecap={(month) => router.push({ pathname: '/recap', params: { month } })}
      />
    </ScrollScreen>
  );
}
