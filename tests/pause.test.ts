import { describe, expect, it } from 'vitest';
import { countdownNumber } from '../src/core/countdown';
import { createGameClock } from '../src/core/gameClock';
import { MVP_RULES, PAUSE_RULES, navigate } from '../src/core/navigation';

/** A clock with a fake time source that the test can move */
function fakeClock(speed = 1, duration = 100) {
  let real = 0;
  const clock = createGameClock(() => real, duration, 0, speed);
  return { clock, advance: (seconds: number) => (real += seconds) };
}

describe('createGameClock pause and resume', () => {
  it('stops song time while paused and continues from the same position', () => {
    const { clock, advance } = fakeClock();
    clock.start();
    advance(2);
    clock.pause();
    advance(5); // 5 s paused
    expect(clock.now()).toBe(2);
    clock.resume();
    advance(1);
    expect(clock.now()).toBe(3);
  });

  it('works with several pauses', () => {
    const { clock, advance } = fakeClock();
    clock.start();
    advance(1);
    clock.pause();
    advance(3);
    clock.resume();
    advance(1);
    clock.pause();
    advance(10);
    clock.resume();
    advance(1);
    expect(clock.now()).toBe(3);
  });

  it('keeps the playback speed after resuming', () => {
    const { clock, advance } = fakeClock(2);
    clock.start();
    advance(1);
    clock.pause();
    advance(4);
    clock.resume();
    advance(1);
    expect(clock.now()).toBe(4); // 2 real seconds of play × 2
  });

  it('does not end the song while paused', () => {
    const { clock, advance } = fakeClock(1, 3);
    clock.start();
    advance(2);
    clock.pause();
    advance(10);
    expect(clock.takeEndSignal()).toBe(false);
    clock.resume();
    advance(1);
    expect(clock.takeEndSignal()).toBe(true);
  });

  it('reports whether it is paused, and ignores pause before start and a second pause', () => {
    const { clock, advance } = fakeClock();
    clock.pause();
    expect(clock.isPaused()).toBe(false);
    clock.start();
    clock.pause();
    advance(1);
    clock.pause(); // second pause does nothing
    expect(clock.isPaused()).toBe(true);
    clock.resume();
    expect(clock.isPaused()).toBe(false);
    expect(clock.now()).toBe(0);
  });
});

describe('countdownNumber', () => {
  it('counts 3, 2, 1, then ends after 3 seconds', () => {
    expect([0, 0.5, 0.99, 1, 1.5, 2, 2.99].map((t) => countdownNumber(t))).toEqual([3, 3, 3, 2, 2, 1, 1]);
    expect(countdownNumber(3)).toBeNull();
    expect(countdownNumber(10)).toBeNull();
  });
});

describe('pause screen navigation', () => {
  const rules = [...MVP_RULES, ...PAUSE_RULES];
  const playing = { screen: 'play', songId: 'twinkle' };

  it('SONG SELECT goes to song select and keeps the song', () => {
    expect(navigate(playing, { type: 'SONG_SELECT' }, rules)).toEqual({ screen: 'songSelect', songId: 'twinkle' });
  });

  it('START OVER plays the same song again', () => {
    expect(navigate(playing, { type: 'RETRY' }, rules)).toEqual({ screen: 'play', songId: 'twinkle' });
  });

  it('these moves are not allowed with the MVP rules alone', () => {
    expect(navigate(playing, { type: 'SONG_SELECT' })).toBeNull();
    expect(navigate(playing, { type: 'RETRY' })).toBeNull();
  });
});