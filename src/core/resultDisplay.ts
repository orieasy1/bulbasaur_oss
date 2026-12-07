import type { GameResult, Judgment } from '../types/game';
import { getSongs } from './defaultSongs';
import { formatScore } from './scoring';

export const RESULT_BAR_CELLS = 10;
const JUDGMENTS: readonly Judgment[] = ['perfect', 'good', 'miss'];

export function createResultDisplay(result: GameResult, songId: string | null) {
  const { outcome, score, accuracy, counts } = result;
  const complete = outcome === 'complete';
  const total = counts.perfect + counts.good + counts.miss;

  return {
    songTitle: getSongs().find(({ id }) => id === songId)?.title ?? 'Unknown song',
    title: complete ? 'COMPLETE' : 'FAIL',
    titleStyle: complete ? 'success' as const : 'fail' as const,
    messages: complete
      ? ['You played the song to the end.']
      : ['Ended after 8 misses.', 'Here is your record up to that point.'],
    score: `${formatScore(score)} PT`,
    accuracy: `${accuracy.toFixed(1)}%`,
    rows: JUDGMENTS.map((judgment) => {
      const count = counts[judgment];
      const filled = count === 0 ? 0 : Math.max(1, Math.round(count / total * RESULT_BAR_CELLS));
      return { judgment, count, filled };
    }),
  };
}
