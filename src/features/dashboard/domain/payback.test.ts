import { computePayback } from './payback';

describe('computePayback', () => {
  it('projects the months left at the pace saved so far', () => {
    // R$ 3.000 saved in a year (R$ 250/month) of a R$ 15.000 difference: 48 months left.
    const payback = computePayback({
      savedCents: 300_000,
      differenceCents: 1_500_000,
      days: 365.25,
    });
    expect(payback.progress).toBeCloseTo(0.2);
    expect(payback.monthlySavingsCents).toBeCloseTo(25_000);
    expect(payback.monthsLeft).toBeCloseTo(48);
  });

  it('is paid off once the savings reach the difference', () => {
    expect(
      computePayback({ savedCents: 20_000, differenceCents: 10_000, days: 100 }).monthsLeft,
    ).toBe(0);
  });

  it('cannot project without savings', () => {
    expect(
      computePayback({ savedCents: 0, differenceCents: 10_000, days: 100 }).monthsLeft,
    ).toBeNull();
  });
});
