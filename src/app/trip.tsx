import { useRouter } from 'expo-router';

import { TripPlanner } from '@/features/dashboard';
import { ScrollScreen } from '@/shared/ui';

export default function TripScreen() {
  const router = useRouter();
  return (
    <ScrollScreen>
      <TripPlanner onSetupVehicle={() => router.navigate('/settings')} />
    </ScrollScreen>
  );
}
