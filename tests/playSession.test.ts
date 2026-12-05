import { expect, it, vi } from 'vitest';
import { createNoteStates } from '../src/core/judgment';
import { createPlaySession } from '../src/core/playSession';
import { buildResult, createPlayState, playJudgment } from '../src/core/result';
import type { GameNote } from '../src/types/game';

function note(id: number, startTime: number): GameNote {
  return { id, startTime, pitchClass: 0, key: 'KeyA', sounds: [{ pitch: 60, duration: 0.5, velocity: 1 }] };
}

function start(notes: GameNote[]) {
  const states = createNoteStates(notes);
  return { states, session: createPlaySession(notes, states) };
}

it('updates the shared notes and state for a correct key and a wrong key', () => {
  const { session, states } = start([note(1, 0), note(2, 1), note(3, 2)]);
  expect(session.judgeInput(0, 0)).toEqual({ noteId: 1, judgment: 'perfect' });
  expect(session.getState()).toMatchObject({ score: 5, combo: 1 });
  expect(session.judgeInput(0, 1.1)).toEqual({ noteId: 2, judgment: 'good' });
  expect(session.judgeInput(2, 2)).toEqual({ noteId: 3, judgment: 'miss' });
  expect(states.map(({ status }) => status)).toEqual(['perfect', 'good', 'miss']);
  expect(session.getState()).toEqual({ score: 8, combo: 0, lives: 7, counts: { perfect: 1, good: 1, miss: 1 } });
});

it('removes exactly one life for a wrong key with a pending target in range', () => {
  const { session, states } = start([note(1, 1)]);
  expect(session.judgeInput(2, 1)).toEqual({ noteId: 1, judgment: 'miss' });
  expect(session.getState()).toMatchObject({ lives: 7, counts: { miss: 1 } });
  expect(states[0].status).toBe('miss');

  expect(session.judgeInput(2, 1.01)).toBeNull();
  expect(session.updateFrame(1.2, () => false)).toBe(0);
  expect(session.getState()).toMatchObject({ lives: 7, counts: { miss: 1 } });
});

it('ignores absent targets during lead-in and play, and judges a first note inside the early window', () => {
  const { session, states } = start([note(1, 0)]);
  expect(session.judgeInput(0, -2)).toBeNull();
  expect(session.judgeInput(2, 0.5)).toBeNull();
  expect(session.getState()).toEqual(createPlayState());
  expect(states[0].status).toBe('pending');
  expect(session.judgeInput(0, -0.15)).toEqual({ noteId: 1, judgment: 'good' });
});

it('processes multiple misses once while retaining notes inside the judgment window', () => {
  const { session, states } = start([note(1, 0), note(2, 0.5), note(3, 1)]);
  const stillPlaying = () => false;
  expect(session.updateFrame(1.15, stillPlaying)).toBe(2);
  expect(session.updateFrame(1.15, stillPlaying)).toBe(0);
  expect(states.map(({ status }) => status)).toEqual(['miss', 'miss', 'pending']);
  expect(session.getState()).toMatchObject({ lives: 6, counts: { miss: 2 } });
  expect(session.takeResult()).toBeNull();
});

it('fails once on the eighth miss even when the clock would end on the same frame', () => {
  const { session } = start(Array.from({ length: 10 }, (_, index) => note(index + 1, index)));
  const clockEnded = vi.fn(() => true);
  expect(session.updateFrame(10, clockEnded)).toBe(8);
  expect(clockEnded).not.toHaveBeenCalled();
  expect(session.getState()).toMatchObject({ lives: 0, counts: { miss: 8 } });
  expect(session.takeResult()).toEqual(buildResult(session.getState(), 'fail'));
  expect(session.updateFrame(10, clockEnded)).toBe(0);
  expect(session.takeResult()).toBeNull();
});

it('fails immediately if a wrong key causes the eighth miss', () => {
  const { session } = start(Array.from({ length: 8 }, (_, index) => note(index + 1, index)));
  session.updateFrame(6.5, () => false);
  expect(session.judgeInput(2, 7)).toEqual({ noteId: 8, judgment: 'miss' });
  expect(session.takeResult()).toMatchObject({ outcome: 'fail', counts: { miss: 8 } });
  expect(session.judgeInput(0, 7)).toBeNull();
  expect(session.takeResult()).toBeNull();
});

it('completes only on the clock end signal with the result defined by the result module', () => {
  const { session } = start([note(1, 0), note(2, 1)]);
  session.judgeInput(0, 0);
  session.judgeInput(0, 1.1);
  session.updateFrame(1.2, () => false);
  expect(session.takeResult()).toBeNull();

  session.updateFrame(1.5, () => true);
  const expected = playJudgment(playJudgment(createPlayState(), 'perfect'), 'good');
  expect(session.takeResult()).toEqual(buildResult(expected, 'complete'));
  expect(session.takeResult()).toBeNull();
});

it('starts retry with fresh counters, combo, score, lives, and pending notes', () => {
  const notes = [note(1, 0), note(2, 1)];
  const first = start(notes);
  first.session.judgeInput(2, 0);
  first.session.judgeInput(0, 1);
  const retry = start(notes);
  expect(retry.session.getState()).toEqual(createPlayState());
  expect(retry.states.map(({ status }) => status)).toEqual(['pending', 'pending']);
  expect(retry.session.judgeInput(0, 0)).toEqual({ noteId: 1, judgment: 'perfect' });
});
