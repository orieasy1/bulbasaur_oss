import { describe, expect, it } from 'vitest';
import { createGameClock } from '../src/core/gameClock';

describe('game clock', () => {
  it('uses elapsed seconds including lead-in and catches up after a long frame gap', () => {
    let time = 42;
    const clock = createGameClock(() => time, 10, 2);
    expect(clock.now()).toBe(-2);
    clock.start();
    time += 2;
    expect(clock.now()).toBe(0);
    clock.start();
    time += 6;
    expect(clock.now()).toBe(6);
  });

  it('emits one end signal even when an update jumps past the end', () => {
    let time = 0;
    const clock = createGameClock(() => time, 5, 2);
    expect(clock.takeEndSignal()).toBe(false);
    clock.start();
    time = 6;
    expect(clock.takeEndSignal()).toBe(false);
    time = 8;
    expect(clock.now()).toBe(5);
    expect(clock.takeEndSignal()).toBe(true);
    expect(clock.takeEndSignal()).toBe(false);
  });
});
