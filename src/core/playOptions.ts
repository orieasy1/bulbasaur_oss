import type { PlaybackSpeed } from '../types/game';
import { codeToPitchClass } from './keyMapping';
import { PLAYBACK_SPEEDS } from './playbackSpeed';

/** Volume bar: 10 cells, 10 per cell (#22, #15) */
export const VOLUME_CELLS = 10;

/** Number of filled cells on the speed bar for a speed, e.g. 1x → 4 of 8 */
export function speedCells(speed: PlaybackSpeed): number {
  return PLAYBACK_SPEEDS.indexOf(speed) + 1;
}

/** Speed for a clicked cell on the speed bar (0-based index) */
export function speedFromCell(cellIndex: number): PlaybackSpeed {
  const index = Math.min(PLAYBACK_SPEEDS.length - 1, Math.max(0, cellIndex));
  return PLAYBACK_SPEEDS[index];
}

/** Number of filled cells on the volume bar, e.g. 70 → 7 */
export function volumeCells(volume: number): number {
  return Math.min(VOLUME_CELLS, Math.max(0, Math.round(volume / (100 / VOLUME_CELLS))));
}

/**
 * Volume for a clicked cell on the volume bar (0-based index): 1st cell → 10, 10th cell → 100.
 * Clicking the last filled cell again lowers it by one cell, so the first cell can turn the volume to 0.
 */
export function volumeFromCell(cellIndex: number, currentVolume: number): number {
  const index = Math.min(VOLUME_CELLS - 1, Math.max(0, cellIndex));
  const step = 100 / VOLUME_CELLS;
  if (index + 1 === volumeCells(currentVolume)) return index * step;
  return (index + 1) * step;
}

/** Note names by pitch class, shown on the key guide when note names are on */
export const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'] as const;

const BLACK_PITCH_CLASSES = new Set([1, 3, 6, 8, 10]);

/** The two keyboard rows shown on the key guide (design page 3). R, T, Y, F, G are not used. */
export const KEY_GUIDE_ROWS = [
  ['W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O'],
  ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L'],
] as const;

export interface KeyGuideItem {
  letter: string;
  kind: 'white' | 'black' | 'unused';
  noteName: string | null;
}

/** What one keyboard letter does, read from the #10 key table */
export function keyGuideItem(letter: string): KeyGuideItem {
  const pitchClass = codeToPitchClass(`Key${letter}`);
  if (pitchClass === null) return { letter, kind: 'unused', noteName: null };
  return {
    letter,
    kind: BLACK_PITCH_CLASSES.has(pitchClass) ? 'black' : 'white',
    noteName: NOTE_NAMES[pitchClass],
  };
}