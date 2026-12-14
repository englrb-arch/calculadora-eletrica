import { computePayback } from './payback';

describe('computePayback', () => {
  it('projects the months left at the pace saved so far', () => {
    // R$ 3.000 saved in a year (R$ 250/month) of a R$ 15.000 difference: 48 months left.
    const payback = computePayback({
      trackedCents: 300_000,
      trackedKm: 10_000,
      differenceCents: 1_500_000,
      days: 365.25,
    });
    expect(payback.progress).toBeCloseTo(0.2);
    expect(payback.monthlySavingsCents).toBeCloseTo(25_000);
    expect(payback.monthsLeft).toBeCloseTo(48);
  });

  it('adds an estimate for the km driven before the app', () => {
    // R$ 0,30/km saved in the app × 5.000 km before it = R$ 1.500 more.
    const payback = computePayback({
      trackedCents: 300_000,
      trackedKm: 10_000,
      differenceCents: 1_500_000,
      days: 365.25,
      preAppKm: 5000,
    });
    expect(payback).toMatchObject({
      trackedCents: 300_000,
      estimatedCents: 150_000,
      savedCents: 450_000,
      savingsPerKmCents: 30,
    });
    // The pace stays the measured one: 10.500 left at R$ 250/month.
    expect(payback.monthsLeft).toBeCloseTo(42);
  });

  it('is paid off once the savings reach the difference', () => {
    expect(
      computePayback({ trackedCents: 20_000, trackedKm: 100, differenceCents: 10_000, days: 100 })
        .monthsLeft,
    ).toBe(0);
  });

  it('cannot project without savings', () => {
    expect(
      computePayback({ trackedCents: 0, trackedKm: 100, differenceCents: 10_000, days: 100 })
        .monthsLeft,
    ).toBeNull();
  });
});
