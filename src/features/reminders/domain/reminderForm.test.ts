import { reminderFormSchema, toReminder, toReminderFormInput } from './reminderForm';

const filled = {
  kind: 'service' as const,
  title: '',
  dueDate: '15/06/2027',
  dueKm: '20.000',
  repeatMonths: '12',
  repeatKm: '10000',
};

describe('reminderFormSchema', () => {
  it('reads dates and km in Brazilian format', () => {
    expect(reminderFormSchema.parse(filled)).toEqual({
      kind: 'service',
      title: '',
      dueDate: '2027-06-15',
      dueKm: 20000,
      repeatMonths: 12,
      repeatKm: 10000,
    });
  });

  it('needs a date or a km', () => {
    const result = reminderFormSchema.safeParse({ ...filled, dueDate: '', dueKm: '' });
    expect(result.error?.issues.map((issue) => issue.message)).toEqual(['validation.dateOrKm']);
  });
});

describe('toReminder / toReminderFormInput', () => {
  it('round-trips a reminder and drops an empty title', () => {
    const reminder = toReminder(reminderFormSchema.parse(filled), { id: 'r1', vehicleId: 'v1' });
    expect(reminder).toEqual({
      id: 'r1',
      vehicleId: 'v1',
      kind: 'service',
      dueDate: '2027-06-15',
      dueKm: 20000,
      repeatMonths: 12,
      repeatKm: 10000,
    });
    expect(toReminderFormInput(reminder)).toEqual({ ...filled, dueKm: '20000' });
  });

  it('suggests a yearly service for a new reminder', () => {
    expect(toReminderFormInput(null)).toMatchObject({ repeatMonths: '12', repeatKm: '20000' });
  });
});
