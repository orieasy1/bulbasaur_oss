import { describe, expect, it } from 'vitest';
import { VOLUME_CELLS, volumeAfterClick } from '../src/core/volumeSteps';

describe('volumeAfterClick', () => {
  it('fills the bar up to an empty cell', () => {
    expect(volumeAfterClick(8, 70)).toBe(90);
  });

  it('lowers the volume when a filled cell is clicked', () => {
    expect(volumeAfterClick(2, 70)).toBe(30);
  });

  it('lowers the volume by one step when the last filled cell is clicked', () => {
    expect(volumeAfterClick(6, 70)).toBe(60);
  });

  it('reaches 0 from the first cell', () => {
    expect(volumeAfterClick(0, 10)).toBe(0);
  });

  it('leaves 0 by clicking the first cell', () => {
    expect(volumeAfterClick(0, 0)).toBe(10);
  });

  it('reaches 100 and steps down from it', () => {
    expect(volumeAfterClick(9, 70)).toBe(100);
    expect(volumeAfterClick(9, 100)).toBe(90);
  });

  it('works when the saved volume is not a multiple of 10', () => {
    expect(volumeAfterClick(7, 75)).toBe(70); // 75 shows 8 filled cells
    expect(volumeAfterClick(8, 75)).toBe(90);
  });

  it('keeps the current volume for an invalid cell index', () => {
    expect(volumeAfterClick(Number.NaN, 70)).toBe(70);
    expect(volumeAfterClick(1.5, 70)).toBe(70);
  });

  it('always returns an integer from 0 to 100', () => {
    for (let current = 0; current <= 100; current++) {
      for (let cell = 0; cell < VOLUME_CELLS; cell++) {
        const volume = volumeAfterClick(cell, current);
        expect(Number.isInteger(volume)).toBe(true);
        expect(volume).toBeGreaterThanOrEqual(0);
        expect(volume).toBeLessThanOrEqual(100);
      }
    }
  });
});