import type { GameNote } from '../types/game';

/** Octave used when there is no target note and no target note has been played yet (design doc 5.4). */
export const DEFAULT_OCTAVE = 4;

/** Octave of a MIDI pitch: C4 (60) is octave 4, C5 (72) is octave 5. */
export function octaveOf(pitch: number): number {
  return Math.floor(pitch / 12) - 1;
}

/** The highest original pitch of a note. A grouped note has several sounds (design doc 7.1). */
function highestPitch(note: GameNote): number {
  return Math.max(...note.sounds.map((sound) => sound.pitch));
}

/**
 * The pitch to play for a wrong key, or for a key press that has no target note.
 * It is the pressed pitch class in the octave of the target note (design doc 5.2):
 *   12 * (octave + 1) + pitch class
 * A correct key does not use this: it plays the original sounds of the target note.
 *
 * - target: the note chosen by the judgment logic, or null if there is none
 * - lastTarget: the last note that was a target, or null if there has been none yet.
 *   The caller keeps it. It is used only when target is null.
 * - octave of a grouped note: the octave of its highest sound (design doc 7.1)
 * - no target and no last target: octave 4 (design doc 5.4)
 * - a result above 127 is lowered by one octave
 *
 * @param inputPitchClass the pressed key as a pitch class, integer 0-11
 */
export function getOutputPitch(inputPitchClass: number, target: GameNote | null, lastTarget: GameNote | null): number {
  const reference = target ?? lastTarget;
  const octave = reference === null ? DEFAULT_OCTAVE : octaveOf(highestPitch(reference));
  const pitch = 12 * (octave + 1) + inputPitchClass;
  return pitch > 127 ? pitch - 12 : pitch;
}
