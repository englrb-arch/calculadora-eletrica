import { addDays, daysInclusive, daysLeftInMonth, inRange, periodRange } from './periods';

describe('periodRange', () => {
  const today = '2026-12-07';

  it.each([
    ['today', { from: '2026-12-07', to: '2026-12-07' }],
    ['7d', { from: '2026-12-01', to: '2026-12-07' }],
    ['month', { from: '2026-12-01', to: '2026-12-07' }],
    ['year', { from: '2026-01-01', to: '2026-12-07' }],
  ] as const)('%s covers %p', (period, expected) => {
    expect(periodRange(period, today)).toEqual(expected);
  });

  it('has no range for everything', () => {
    expect(periodRange('all', today)).toBeNull();
  });
});

describe('date helpers', () => {
  it('adds days across months and years', () => {
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
  });

  it('counts days including both ends', () => {
    expect(daysInclusive('2026-12-01', '2026-12-07')).toBe(7);
    expect(daysInclusive('2026-12-07', '2026-12-07')).toBe(1);
  });

  it('checks a date against a range, or accepts any date without one', () => {
    const range = { from: '2026-12-01', to: '2026-12-07' };
    expect(inRange('2026-12-01', range)).toBe(true);
    expect(inRange('2026-11-30', range)).toBe(false);
    expect(inRange('2020-01-01', null)).toBe(true);
  });
});

describe('daysLeftInMonth', () => {
  it('counts today until the end of the month', () => {
    expect(daysLeftInMonth('2026-12-11')).toBe(21);
    expect(daysLeftInMonth('2026-02-28')).toBe(1);
  });
});
