import { expect, it } from 'vitest';
import { createResultDisplay } from '../src/core/resultDisplay';
import type { GameResult } from '../src/types/game';

const complete: GameResult = {
  outcome: 'complete', score: 5.25, accuracy: 92.4, counts: { perfect: 118, good: 21, miss: 3 },
};
const fail: GameResult = {
  outcome: 'fail', score: 188.5, accuracy: 76.1, counts: { perfect: 61, good: 18, miss: 8 },
};

it('shows the completion title, success style, message, song, and formatted score', () => {
  expect(createResultDisplay(complete, 'twinkle')).toMatchObject({
    title: 'COMPLETE', titleStyle: 'success', messages: ['You played the song to the end.'],
    songTitle: 'Twinkle Twinkle Little Star', score: '005.25 PT', accuracy: '92.4%',
  });
});

it('shows the failure title, fail style, and two-line message', () => {
  expect(createResultDisplay(fail, 'greensleeves')).toMatchObject({
    title: 'FAIL', titleStyle: 'fail',
    messages: ['Ended after 8 misses.', 'Here is your record up to that point.'],
    songTitle: 'Greensleeves', score: '188.50 PT', accuracy: '76.1%',
  });
});

it.each([
  { result: complete, fills: [8, 1, 1] },
  { result: fail, fills: [7, 2, 1] },
])('rounds the $result.outcome example proportions and preserves exact counts', ({ result, fills }) => {
  const { rows } = createResultDisplay(result, 'twinkle');
  expect(rows.map(({ judgment }) => judgment)).toEqual(['perfect', 'good', 'miss']);
  expect(rows.map(({ count }) => count)).toEqual(Object.values(result.counts));
  expect(rows.map(({ filled }) => filled)).toEqual(fills);
});

it.each([
  { counts: { perfect: 0, good: 0, miss: 0 }, fills: [0, 0, 0] },
  { counts: { perfect: 199, good: 1, miss: 0 }, fills: [10, 1, 0] },
  { counts: { perfect: 1, good: 0, miss: 0 }, fills: [10, 0, 0] },
  { counts: { perfect: 851, good: 149, miss: 0 }, fills: [9, 1, 0] },
  { counts: { perfect: 850, good: 150, miss: 0 }, fills: [9, 2, 0] },
])('rounds and clamps the bars for $counts', ({ counts, fills }) => {
  const display = createResultDisplay({ ...complete, score: 0, accuracy: 0, counts }, null);
  expect(display.rows.map(({ count }) => count)).toEqual(Object.values(counts));
  expect(display.rows.map(({ filled }) => filled)).toEqual(fills);
  expect(display.accuracy).toBe('0.0%');
});

it.each([[80, '80.0%'], [100, '100.0%']])('formats supplied accuracy %s without recalculating it', (accuracy, expected) => {
  expect(createResultDisplay({ ...complete, accuracy }, 'twinkle').accuracy).toBe(expected);
});

it.each([null, 'missing'])('uses a fallback for song ID %s', (songId) => {
  expect(createResultDisplay(complete, songId).songTitle).toBe('Unknown song');
});
