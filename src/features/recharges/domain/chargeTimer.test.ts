import {
  calendarDaysBetween,
  chargeEnd,
  clockTime,
  minutesLeft,
  minutesUntilClock,
  parseClockInput,
  percentAfter,
} from './chargeTimer';

// 20:53 on 13/12, as in the car's screen, with 13 h 6 min left.
const now = new Date(2026, 11, 13, 20, 53);

describe('charge timer', () => {
  it('finds when the charge ends', () => {
    const end = chargeEnd(now, 13 * 60 + 6);
    expect(clockTime(end)).toBe('09:59');
    expect(calendarDaysBetween(now, end)).toBe(1);
  });

  it('stays on the same day for short charges', () => {
    const end = chargeEnd(now, 45);
    expect(clockTime(end)).toBe('21:38');
    expect(calendarDaysBetween(now, end)).toBe(0);
  });

  it('counts the minutes left, never below zero', () => {
    const end = chargeEnd(now, 30);
    expect(minutesLeft(new Date(2026, 11, 13, 21, 0), end)).toBe(23);
    expect(minutesLeft(new Date(2026, 11, 14, 8, 0), end)).toBe(0);
  });
});

describe('percent at a time', () => {
  it.each([
    ['05:30', { hours: 5, minutes: 30 }],
    ['5:30', { hours: 5, minutes: 30 }],
    ['5h30', { hours: 5, minutes: 30 }],
    ['530', { hours: 5, minutes: 30 }],
    ['7', { hours: 7, minutes: 0 }],
  ])('reads %p', (text, time) => {
    expect(parseClockInput(text)).toEqual(time);
  });

  it.each(['', '25:00', '5:70', 'abc'])('rejects %p', (text) => {
    expect(parseClockInput(text)).toBeNull();
  });

  it('counts the minutes until the next time the clock shows it', () => {
    expect(minutesUntilClock(now, { hours: 5, minutes: 30 })).toBe(8 * 60 + 37);
    expect(minutesUntilClock(now, { hours: 21, minutes: 0 })).toBe(7);
  });

  it('follows the pace the car predicts', () => {
    // 23% → 100% in 13 h 6 min; stopping 8 h 37 min later: about 74%.
    const percent = percentAfter({
      currentPercent: 23,
      targetPercent: 100,
      minutesToTarget: 786,
      minutes: 517,
    });
    expect(percent).toBeCloseTo(73.6, 1);
  });

  it('can use the charging power instead, and never passes the target', () => {
    // 2,5 kW with 10% loss into 39,4 kWh: 5,71 points per hour.
    expect(
      percentAfter({
        currentPercent: 23,
        targetPercent: 100,
        powerKw: 2.5,
        capacityKwh: 39.4,
        chargingLossPercent: 10,
        minutes: 517,
      }),
    ).toBeCloseTo(72.2, 1);
    expect(
      percentAfter({ currentPercent: 90, targetPercent: 100, minutesToTarget: 60, minutes: 600 }),
    ).toBe(100);
  });
});
