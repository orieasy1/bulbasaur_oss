import { describe, expect, it } from 'vitest';
import { isNoteVisible, noteDuration, noteLane, notePosition } from '../src/core/noteGeometry';

describe('falling notes', () => {
  it('places the leading edge on the line at the scheduled time', () => {
    expect(notePosition(2, 0.5, 2, 400, 100)).toEqual({ top: 353, bottom: 400 });
    expect(notePosition(2, 0.5, 1, 400, 100).bottom).toBe(300);
    expect(notePosition(2, 0.5, 3, 400, 100).bottom).toBe(500);
  });

  it('leaves a three-pixel gap between consecutive notes in the same lane', () => {
    const first = notePosition(2, 0.5, 2, 400, 100);
    const next = notePosition(2.5, 0.5, 2, 400, 100);
    expect(first.top - next.bottom).toBe(3);
  });

  it('keeps very short notes visible without moving the leading edge', () => {
    const { top, bottom } = notePosition(2, 0.001, 2, 400, 100);
    expect(bottom).toBe(400);
    expect(bottom - top).toBe(2);
  });

  it('places white notes at lane centers and black notes on boundaries', () => {
    expect([0, 2, 4, 5, 7, 9, 11].map((pitch) => noteLane(pitch).center))
      .toEqual([0.5, 1.5, 2.5, 3.5, 4.5, 5.5, 6.5]);
    const blackNotes = [1, 3, 6, 8, 10].map(noteLane);
    expect(blackNotes.map(({ center }) => center)).toEqual([1, 2, 4, 5, 6]);
    expect(blackNotes.every(({ isBlack, width }) => isBlack && width < noteLane(0).width)).toBe(true);
  });

  it('keeps drawing the tail below the judgment line until it leaves the lane', () => {
    const partiallyBelow = notePosition(0, 0.5, 0.3, 90, 100);
    expect(partiallyBelow.bottom).toBeGreaterThan(100);
    expect(isNoteVisible(partiallyBelow, 100)).toBe(true);
    expect(isNoteVisible(notePosition(0, 0.5, 0.6, 90, 100), 100)).toBe(false);
  });

  it('draws partially entered notes and skips blocks entirely outside the lane', () => {
    expect(isNoteVisible({ top: -5, bottom: 5 }, 100)).toBe(true);
    expect(isNoteVisible({ top: -10, bottom: 0 }, 100)).toBe(false);
    expect(isNoteVisible({ top: 100, bottom: 110 }, 100)).toBe(false);
  });

  it('uses the longest sound for a grouped note block', () => {
    expect(noteDuration({
      id: 1, pitchClass: 0, key: 'KeyA', startTime: 0,
      sounds: [{ pitch: 60, duration: 0.25, velocity: 1 }, { pitch: 72, duration: 0.5, velocity: 1 }],
    })).toBe(0.5);
  });
});
