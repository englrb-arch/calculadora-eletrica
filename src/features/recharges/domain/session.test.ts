import { averagePowerKw, formatDuration, parseDurationInput } from './session';

describe('parseDurationInput', () => {
  it.each([
    ['150', 150],
    ['45 min', 45],
    ['2h30', 150],
    ['2h', 120],
    ['2:05', 125],
    ['1H 15MIN', 75],
  ])('reads %p as %p minutes', (text, minutes) => {
    expect(parseDurationInput(text)).toBe(minutes);
  });

  it.each(['', 'abc', '2h75', '1,5'])('rejects %p', (text) => {
    expect(parseDurationInput(text)).toBeNull();
  });
});

describe('formatDuration', () => {
  it('writes hours and minutes the way the field reads them', () => {
    expect(formatDuration(45)).toBe('45 min');
    expect(formatDuration(120)).toBe('2h');
    expect(formatDuration(125)).toBe('2h05');
  });
});

describe('averagePowerKw', () => {
  it('divides energy by hours', () => {
    expect(averagePowerKw(20, 30)).toBe(40);
  });
});
