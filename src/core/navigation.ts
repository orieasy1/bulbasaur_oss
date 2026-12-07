import type { GameResult } from '../types/game';

/**
 * Screen navigation rules (#14, design doc 16).
 * Pure functions only, so the rules can be tested without a browser.
 */

export type ScreenId = string; // 'title', 'songSelect', 'play', 'result', ...

export interface NavState {
  screen: ScreenId;
  songId: string | null; // the song being played, kept for RETRY
  result?: GameResult; // available on the result screen
}

export interface NavEvent {
  type: string; // e.g. 'START', 'PLAY_SONG'
  songId?: string; // needed when choosing a song
  result?: GameResult; // required for FINISH into the result screen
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

export const INITIAL_STATE: NavState = { screen: 'title', songId: null };

/**
 * Returns the next state, or null if the move is not allowed.
 * The song is kept unless the event chooses a new one, so RETRY plays the same song.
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

  if (event.type === 'FINISH' && rule.to === 'result') {
    return event.result ? { screen: rule.to, songId, result: event.result } : null;
  }

  return { screen: rule.to, songId };
}