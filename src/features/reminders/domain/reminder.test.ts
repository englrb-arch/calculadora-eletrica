import {
  addMonths,
  completeReminder,
  currentOdometerKm,
  reminderSchema,
  reminderState,
  sortByUrgency,
  type Reminder,
} from './reminder';

const base: Reminder = { id: 'a', vehicleId: 'v1', kind: 'service' };
const now = { today: '2026-12-11', currentKm: 10_000 };

describe('reminderSchema', () => {
  it('needs a date or a km', () => {
    expect(reminderSchema.safeParse(base).success).toBe(false);
    expect(reminderSchema.safeParse({ ...base, dueKm: 20_000 }).success).toBe(true);
  });
});

describe('reminderState', () => {
  it('is ok while far away', () => {
    expect(reminderState({ ...base, dueDate: '2027-03-01', dueKm: 20_000 }, now)).toMatchObject({
      status: 'ok',
      daysLeft: 80,
      kmLeft: 10_000,
    });
  });

  it('is soon within 30 days or 1000 km, whichever comes first', () => {
    expect(reminderState({ ...base, dueDate: '2027-01-05' }, now).status).toBe('soon');
    expect(reminderState({ ...base, dueDate: '2027-06-01', dueKm: 10_800 }, now).status).toBe(
      'soon',
    );
  });

  it('is overdue after the date or the km', () => {
    expect(reminderState({ ...base, dueDate: '2026-12-10' }, now).status).toBe('overdue');
    expect(reminderState({ ...base, dueKm: 10_000 }, now).status).toBe('overdue');
  });
});

describe('sortByUrgency', () => {
  it('puts overdue first, then the nearest', () => {
    const states = [
      reminderState({ ...base, id: 'ok', dueDate: '2027-06-01' }, now),
      reminderState({ ...base, id: 'soon', dueDate: '2026-12-20' }, now),
      reminderState({ ...base, id: 'late', dueKm: 9_000 }, now),
    ];
    expect(sortByUrgency(states).map((state) => state.reminder.id)).toEqual(['late', 'soon', 'ok']);
  });
});

describe('completeReminder', () => {
  it('moves a repeating reminder forward from today and the current km', () => {
    expect(
      completeReminder(
        { ...base, dueDate: '2026-12-01', repeatMonths: 12, dueKm: 9_800, repeatKm: 10_000 },
        now,
      ),
    ).toMatchObject({ dueDate: '2027-12-11', dueKm: 20_000 });
  });

  it('finishes a one-off reminder', () => {
    expect(completeReminder({ ...base, dueDate: '2026-12-01' }, now)).toBeNull();
  });
});

describe('addMonths', () => {
  it('keeps the day, or the last day of a shorter month', () => {
    expect(addMonths('2026-01-31', 1)).toBe('2026-02-28');
    expect(addMonths('2026-11-15', 3)).toBe('2027-02-15');
  });
});

describe('currentOdometerKm', () => {
  it('is the highest reading, or the initial one', () => {
    expect(currentOdometerKm(1000, [])).toBe(1000);
    expect(currentOdometerKm(1000, [{ odometerKm: 1500 }, { odometerKm: 1300 }])).toBe(1500);
  });
});
