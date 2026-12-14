import { useRouter } from 'expo-router';

import { ChargeTimer } from '@/features/recharges';
import { ScrollScreen } from '@/shared/ui';

export default function ChargeTimerScreen() {
  const router = useRouter();
  return (
    <ScrollScreen>
      <ChargeTimer
        onRegister={(draft) =>
          router.push({
            pathname: '/recharges/new',
            params: {
              ...(draft.startPercent !== undefined && { start: String(draft.startPercent) }),
              ...(draft.endPercent !== undefined && { end: String(draft.endPercent) }),
              ...(draft.durationMinutes !== undefined && {
                minutes: String(draft.durationMinutes),
              }),
            },
          })
        }
      />
    </ScrollScreen>
  );
}
