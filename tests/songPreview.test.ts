import { expect, it } from 'vitest';
import { firstTwoMeasures } from '../src/core/songPreview';
import type { GameNote } from '../src/types/game';

it.each([
  { meter: '4/4', bpm: 100, beats: 4, beatUnit: 4, end: 4.8 },
  { meter: '3/4', bpm: 120, beats: 3, beatUnit: 4, end: 3 },
  { meter: '6/8', bpm: 120, beats: 6, beatUnit: 8, end: 3 },
])('selects only notes starting in the first two measures of $meter', ({ bpm, beats, beatUnit, end }) => {
  const notes: GameNote[] = [-0.1, 0, end - 0.1, end, end + 0.1].map((startTime, id) => ({
    id,
    startTime,
    pitchClass: 0,
    key: 'KeyA',
    sounds: [{ pitch: 60, duration: 0.25, velocity: 1 }],
  }));

  const excerpt = firstTwoMeasures(notes, bpm, beats, beatUnit);
  expect(excerpt.duration).toBeCloseTo(end);
  expect(excerpt.notes).toEqual([notes[1], notes[2]]);
});
