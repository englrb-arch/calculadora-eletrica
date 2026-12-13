import { calendarDaysBetween, chargeEnd, clockTime, minutesLeft } from './chargeTimer';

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
