import { expect, it } from 'vitest';
import { getSongs } from '../../src/core/defaultSongs';
import { INITIAL_STATE, MVP_RULES, OPTIONS_RULES, PAUSE_RULES, navigate, type NavEvent, type NavState } from '../../src/core/navigation';
import { notePosition } from '../../src/core/noteGeometry';
import { createResultDisplay } from '../../src/core/resultDisplay';
import { playSelectedSong } from '../../src/core/songSelection';
import { LEAD_IN, startGameplay } from './gameplayFixture';

const twinkle = getSongs()[0];
const rules = [...OPTIONS_RULES, ...MVP_RULES, ...PAUSE_RULES];

function move(state: NavState, event: NavEvent, screen: string) {
  const next = navigate(state, event, rules);
  expect(next?.screen).toBe(screen);
  if (!next) throw new Error(`Expected ${event.type} to reach ${screen}`);
  return next;
}

it('carries a real session result through the app rules and clears it on every exit', () => {
  const selection = move(INITIAL_STATE, { type: 'START' }, 'songSelect');
  const options = move(selection, playSelectedSong(0), 'playOptions');
  expect(options.songId).toBe('twinkle');
  const gameplay = move(options, { type: 'START_PLAY', speed: 0.5 }, 'play');
  expect(gameplay).toMatchObject({ songId: 'twinkle', speed: 0.5 });

  const play = startGameplay(twinkle, gameplay.speed);
  play.setRealTime((LEAD_IN + play.notes[7].startTime) / 0.5 + 0.151);
  expect(play.frame()).toBe(8);
  const result = play.session.takeResult();
  if (!result) throw new Error('Expected the gameplay result');

  const resultScreen = move(gameplay, { type: 'FINISH', result }, 'result');
  expect(resultScreen.result).toBe(result);
  expect(createResultDisplay(result, resultScreen.songId)).toMatchObject({
    title: 'FAIL', songTitle: 'Twinkle Twinkle Little Star', score: '000.00 PT', accuracy: '0.0%',
  });
  for (const [type, screen] of [['RETRY', 'play'], ['TITLE', 'title'], ['SONG_SELECT', 'songSelect']]) {
    expect(move(resultScreen, { type }, screen)).toEqual({ screen, songId: 'twinkle', speed: 0.5 });
  }
});

it.each([
  { speed: 0.5, arrival: 5.2, end: 119.2 },
  { speed: 2, arrival: 1.3, end: 29.8 },
])('keeps real-time judgment windows and uses the MIDI timeline at $speed x', ({ speed, arrival, end }) => {
  const play = startGameplay(twinkle, speed);
  const [first, next] = play.notes;
  play.setRealTime(LEAD_IN / speed + 0.070);
  play.tap(first.key);
  expect(play.states[0].status).toBe('perfect');

  play.setRealTime(arrival);
  expect(play.clock.now()).toBeCloseTo(next.startTime);
  expect(notePosition(next.startTime, 0.3, play.clock.now(), 90, 45).bottom).toBeCloseTo(90);
  play.setRealTime(arrival + 0.071);
  play.tap(next.key);
  expect(play.states[1].status).toBe('good');

  play.setRealTime(end - 0.001);
  expect(play.clock.takeEndSignal()).toBe(false);
  play.setRealTime(end + 0.001);
  expect(play.clock.takeEndSignal()).toBe(true);
  expect(play.clock.now()).toBeCloseTo(57.6);
  expect(play.clock.takeEndSignal()).toBe(false);
});

it('preserves clock position and judgments across paused frames then accepts the next real note', () => {
  const play = startGameplay(twinkle);
  const [first, next] = play.notes;
  play.setRealTime(LEAD_IN + first.startTime);
  play.tap(first.key);
  const pauseTime = LEAD_IN + 0.2;
  play.setRealTime(pauseTime);
  play.clock.pause();
  const songTime = play.clock.now();
  const beforePause = play.session.getState();
  const pausedFor = 10;
  play.setRealTime(pauseTime + pausedFor);
  expect(play.frame()).toBe(0);
  expect(play.clock.now()).toBe(songTime);
  expect(play.session.getState()).toEqual(beforePause);
  expect(play.states[1].status).toBe('pending');

  play.clock.resume();
  expect(play.clock.now()).toBeCloseTo(songTime);
  play.setRealTime(LEAD_IN + next.startTime + pausedFor);
  play.tap(next.key);
  expect(play.states[1].status).toBe('perfect');
  expect(play.session.getState()).toMatchObject({ score: 10.25, combo: 2, lives: 8 });
});
