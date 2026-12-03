import type { Judgment, PlayState } from '../types/game';

/**
 * Points are calculated in hundredths (cents) so the result is exact:
 * in JavaScript, 5 * (1 + 0.05 * 23) is 10.750000000000002, but (500 + 25 * 23) / 100 is 10.75.
 */
const PERFECT_BASE_CENTS = 500; // 5 points
const COMBO_BONUS_CENTS = 25; // 5% of 5 points per previous combo
const GOOD_CENTS = 300; // 3 points

/** Points for one judgment (design doc 13.1). Perfect: 5 × (1 + previous combo × 5%), no cap. */
export function pointsFor(judgment: Judgment, previousCombo: number): number {
  if (judgment === 'perfect') return (PERFECT_BASE_CENTS + COMBO_BONUS_CENTS * previousCombo) / 100;
  if (judgment === 'good') return GOOD_CENTS / 100;
  return 0;
}

/**
 * Returns a new state with the score and combo updated. The input state is not changed.
 * Counts and lives are updated in #13.
 */
export function applyJudgment(state: PlayState, judgment: Judgment): PlayState {
  return {
    ...state,
    score: state.score + pointsFor(judgment, state.combo),
    combo: judgment === 'perfect' ? state.combo + 1 : 0,
  };
}

/** Score text with two decimal places and at least three digits before the point, e.g. 5.25 → "005.25" */
export function formatScore(score: number): string {
  return score.toFixed(2).padStart(6, '0');
}