import type { GameNote } from '../types/game';

export function firstTwoMeasures(
  notes: readonly GameNote[],
  bpm: number,
  beatsPerMeasure: number,
  beatUnit: number,
): { duration: number; notes: GameNote[] } {
  const duration = 2 * beatsPerMeasure * (4 / beatUnit) * (60 / bpm);
  return { duration, notes: notes.filter(({ startTime }) => startTime >= 0 && startTime < duration) };
}
