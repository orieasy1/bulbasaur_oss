import { describe, expect, it } from 'vitest';
import { codeToPitchClass, pitchClassToCode, readKeyDown } from '../src/core/keyMapping';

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


describe('pitchClassToCode', () => {
  it('gives the key for each pitch class', () => {
    const keys = Array.from({ length: 12 }, (_, pitchClass) => pitchClassToCode(pitchClass));
    expect(keys).toEqual(['KeyA', 'KeyW', 'KeyS', 'KeyE', 'KeyD', 'KeyH', 'KeyU', 'KeyJ', 'KeyI', 'KeyK', 'KeyO', 'KeyL']);
  });

  it('is the reverse of codeToPitchClass', () => {
    for (let pitchClass = 0; pitchClass < 12; pitchClass += 1) {
      const code = pitchClassToCode(pitchClass);
      expect(code).not.toBeNull();
      expect(codeToPitchClass(code as string)).toBe(pitchClass);
    }
  });

  it.each([-1, 12, 1.5])('returns null for %s', (pitchClass) => {
    expect(pitchClassToCode(pitchClass)).toBeNull();
  });
});