import { describe, expect, it } from 'vitest';
import type { GameNote } from '../src/types/game';
import { collectMissed, createNoteStates, judgeKey, judgeTiming } from '../src/core/judgment';

/** A test note; only id, pitchClass, and startTime matter for judgment */
function note(id: number, pitchClass: number, startTime: number): GameNote {
  return {
    id,
    pitchClass,
    key: 'KeyA',
    startTime,
    sounds: [{ pitch: 60 + pitchClass, duration: 0.5, velocity: 0.8 }],
  };
}

describe('judgeTiming', () => {
  it.each([
    [0, 'perfect'], [0.07, 'perfect'], [-0.07, 'perfect'],
    [0.071, 'good'], [-0.071, 'good'], [0.15, 'good'], [-0.15, 'good'],
    [0.151, 'miss'], [-0.151, 'miss'],
  ])('delta %s s → %s', (delta, expected) => {
    expect(judgeTiming(2 + delta, 2)).toBe(expected);
  });
});

describe('judgeKey', () => {
  it('judges by pitch class only, so the octave does not matter', () => {
    // A C4 note and a C5 note both have pitch class 0
    const notes = [note(0, 0, 1), note(1, 0, 2)];
    const states = createNoteStates(notes);
    expect(judgeKey(notes, states, 0, 1)?.judgment).toBe('perfect');
    expect(judgeKey(notes, states, 0, 2)?.judgment).toBe('perfect');
  });

  it('marks the nearest note as Miss for a wrong key', () => {
    const notes = [note(0, 0, 1)];
    const states = createNoteStates(notes);
    expect(judgeKey(notes, states, 2, 1)).toEqual({ noteId: 0, judgment: 'miss' });
    expect(states[0].status).toBe('miss');
  });

  it('judges the nearest note when two notes have the same pitch class', () => {
    const notes = [note(0, 0, 1), note(1, 0, 1.12)];
    const states = createNoteStates(notes);
    expect(judgeKey(notes, states, 0, 1.1)?.noteId).toBe(1);
  });

  it('returns null when no note is within ±150 ms', () => {
    const notes = [note(0, 0, 1)];
    const states = createNoteStates(notes);
    expect(judgeKey(notes, states, 0, 1.2)).toBeNull();
    expect(states[0].status).toBe('pending');
  });

  it('does not judge a note twice', () => {
    const notes = [note(0, 0, 1)];
    const states = createNoteStates(notes);
    judgeKey(notes, states, 0, 1);
    expect(judgeKey(notes, states, 0, 1.01)).toBeNull();
    expect(states[0].status).toBe('perfect');
  });
});

describe('collectMissed', () => {
  it('marks a note as Miss only after it passes the line by more than 150 ms', () => {
    const notes = [note(0, 0, 1)];
    const states = createNoteStates(notes);
    expect(collectMissed(notes, states, 1.15)).toEqual([]);
    expect(collectMissed(notes, states, 1.151)).toEqual([0]);
  });

  it('does not count a wrong-key Miss again when the note passes', () => {
    const notes = [note(0, 0, 1)];
    const states = createNoteStates(notes);
    judgeKey(notes, states, 2, 1);
    expect(collectMissed(notes, states, 2)).toEqual([]);
  });
});