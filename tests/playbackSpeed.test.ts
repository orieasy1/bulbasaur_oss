import { describe, expect, it } from 'vitest';
import type { GameNote } from '../src/types/game';
import { createGameClock } from '../src/core/gameClock';
import { collectMissed, createNoteStates, judgeKey, judgeTiming } from '../src/core/judgment';
import { PLAYBACK_SPEEDS, formatHudSpeed, formatSpeed } from '../src/core/playbackSpeed';

function note(id: number, pitchClass: number, startTime: number): GameNote {
  return { id, pitchClass, key: 'KeyA', startTime, sounds: [{ pitch: 60 + pitchClass, duration: 0.5, velocity: 0.8 }] };
}

/** A clock with a fake time source that the test can move */
function fakeClock(speed: number, duration = 100, leadIn = 0) {
  let real = 0;
  const clock = createGameClock(() => real, duration, leadIn, speed);
  clock.start();
  return { clock, advance: (seconds: number) => (real += seconds) };
}

describe('playback speeds', () => {
  it('has eight steps from 0.25x to 2x', () => {
    expect(PLAYBACK_SPEEDS).toEqual([0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2]);
  });

  it('formats the speed for the HUD', () => {
    expect(formatSpeed(1)).toBe('1.00x');
    expect(formatSpeed(0.25)).toBe('0.25x');
    expect(formatSpeed(2)).toBe('2.00x');
  });

  it('formats the speed for the HUD tag like the design', () => {
    expect(PLAYBACK_SPEEDS.map(formatHudSpeed)).toEqual([
      'x0.25', 'x0.5', 'x0.75', 'x1.0', 'x1.25', 'x1.5', 'x1.75', 'x2.0',
    ]);
  });
});

describe('createGameClock with speed', () => {
  it('runs song time twice as fast at 2x', () => {
    const { clock, advance } = fakeClock(2);
    advance(1);
    expect(clock.now()).toBe(2);
  });

  it('runs song time half as fast at 0.5x', () => {
    const { clock, advance } = fakeClock(0.5);
    advance(1);
    expect(clock.now()).toBe(0.5);
  });

  it('a note at 4 s reaches the line after 2 real seconds at 2x and 4 at 1x', () => {
    const fast = fakeClock(2);
    fast.advance(2);
    expect(fast.clock.now()).toBe(4);
    const normal = fakeClock(1);
    normal.advance(2);
    expect(normal.clock.now()).toBe(2);
  });

  it('a 10 s song takes 20 real seconds at 0.5x', () => {
    const { clock, advance } = fakeClock(0.5, 10);
    advance(19.9);
    expect(clock.takeEndSignal()).toBe(false);
    advance(0.1);
    expect(clock.takeEndSignal()).toBe(true);
  });

  it('keeps the old behaviour without a speed', () => {
    let real = 0;
    const clock = createGameClock(() => real, 10, 1);
    clock.start();
    real = 3;
    expect(clock.now()).toBe(2);
  });
});

describe('judgment windows stay fixed in real time', () => {
  it.each([0.5, 1, 2])('at %sx: 70 ms real → Perfect, 71 ms → Good, 151 ms → Miss', (speed) => {
    // a real-time difference of d seconds is d × speed in song time
    expect(judgeTiming(2 + 0.07 * speed, 2, speed)).toBe('perfect');
    expect(judgeTiming(2 + 0.071 * speed, 2, speed)).toBe('good');
    expect(judgeTiming(2 + 0.15 * speed, 2, speed)).toBe('good');
    expect(judgeTiming(2 + 0.151 * speed, 2, speed)).toBe('miss');
  });

  it('at 2x, a press 0.2 song seconds early (0.1 s real) still finds the note', () => {
    const notes = [note(0, 0, 1)];
    const states = createNoteStates(notes);
    expect(judgeKey(notes, states, 0, 0.8, 2)?.judgment).toBe('good');
  });

  it('at 0.5x, a press 0.1 song seconds early (0.2 s real) has no target', () => {
    const notes = [note(0, 0, 1)];
    const states = createNoteStates(notes);
    expect(judgeKey(notes, states, 0, 0.9, 0.5)).toBeNull();
  });

  it('at 2x, a note becomes Miss only after 0.3 song seconds (0.15 s real)', () => {
    const notes = [note(0, 0, 1)];
    const states = createNoteStates(notes);
    expect(collectMissed(notes, states, 1.3, 2)).toEqual([]);
    expect(collectMissed(notes, states, 1.302, 2)).toEqual([0]);
  });
});