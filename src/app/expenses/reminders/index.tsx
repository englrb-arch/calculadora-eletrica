import { useRouter } from 'expo-router';

import { RemindersOverview } from '@/features/reminders';
import { ScrollScreen } from '@/shared/ui';

export default function RemindersScreen() {
  const router = useRouter();
  return (
    <ScrollScreen>
      <RemindersOverview
        onAdd={() => router.push('/expenses/reminders/new')}
        onSelect={(id) => router.push({ pathname: '/expenses/reminders/[id]', params: { id } })}
      />
    </ScrollScreen>
  );
}
