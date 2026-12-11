import type { TFunction } from 'i18next';

import { levelThresholds } from '../domain/xp';

type LevelNumber = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10;

/** The name of a level, e.g. "Motorista consciente". */
export function levelName(t: TFunction, level: number): string {
  const clamped = Math.min(Math.max(1, level), levelThresholds.length) as LevelNumber;
  return t(`game.levels.l${clamped}`);
}
