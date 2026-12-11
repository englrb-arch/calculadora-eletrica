import { useRouter } from 'expo-router';

import { TripPlanner } from '@/features/dashboard';
import { RouteFinder } from '@/features/routes';
import { ScrollScreen } from '@/shared/ui';

export default function TripScreen() {
  const router = useRouter();
  return (
    <ScrollScreen>
      <TripPlanner
        onSetupVehicle={() => router.navigate('/settings')}
        renderRouteFinder={(setDistanceKm) => (
          <RouteFinder onRoute={(route) => setDistanceKm(route.distanceKm)} />
        )}
      />
    </ScrollScreen>
  );
}
