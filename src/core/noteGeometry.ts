import type { GameNote, NoteState } from '../types/game';

export const WHITE_LANE_COUNT = 7;
const NOTE_GAP_PX = 3;
const MIN_NOTE_HEIGHT_PX = 2;
const LANE_CENTERS = [0.5, 1, 1.5, 2, 2.5, 3.5, 4, 4.5, 5, 5.5, 6, 6.5];

/** Horizontal geometry in white-key widths. Black notes sit between white-key centers. */
export function noteLane(pitchClass: number) {
  const center = LANE_CENTERS[pitchClass];
  const isBlack = Number.isInteger(center);
  return { center, width: isBlack ? 0.48 : 0.86, isBlack };
}

/** The leading (bottom) edge reaches the judgment line at the note start time. */
export function notePosition(start: number, duration: number, now: number, lineY: number, pixelsPerSecond: number) {
  const bottom = lineY + (now - start) * pixelsPerSecond;
  const height = Math.max(MIN_NOTE_HEIGHT_PX, duration * pixelsPerSecond - NOTE_GAP_PX);
  return { top: bottom - height, bottom };
}

export function isNoteVisible(
  status: NoteState['status'],
  { top, bottom }: ReturnType<typeof notePosition>,
  laneHeight: number,
): boolean {
  return status === 'pending' && bottom > 0 && top < laneHeight;
}

export function noteDuration(note: GameNote): number {
  return Math.max(...note.sounds.map(({ duration }) => duration));
}
