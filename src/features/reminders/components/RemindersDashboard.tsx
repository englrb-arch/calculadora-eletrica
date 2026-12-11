import { useReminderStates } from '../hooks/useReminders';
import { DueRemindersCard } from './DueRemindersCard';
import { NextServiceCard } from './NextServiceCard';

/** The next service, always, plus any other reminder that needs attention. */
export function RemindersDashboard({ onOpen, onAdd }: { onOpen: () => void; onAdd: () => void }) {
  const states = useReminderStates();
  if (states === null) return null;
  const service = states.find((state) => state.reminder.kind === 'service') ?? null;
  return (
    <>
      <NextServiceCard state={service} onOpen={onOpen} onAdd={onAdd} />
      <DueRemindersCard onOpen={onOpen} excludeId={service?.reminder.id} />
    </>
  );
}
