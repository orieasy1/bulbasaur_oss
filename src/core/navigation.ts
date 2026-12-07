import type { GameResult, PlaybackSpeed } from '../types/game';

/**
 * Screen navigation rules (#14, design doc 16).
 * Pure functions only, so the rules can be tested without a browser.
 */

export type ScreenId = string; // 'title', 'songSelect', 'play', 'result', ...

export interface NavState {
  screen: ScreenId;
  songId: string | null; // the song being played, kept for RETRY
  result?: GameResult; // available on the result screen
  speed?: PlaybackSpeed; // chosen on the play options screen (#22), kept for RETRY and START OVER
}

export interface NavEvent {
  type: string; // e.g. 'START', 'PLAY_SONG'
  songId?: string; // needed when choosing a song
  result?: GameResult; // required for FINISH into the result screen
  speed?: PlaybackSpeed; // set by START_PLAY on the play options screen (#22)
}

export interface NavRule {
  from: ScreenId;
  event: string;
  to: ScreenId;
}

/** MVP flow: title → song select → play → result. Phase 02 screens add their own rules. */
export const MVP_RULES: readonly NavRule[] = [
  { from: 'title', event: 'START', to: 'songSelect' },
  { from: 'songSelect', event: 'PLAY_SONG', to: 'play' },
  { from: 'play', event: 'FINISH', to: 'result' }, // song ends or fails
  { from: 'result', event: 'TITLE', to: 'title' },
  { from: 'result', event: 'SONG_SELECT', to: 'songSelect' },
  { from: 'result', event: 'RETRY', to: 'play' },
];

/** Moves from the pause screen (#27). The pause screen is an overlay on the play screen. */
export const PAUSE_RULES: readonly NavRule[] = [
  { from: 'play', event: 'SONG_SELECT', to: 'songSelect' },
  { from: 'play', event: 'RETRY', to: 'play' }, // START OVER: same song from the beginning
];

/**
 * Play options screen between song select and play (#22).
 * Pass these rules before MVP_RULES: the first matching rule wins,
 * so PLAY_SONG from song select opens the play options screen instead of play.
 */
export const OPTIONS_RULES: readonly NavRule[] = [
  { from: 'songSelect', event: 'PLAY_SONG', to: 'playOptions' },
  { from: 'playOptions', event: 'START_PLAY', to: 'play' },
  { from: 'playOptions', event: 'SONG_SELECT', to: 'songSelect' },
];

export const INITIAL_STATE: NavState = { screen: 'title', songId: null };

/**
 * Returns the next state, or null if the move is not allowed.
 * The song and the speed are kept unless the event sets new ones,
 * so RETRY and START OVER play the same song at the same speed.
 */
export function navigate(
  state: NavState,
  event: NavEvent,
  rules: readonly NavRule[] = MVP_RULES,
): NavState | null {
  const rule = rules.find((r) => r.from === state.screen && r.event === event.type);
  if (!rule) return null;

  const songId = event.songId ?? state.songId;
  if (rule.to === 'play' && !songId) return null; // cannot play without a song

  const speed = event.speed ?? state.speed;
  const kept = speed === undefined ? {} : { speed };

  if (event.type === 'FINISH' && rule.to === 'result') {
    return event.result ? { screen: rule.to, songId, ...kept, result: event.result } : null;
  }

  return { screen: rule.to, songId, ...kept };
}