/**
 * Physical key position (KeyboardEvent.code) → pitch class (design doc 4.1).
 * `code` is used instead of `key` so the mapping works in Korean input mode
 * and does not change with Shift or Caps Lock.
 */
const CODE_TO_PITCH_CLASS: Readonly<Record<string, number>> = {
  KeyA: 0, // C
  KeyW: 1, // C#
  KeyS: 2, // D
  KeyE: 3, // D#
  KeyD: 4, // E
  KeyH: 5, // F
  KeyU: 6, // F#
  KeyJ: 7, // G
  KeyI: 8, // G#
  KeyK: 9, // A
  KeyO: 10, // A#
  KeyL: 11, // B
};

export function codeToPitchClass(code: string): number | null {
  return CODE_TO_PITCH_CLASS[code] ?? null;
}

/** The two fields of a KeyboardEvent we need, so the function can be tested without a browser */
export interface KeyDownInput {
  code: string;
  repeat: boolean;
}

/** Returns the pitch class for a new key press, or null for key repeat and unmapped keys */
export function readKeyDown(event: KeyDownInput): number | null {
  if (event.repeat) return null; // OS auto-repeat while the key is held (design doc 7.3)
  return codeToPitchClass(event.code);
}

/** The reverse of codeToPitchClass: the key to press for a pitch class (0-11), or null if there is none */
export function pitchClassToCode(pitchClass: number): string | null {
  const entry = Object.entries(CODE_TO_PITCH_CLASS).find(([, value]) => value === pitchClass);
  return entry === undefined ? null : entry[0];
}