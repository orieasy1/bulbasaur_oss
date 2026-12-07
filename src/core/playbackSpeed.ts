import type { PlaybackSpeed } from '../types/game';

/** The eight playback speeds (#43). #22 lets the player choose one. */
export const PLAYBACK_SPEEDS: readonly PlaybackSpeed[] = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2];

/** Speed text with two decimals, e.g. 1 → "1.00x", 0.25 → "0.25x" */
export function formatSpeed(speed: PlaybackSpeed): string {
  return `${speed.toFixed(2)}x`;
}

/** HUD tag text, as in the design: 1 → "x1.0", 1.5 → "x1.5", 0.25 → "x0.25" */
export function formatHudSpeed(speed: PlaybackSpeed): string {
  return `x${Number.isInteger(speed) ? speed.toFixed(1) : String(speed)}`;
}