import { useRouter } from 'expo-router';

import { ReminderEditor } from '@/features/reminders';
import { ScrollScreen } from '@/shared/ui';

export default function NewReminderScreen() {
  const router = useRouter();
  const goBack = () => (router.canGoBack() ? router.back() : router.replace('/expenses/reminders'));
  return (
    <ScrollScreen>
      <ReminderEditor onDone={goBack} />
    </ScrollScreen>
  );
}
