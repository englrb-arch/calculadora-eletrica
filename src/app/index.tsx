import { useRouter } from 'expo-router';

import { DashboardOverview } from '@/features/dashboard';
import { DueRemindersCard } from '@/features/reminders';
import { ScrollScreen } from '@/shared/ui';

export default function DashboardScreen() {
  const router = useRouter();
  return (
    <ScrollScreen>
      <DashboardOverview
        onAddRecharge={() => router.navigate('/recharges/new')}
        onSetupVehicle={() => router.navigate('/settings')}
        onOpenSettings={() => router.navigate('/settings')}
        alerts={<DueRemindersCard onOpen={() => router.navigate('/expenses/reminders')} />}
      />
    </ScrollScreen>
  );
}
