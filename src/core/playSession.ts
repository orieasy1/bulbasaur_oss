import type { GameNote, GameResult, Judgment, NoteState } from '../types/game';
import { collectMissed, judgeKey } from './judgment';
import { buildResult, createPlayState, playJudgment } from './result';

/**
 * One play of a song: judgment, score, lives, and the final result.
 * `speed` is passed to judgment so the windows stay fixed in real time (#43).
 */
export function createPlaySession(notes: GameNote[], noteStates: NoteState[], speed = 1) {
  let state = createPlayState();
  let finished = false;
  let pendingResult: GameResult | null = null;

  function finish(outcome: GameResult['outcome']) {
    finished = true;
    pendingResult = buildResult(state, outcome);
  }

  function apply(judgment: Judgment) {
    state = playJudgment(state, judgment);
    if (state.lives === 0) finish('fail');
  }

  return {
    getState: () => state,
    judgeInput(pitchClass: number, time: number) {
      if (finished) return null;
      const result = judgeKey(notes, noteStates, pitchClass, time, speed);
      if (result) apply(result.judgment);
      return result;
    },
    updateFrame(time: number, takeEndSignal: () => boolean): number {
      if (finished) return 0;
      const missed = collectMissed(notes, noteStates, time, speed);
      let applied = 0;
      for (const _ of missed) {
        apply('miss');
        applied++;
        if (finished) return applied;
      }
      if (takeEndSignal()) finish('complete');
      return applied;
    },
    takeResult(): GameResult | null {
      const result = pendingResult;
      pendingResult = null;
      return result;
    },
  };
}