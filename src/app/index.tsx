import { useRouter } from 'expo-router';

import { DashboardOverview } from '@/features/dashboard';
import { ChallengesCard, LevelCard, RecapBanner, ScoreCard } from '@/features/gamification';
import { RemindersDashboard } from '@/features/reminders';
import { ScrollScreen } from '@/shared/ui';

export default function DashboardScreen() {
  const router = useRouter();
  return (
    <ScrollScreen>
      <DashboardOverview
        onAddRecharge={() => router.navigate('/recharges/new')}
        onSetupVehicle={() => router.navigate('/settings')}
        onOpenSettings={() => router.navigate('/settings')}
        alerts={
          <>
            <RecapBanner
              onOpen={(month) => router.navigate({ pathname: '/recap', params: { month } })}
            />
            <ScoreCard />
            <LevelCard onOpenAchievements={() => router.navigate('/achievements')} />
            <ChallengesCard />
            <RemindersDashboard
              onOpen={() => router.navigate('/expenses/reminders')}
              onAdd={() => router.navigate('/expenses/reminders/new')}
            />
          </>
        }
      />
    </ScrollScreen>
  );
}
