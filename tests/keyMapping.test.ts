import { describe, expect, it } from 'vitest';
import { codeToPitchClass, readKeyDown } from '../src/core/keyMapping';

describe('codeToPitchClass', () => {
  it.each([
    ['KeyA', 0], ['KeyW', 1], ['KeyS', 2], ['KeyE', 3], ['KeyD', 4], ['KeyH', 5],
    ['KeyU', 6], ['KeyJ', 7], ['KeyI', 8], ['KeyK', 9], ['KeyO', 10], ['KeyL', 11],
  ])('%s → %i', (code, pitchClass) => {
    expect(codeToPitchClass(code)).toBe(pitchClass);
  });

  it.each(['KeyR', 'KeyT', 'KeyY', 'KeyF', 'KeyG', 'Space', 'ShiftLeft'])('%s is ignored', (code) => {
    expect(codeToPitchClass(code)).toBeNull();
  });
});

describe('readKeyDown', () => {
  it('returns the pitch class for a new key press', () => {
    expect(readKeyDown({ code: 'KeyJ', repeat: false })).toBe(7);
  });

  it('ignores key repeat while a key is held', () => {
    expect(readKeyDown({ code: 'KeyJ', repeat: true })).toBeNull();
  });
});