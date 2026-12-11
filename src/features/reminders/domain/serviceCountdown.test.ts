import { reminderState, type Reminder } from './reminder';
import { kmPerDay, serviceCountdown } from './serviceCountdown';

const today = '2026-12-11';
// First service: 1 year or 20.000 km, whichever comes first.
const service: Reminder = {
  id: 's',
  vehicleId: 'v1',
  kind: 'service',
  dueDate: '2027-07-13',
  dueKm: 20_000,
  repeatMonths: 12,
  repeatKm: 20_000,
};

describe('kmPerDay', () => {
  it('is the average pace since the first reading', () => {
    expect(
      kmPerDay(
        [
          { date: '2026-11-11', odometerKm: 6_000 },
          { date: '2026-12-01', odometerKm: 7_500 },
        ],
        today,
      ),
    ).toBe(50);
  });

  it('needs at least a week of readings', () => {
    expect(kmPerDay([{ date: today, odometerKm: 1 }], today)).toBeNull();
  });
});

describe('serviceCountdown', () => {
  it('shows days and km left and how much of each interval was used', () => {
    const state = reminderState(service, { today, currentKm: 8_000 });
    const countdown = serviceCountdown(state, null);

    expect(countdown.time).toEqual({ daysLeft: 214, used: expect.closeTo(0.414, 2) });
    expect(countdown.km).toEqual({ kmLeft: 12_000, daysLeft: null, used: 0.4 });
    // Without a pace, the larger share used decides.
    expect(countdown.first).toBe('time');
  });

  it('projects the km limit with the driving pace to find which comes first', () => {
    const state = reminderState(service, { today, currentKm: 8_000 });
    // 12.000 km at 80 km/day = 150 days, before the 214 days left.
    const countdown = serviceCountdown(state, 80);

    expect(countdown.km?.daysLeft).toBe(150);
    expect(countdown.first).toBe('km');
  });
});
