import { useLocalSearchParams, useRouter } from 'expo-router';

import { ReminderEditor } from '@/features/reminders';
import { ScrollScreen } from '@/shared/ui';

export default function EditReminderScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const goBack = () => (router.canGoBack() ? router.back() : router.replace('/expenses/reminders'));
  return (
    <ScrollScreen>
      <ReminderEditor reminderId={id} onDone={goBack} />
    </ScrollScreen>
  );
}
