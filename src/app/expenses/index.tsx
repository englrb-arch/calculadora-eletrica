import { useRouter } from 'expo-router';

import { ExpensesOverview } from '@/features/expenses';
import { RemindersLink } from '@/features/reminders';

export default function ExpensesScreen() {
  const router = useRouter();
  return (
    <ExpensesOverview
      onAdd={() => router.push('/expenses/new')}
      onSelect={(id) => router.push({ pathname: '/expenses/[id]', params: { id } })}
      onSetupVehicle={() => router.navigate('/settings')}
      header={<RemindersLink onPress={() => router.push('/expenses/reminders')} />}
    />
  );
}
