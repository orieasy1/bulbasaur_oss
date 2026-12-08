import { expect, it } from 'vitest';
import { getSongs } from '../../src/core/defaultSongs';
import { navigate } from '../../src/core/navigation';
import { LEAD_IN, startGameplay } from './gameplayFixture';

const twinkle = getSongs()[0];

it.each(getSongs())('completes $id with every real MIDI note judged Perfect', (song) => {
  const play = startGameplay(song);
  for (const note of play.notes) {
    play.setRealTime(LEAD_IN + note.startTime);
    play.tap(note.key);
    expect(play.frame()).toBe(0);
  }
  expect(play.session.takeResult()).toBeNull();
  play.setRealTime(LEAD_IN + play.duration + 0.001);
  play.frame();
  expect(play.session.takeResult()).toMatchObject({
    outcome: 'complete', accuracy: 100, counts: { perfect: play.notes.length, good: 0, miss: 0 },
  });
  play.frame();
  expect(play.session.takeResult()).toBeNull();
});

it('fails without input on the eighth overdue MIDI note and delivers the result once', () => {
  const play = startGameplay(twinkle);
  for (const note of play.notes.slice(0, 7)) {
    play.setRealTime(LEAD_IN + note.startTime + 0.151);
    expect(play.frame()).toBe(1);
    expect(play.session.takeResult()).toBeNull();
  }
  const eighth = play.notes[7];
  play.setRealTime(LEAD_IN + eighth.startTime + 0.150);
  expect(play.frame()).toBe(0);
  expect(play.session.takeResult()).toBeNull();
  play.setRealTime(LEAD_IN + eighth.startTime + 0.151);
  expect(play.frame()).toBe(1);
  expect(play.session.takeResult()).toEqual({
    outcome: 'fail', score: 0, accuracy: 0, counts: { perfect: 0, good: 0, miss: 8 },
  });
  play.setRealTime(LEAD_IN + play.duration);
  expect(play.frame()).toBe(0);
  expect(play.session.takeResult()).toBeNull();
});

it('scores mixed input against the real melody and preserves lives for a targetless key', () => {
  const play = startGameplay(twinkle);
  const [first, second, third, fourth] = play.notes;
  for (const note of [first, second]) {
    play.setRealTime(LEAD_IN + note.startTime);
    play.tap(note.key);
  }

  const streak = { score: 10.25, combo: 2, lives: 8, counts: { perfect: 2, good: 0, miss: 0 } };
  expect(play.session.getState()).toEqual(streak);
  play.setRealTime(LEAD_IN + (second.startTime + third.startTime) / 2);
  play.tap('KeyW');
  expect(play.session.getState()).toEqual(streak);

  play.setRealTime(LEAD_IN + third.startTime + 0.1);
  play.tap(third.key);
  expect(play.session.getState()).toMatchObject({ score: 13.25, combo: 0, lives: 8 });
  play.setRealTime(LEAD_IN + fourth.startTime);
  play.tap('KeyW');
  expect(play.session.getState()).toEqual({
    score: 13.25, combo: 0, lives: 7, counts: { perfect: 2, good: 1, miss: 1 },
  });

  for (const note of play.notes.slice(4)) {
    play.setRealTime(LEAD_IN + note.startTime);
    play.tap(note.key);
    play.frame();
  }
  play.setRealTime(LEAD_IN + play.duration + 0.001);
  play.frame();
  // Twinkle has 84 notes: 82 Perfects, 1 Good and 1 Miss.
  // The first two Perfects score 10.25, Good scores 3, and the final streak is 80 notes.
  // Score: 13.25 + 80 * 5 + 0.25 * (79 * 80 / 2). Accuracy: (82 * 5 + 3) / 420.
  expect(play.session.takeResult()).toEqual({
    outcome: 'complete', score: 1203.25, accuracy: 98.3, counts: { perfect: 82, good: 1, miss: 1 },
  });
});

it('retries the same song and speed with fresh play and note states', () => {
  const initial = startGameplay(twinkle, 2);
  initial.setRealTime((LEAD_IN + initial.notes[0].startTime) / 2);
  initial.tap(initial.notes[0].key);
  initial.setRealTime((LEAD_IN + initial.notes[1].startTime + 0.302) / 2);
  initial.frame();
  initial.setRealTime((LEAD_IN + initial.notes[2].startTime) / 2);
  initial.tap(initial.notes[2].key);
  expect(initial.session.getState()).toMatchObject({ score: 10, combo: 1, lives: 7 });
  initial.setRealTime((LEAD_IN + initial.duration) / 2 + 0.001);
  initial.frame();
  const result = initial.session.takeResult();
  expect(result?.outcome).toBe('fail');
  if (!result) throw new Error('Expected a result to retry');

  const afterFinish = navigate({ screen: 'play', songId: twinkle.id, speed: 2 }, { type: 'FINISH', result });
  if (!afterFinish) throw new Error('Expected FINISH to enter the result screen');
  const afterRetry = navigate(afterFinish, { type: 'RETRY' });
  expect(afterRetry).toEqual({ screen: 'play', songId: twinkle.id, speed: 2 });
  const retry = startGameplay(getSongs().find(({ id }) => id === afterRetry?.songId)!, afterRetry?.speed);
  expect(retry.session.getState()).toEqual({
    score: 0, combo: 0, lives: 8, counts: { perfect: 0, good: 0, miss: 0 },
  });
  expect(retry.states).toEqual(retry.notes.map(({ id }) => ({ noteId: id, status: 'pending' })));
  retry.setRealTime((LEAD_IN + retry.notes[0].startTime) / 2);
  retry.tap(retry.notes[0].key);
  expect(retry.session.getState()).toMatchObject({ score: 5, combo: 1, lives: 8 });
});
