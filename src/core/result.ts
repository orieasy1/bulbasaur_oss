import type { GameResult, Judgment, JudgmentCounts, PlayState } from '../types/game';
import { applyJudgment } from './scoring';

export const START_LIVES = 8;

/** State at the start of a song (also used for retry) */
export function createPlayState(): PlayState {
  return { score: 0, combo: 0, counts: { perfect: 0, good: 0, miss: 0 }, lives: START_LIVES };
}

/**
 * Counts the judgment and removes one life on a miss. Score and combo are not changed (#12).
 * Returns a new state; the input state is not changed.
 */
export function recordJudgment(state: PlayState, judgment: Judgment): PlayState {
  return {
    ...state,
    counts: { ...state.counts, [judgment]: state.counts[judgment] + 1 },
    lives: judgment === 'miss' ? Math.max(0, state.lives - 1) : state.lives,
  };
}

/** One call per judgment: score and combo (#12), then counts and lives (#13) */
export function playJudgment(state: PlayState, judgment: Judgment): PlayState {
  return recordJudgment(applyJudgment(state, judgment), judgment);
}

/**
 * 'fail' as soon as lives reach 0 (the 8th miss, decided in #7),
 * 'complete' when every note has been judged, otherwise null (still playing).
 */
export function checkOutcome(state: PlayState, noteCount: number): GameResult['outcome'] | null {
  if (state.lives <= 0) return 'fail';
  const { perfect, good, miss } = state.counts;
  if (perfect + good + miss >= noteCount) return 'complete';
  return null;
}

/**
 * Accuracy in percent with one decimal place (design doc 13.2):
 * (5 × Perfect + 3 × Good) / (5 × (Perfect + Good + Miss)) × 100. Perfect counts 100%, Good 60%, Miss 0%.
 * Only judged notes are counted, so a failed song uses the record up to that point.
 */
export function calculateAccuracy(counts: JudgmentCounts): number {
  const judged = counts.perfect + counts.good + counts.miss;
  if (judged === 0) return 0;
  const points = 5 * counts.perfect + 3 * counts.good;
  return Math.round((points * 1000) / (5 * judged)) / 10;
}

/** Result for the result screen (#28) */
export function buildResult(state: PlayState, outcome: GameResult['outcome']): GameResult {
  return {
    outcome,
    score: state.score,
    accuracy: calculateAccuracy(state.counts),
    counts: { ...state.counts },
  };
}