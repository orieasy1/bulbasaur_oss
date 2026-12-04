import { describe, expect, it } from 'vitest';
import type { Judgment } from '../src/types/game';
import {
  START_LIVES,
  buildResult,
  calculateAccuracy,
  checkOutcome,
  createPlayState,
  playJudgment,
  recordJudgment,
} from '../src/core/result';

/** Plays a list of judgments from the start state */
function play(judgments: Judgment[]) {
  return judgments.reduce(playJudgment, createPlayState());
}

describe('recordJudgment', () => {
  it('starts with 8 lives', () => {
    expect(createPlayState().lives).toBe(START_LIVES);
    expect(START_LIVES).toBe(8);
  });

  it('removes one life on each miss and none on Perfect or Good', () => {
    const s1 = recordJudgment(createPlayState(), 'miss');
    expect(s1.lives).toBe(7);
    expect(recordJudgment(s1, 'perfect').lives).toBe(7);
    expect(recordJudgment(s1, 'good').lives).toBe(7);
  });

  it('counts each judgment', () => {
    const state = play(['perfect', 'perfect', 'good', 'miss']);
    expect(state.counts).toEqual({ perfect: 2, good: 1, miss: 1 });
  });

  it('never goes below 0 lives', () => {
    const state = play(Array<Judgment>(10).fill('miss'));
    expect(state.lives).toBe(0);
  });

  it('does not change the state it receives', () => {
    const before = createPlayState();
    recordJudgment(before, 'miss');
    expect(before).toEqual(createPlayState());
  });
});

describe('playJudgment', () => {
  it('updates score and combo (#12) together with counts and lives', () => {
    const state = play(['perfect', 'perfect', 'miss']);
    expect(state).toEqual({ score: 10.25, combo: 0, counts: { perfect: 2, good: 0, miss: 1 }, lives: 7 });
  });
});

describe('checkOutcome', () => {
  it('fails immediately on the 8th miss, even with notes left', () => {
    const seven = play(Array<Judgment>(7).fill('miss'));
    expect(checkOutcome(seven, 100)).toBeNull();
    const eight = playJudgment(seven, 'miss');
    expect(checkOutcome(eight, 100)).toBe('fail');
  });

  it('completes when every note has been judged', () => {
    const state = play(['perfect', 'good', 'miss']);
    expect(checkOutcome(state, 4)).toBeNull();
    expect(checkOutcome(state, 3)).toBe('complete');
  });

  it('fails rather than completes if the last note is the 8th miss', () => {
    const state = play(Array<Judgment>(8).fill('miss'));
    expect(checkOutcome(state, 8)).toBe('fail');
  });
});

describe('calculateAccuracy', () => {
  it('counts Perfect as 100%, Good as 60%, and Miss as 0%', () => {
    expect(calculateAccuracy({ perfect: 1, good: 0, miss: 0 })).toBe(100);
    expect(calculateAccuracy({ perfect: 0, good: 1, miss: 0 })).toBe(60);
    expect(calculateAccuracy({ perfect: 0, good: 0, miss: 1 })).toBe(0);
  });

  it('matches a hand-calculated value with one decimal place', () => {
    // (5×118 + 3×21) / (5 × 142) × 100 = 653 / 710 × 100 = 91.97… → 92.0
    expect(calculateAccuracy({ perfect: 118, good: 21, miss: 3 })).toBe(92);
    // (5×2 + 3×1) / (5 × 4) × 100 = 13 / 20 × 100 = 65
    expect(calculateAccuracy({ perfect: 2, good: 1, miss: 1 })).toBe(65);
    // (5×1 + 3×1) / (5 × 3) × 100 = 8 / 15 × 100 = 53.33… → 53.3
    expect(calculateAccuracy({ perfect: 1, good: 1, miss: 1 })).toBe(53.3);
  });

  it('is 0 when no note has been judged', () => {
    expect(calculateAccuracy({ perfect: 0, good: 0, miss: 0 })).toBe(0);
  });
});

describe('buildResult', () => {
  it('builds a Complete result where the counts add up to the judged notes', () => {
    const judgments: Judgment[] = ['perfect', 'perfect', 'good', 'miss'];
    const state = play(judgments);
    const result = buildResult(state, checkOutcome(state, judgments.length) ?? 'complete');
    expect(result.outcome).toBe('complete');
    expect(result.counts.perfect + result.counts.good + result.counts.miss).toBe(judgments.length);
    expect(result.score).toBe(state.score);
    expect(result.accuracy).toBe(calculateAccuracy(state.counts));
  });

  it('builds a Fail result from the record up to the 8th miss', () => {
    const judgments: Judgment[] = ['perfect', 'good', ...Array<Judgment>(8).fill('miss')];
    const state = play(judgments);
    const outcome = checkOutcome(state, 50);
    expect(outcome).toBe('fail');
    const result = buildResult(state, 'fail');
    expect(result.counts).toEqual({ perfect: 1, good: 1, miss: 8 });
    expect(result.score).toBe(8); // 5 + 3
  });
});