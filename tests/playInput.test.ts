import { describe, expect, it, vi } from 'vitest';
import { createGameClock } from '../src/core/gameClock';
import { createPlayInput } from '../src/core/playInput';

describe('play input', () => {
  it('emits song-clock seconds during lead-in and play, but not at the end', () => {
    let time = 40;
    const clock = createGameClock(() => time, 5, 2);
    const input = createPlayInput(clock, 5);
    const sound = vi.fn();
    const judgment = vi.fn();
    const unsubscribe = input.onNoteOn(sound);
    input.onNoteOn(judgment);
    clock.start();

    time = 41.875;
    input.press({ code: 'KeyA', repeat: false });
    expect(sound).toHaveBeenCalledWith(0, -0.125);
    unsubscribe();

    time = 42.25;
    input.press({ code: 'KeyW', repeat: false });
    expect(judgment.mock.calls).toEqual([[0, -0.125], [1, 0.25]]);
    expect(sound).toHaveBeenCalledTimes(1);

    time = 47;
    expect(input.press({ code: 'KeyS', repeat: false })).toBeNull();
    expect(judgment).toHaveBeenCalledTimes(2);
  });

  it('ignores repeated and unmapped keys even when no key is held', () => {
    const input = createPlayInput({ now: () => 0 }, 5);
    const noteOn = vi.fn();
    input.onNoteOn(noteOn);

    expect(input.press({ code: 'KeyA', repeat: true })).toBeNull();
    expect(input.press({ code: 'Space', repeat: false })).toBeNull();
    expect(noteOn).not.toHaveBeenCalled();
    expect(input.releaseAll()).toEqual([]);
  });

  it('tracks simultaneous keys and releases them independently or all at once', () => {
    const input = createPlayInput({ now: () => 0 }, 5);
    const noteOn = vi.fn();
    input.onNoteOn(noteOn);
    const koreanKey = { code: 'KeyA', key: 'ㅁ', repeat: false };

    expect(input.press(koreanKey)).toBe(0);
    expect(input.press({ code: 'KeyW', repeat: false })).toBe(1);
    expect(input.press({ ...koreanKey, repeat: true })).toBeNull();
    expect(input.press(koreanKey)).toBeNull();
    expect(input.press({ code: 'Space', repeat: false })).toBeNull();
    expect(noteOn.mock.calls).toEqual([[0, 0], [1, 0]]);

    expect(input.release('KeyA')).toBe(0);
    expect(input.release('KeyA')).toBeNull();
    expect(input.releaseAll()).toEqual([1]);
    expect(input.releaseAll()).toEqual([]);
    expect(input.press(koreanKey)).toBe(0);
  });

  it('notifies note-off subscribers only for a held mapped key', () => {
    const input = createPlayInput({ now: () => 0 }, 5);
    const noteOff = vi.fn();
    const unsubscribe = input.onNoteOff(noteOff);

    input.press({ code: 'KeyA', repeat: false });
    input.release('Space');
    input.release('KeyW');
    input.release('KeyA');
    input.release('KeyA');
    expect(noteOff.mock.calls).toEqual([[0]]);

    unsubscribe();
    input.press({ code: 'KeyW', repeat: false });
    input.release('KeyW');
    expect(noteOff.mock.calls).toEqual([[0]]);
  });

  it('emits one note-off per held key on the bulk release used by blur and tab hiding', () => {
    const input = createPlayInput({ now: () => 0 }, 5);
    const noteOff = vi.fn();
    input.onNoteOff(noteOff);

    input.press({ code: 'KeyA', repeat: false });
    input.press({ code: 'KeyW', repeat: false });
    expect(input.releaseAll()).toEqual([0, 1]);
    input.release('KeyA');
    input.releaseAll();
    expect(noteOff.mock.calls).toEqual([[0], [1]]);
  });
});
