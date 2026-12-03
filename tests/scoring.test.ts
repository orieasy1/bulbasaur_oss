import { describe, expect, it } from 'vitest';
import type { PlayState } from '../src/types/game';
import { applyJudgment, formatScore, pointsFor } from '../src/core/scoring';

function state(score: number, combo: number): PlayState {
  return { score, combo, counts: { perfect: 0, good: 0, miss: 0 }, lives: 8 };
}

describe('pointsFor', () => {
  it('gives 5 points plus 5% per previous combo for Perfect', () => {
    expect(pointsFor('perfect', 0)).toBe(5);
    expect(pointsFor('perfect', 1)).toBe(5.25);
    expect(pointsFor('perfect', 10)).toBe(7.5);
  });

  it('is exact where floating-point math would not be', () => {
    // 5 * (1 + 0.05 * 23) is 10.750000000000002 in JavaScript
    expect(pointsFor('perfect', 23)).toBe(10.75);
  });

  it('gives 3 points for Good and 0 for Miss, whatever the combo', () => {
    expect(pointsFor('good', 10)).toBe(3);
    expect(pointsFor('miss', 10)).toBe(0);
  });
});

describe('applyJudgment', () => {
  it('Perfect at combo 0 → 5.00 points, combo 1', () => {
    expect(applyJudgment(state(0, 0), 'perfect')).toMatchObject({ score: 5, combo: 1 });
  });

  it('Perfect at combo 10 → 7.50 points, combo 11', () => {
    expect(applyJudgment(state(0, 10), 'perfect')).toMatchObject({ score: 7.5, combo: 11 });
  });

  it('Good → 3.00 points, combo 0', () => {
    expect(applyJudgment(state(0, 5), 'good')).toMatchObject({ score: 3, combo: 0 });
  });

  it('Miss → 0 points, combo 0', () => {
    expect(applyJudgment(state(10, 5), 'miss')).toMatchObject({ score: 10, combo: 0 });
  });

  it('Perfect ×3 → Good → Perfect gives the hand-calculated total', () => {
    // 5 + 5.25 + 5.5 + 3 + 5 = 23.75
    const judgments = ['perfect', 'perfect', 'perfect', 'good', 'perfect'] as const;
    const end = judgments.reduce(applyJudgment, state(0, 0));
    expect(end.score).toBe(23.75);
    expect(end.combo).toBe(1);
  });

  it('does not change the state it receives and keeps counts and lives', () => {
    const before = state(0, 0);
    const after = applyJudgment(before, 'perfect');
    expect(before).toEqual(state(0, 0));
    expect(after.counts).toEqual(before.counts);
    expect(after.lives).toBe(8);
  });
});

describe('formatScore', () => {
  it('shows two decimal places and at least three digits', () => {
    expect(formatScore(0)).toBe('000.00');
    expect(formatScore(5.25)).toBe('005.25');
    expect(formatScore(245)).toBe('245.00');
    expect(formatScore(612.75)).toBe('612.75');
    expect(formatScore(1234.5)).toBe('1234.50');
  });
});