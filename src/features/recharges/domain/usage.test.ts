import { suggestUsage } from './usage';

describe('suggestUsage', () => {
  it.each([
    [32, 'city'],
    [50, 'city'],
    [56, 'mixed'],
    [69, 'mixed'],
    [70, 'highway'],
    [95, 'highway'],
  ])('suggests %p km/h as %p', (speed, expected) => {
    expect(suggestUsage(speed)).toBe(expected);
  });
});
