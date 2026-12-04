import { describe, expect, it } from 'vitest';
import { DEFAULT_OCTAVE, getOutputPitch, octaveOf } from '../src/core/octave';
import type { GameNote } from '../src/types/game';

// Pitch classes of the keys used below: A = C (0), W = C# (1), S = D (2), D = E (4)
const [KEY_A, KEY_W, KEY_S, KEY_D] = [0, 1, 2, 4];

// A game note with the given original pitches (all share the pitch class of the first one)
function note(...pitches: number[]): GameNote {
  return {
    id: 1,
    pitchClass: pitches[0] % 12,
    key: 'KeyA',
    startTime: 0,
    sounds: pitches.map((pitch) => ({ pitch, duration: 0.5, velocity: 0.8 })),
  };
}

describe('octaveOf', () => {
  it('numbers octaves so that C4 is 60', () => {
    expect([octaveOf(0), octaveOf(48), octaveOf(60), octaveOf(72), octaveOf(127)]).toEqual([-1, 3, 4, 5, 9]);
  });
});

describe('getOutputPitch', () => {
  it('puts the pressed pitch class in the octave of the target note', () => {
    expect(getOutputPitch(KEY_S, note(72), null)).toBe(74); // target C5, input S (D) -> D5
  });

  it('uses the octave of the target, not the next octave up (B4 is still octave 4)', () => {
    expect(getOutputPitch(KEY_W, note(71), null)).toBe(61); // target B4, input W (C#) -> C#4
  });

  it('uses the octave of the highest sound for a grouped note', () => {
    expect(getOutputPitch(KEY_S, note(48, 60, 72), null)).toBe(74); // group C3 C4 C5, input S -> D5
  });

  it('uses the last sounded octave when there is no target', () => {
    expect(getOutputPitch(KEY_A, null, octaveOf(48))).toBe(48); // after C3, input A -> C3
    expect(getOutputPitch(KEY_D, null, octaveOf(72))).toBe(76); // after C5, input D (E) -> E5
  });

  it('uses the octave of the highest sound of the previous group', () => {
    expect(getOutputPitch(KEY_S, null, octaveOf(72))).toBe(74);
  });

  it('uses octave 4 when there is no target and nothing has been played yet', () => {
    expect(getOutputPitch(KEY_A, null, null)).toBe(60); // input A -> C4
    expect(getOutputPitch(KEY_D, null, null)).toBe(64); // input D (E) -> E4
    expect(DEFAULT_OCTAVE).toBe(4);
  });

  it('prefers the target over the last sounded octave', () => {
    expect(getOutputPitch(KEY_A, note(72), octaveOf(48))).toBe(72);
  });

  it('lowers results above 127 by one octave', () => {
    expect(getOutputPitch(7, note(127), null)).toBe(127); // G9 still fits
    expect(getOutputPitch(8, note(127), null)).toBe(116); // G#9 would be 128
    expect(getOutputPitch(11, note(120), null)).toBe(119); // B9 would be 131
    expect(getOutputPitch(11, null, octaveOf(125))).toBe(119); // the same for the last sounded octave
  });

  it('never goes above 127, never goes below 0, and keeps the pitch class', () => {
    for (let target = 0; target <= 127; target += 1) {
      for (let pitchClass = 0; pitchClass < 12; pitchClass += 1) {
        const pitch = getOutputPitch(pitchClass, note(target), null);
        expect(pitch).toBeLessThanOrEqual(127);
        expect(pitch).toBeGreaterThanOrEqual(0);
        expect(pitch % 12).toBe(pitchClass);
      }
    }
  });

  it('does not change the notes it receives', () => {
    const target = note(48, 60, 72);
    getOutputPitch(KEY_S, target, octaveOf(60));
    expect(target.sounds.map((s) => s.pitch)).toEqual([48, 60, 72]);
  });
});
