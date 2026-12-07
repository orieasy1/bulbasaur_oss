import type { GameNote, Judgment, NoteState } from '../types/game';

/** Judgment windows in seconds of real time (design doc 3.2, 12.1) */
export const PERFECT_WINDOW_SEC = 0.07;
export const GOOD_WINDOW_SEC = 0.15;

/**
 * Seconds → whole milliseconds. Comparing raw seconds is unsafe:
 * in JavaScript, 0.07 * 1000 is 70.00000000000001.
 */
const toMs = (seconds: number) => Math.round(seconds * 1000);

/**
 * Song-time difference → real-time milliseconds (#43).
 * At 2x speed, 0.14 song seconds pass in 0.07 real seconds, so the windows stay the same for the player.
 */
const realMs = (songDelta: number, speed: number) => Math.abs(toMs(songDelta / speed));

export function judgeTiming(inputTime: number, noteTime: number, speed = 1): Judgment {
  const deltaMs = realMs(inputTime - noteTime, speed);
  if (deltaMs <= toMs(PERFECT_WINDOW_SEC)) return 'perfect';
  if (deltaMs <= toMs(GOOD_WINDOW_SEC)) return 'good';
  return 'miss';
}

/** One "pending" state per note; create new states to retry a song (design doc 6.2) */
export function createNoteStates(notes: GameNote[]): NoteState[] {
  return notes.map((n) => ({ noteId: n.id, status: 'pending' }));
}

/**
 * Judges one key press and updates `states`.
 * Target rule (confirmed in PR #38):
 *   1. nearest pending note with the same pitch class within ±150 ms → judged by timing
 *   2. otherwise nearest pending note within ±150 ms → wrong-key Miss
 *   3. otherwise no target → returns null
 * Windows are in real time, so `speed` converts the song-time difference (#43).
 */
export function judgeKey(
  notes: GameNote[],
  states: NoteState[],
  pitchClass: number,
  inputTime: number,
  speed = 1,
): { noteId: number; judgment: Judgment } | null {
  const pending = new Set(states.filter((s) => s.status === 'pending').map((s) => s.noteId));
  const candidates = notes.filter(
    (n) => pending.has(n.id) && realMs(inputTime - n.startTime, speed) <= toMs(GOOD_WINDOW_SEC),
  );
  if (candidates.length === 0) return null;

  const nearest = (list: GameNote[]) =>
    list.reduce((a, b) => (Math.abs(b.startTime - inputTime) < Math.abs(a.startTime - inputTime) ? b : a));

  const sameClass = candidates.filter((n) => n.pitchClass === pitchClass);
  let result: { noteId: number; judgment: Judgment };
  if (sameClass.length > 0) {
    const target = nearest(sameClass);
    result = { noteId: target.id, judgment: judgeTiming(inputTime, target.startTime, speed) };
  } else {
    result = { noteId: nearest(candidates).id, judgment: 'miss' }; // wrong key
  }

  setStatus(states, result.noteId, result.judgment);
  return result;
}

/** Marks pending notes that passed the judgment line by more than 150 ms (real time) as Miss. Returns their ids. */
export function collectMissed(notes: GameNote[], states: NoteState[], gameTime: number, speed = 1): number[] {
  const missed: number[] = [];
  for (const note of notes) {
    const state = states.find((s) => s.noteId === note.id);
    if (state?.status === 'pending' && toMs((gameTime - note.startTime) / speed) > toMs(GOOD_WINDOW_SEC)) {
      state.status = 'miss';
      missed.push(note.id);
    }
  }
  return missed;
}

function setStatus(states: NoteState[], noteId: number, judgment: Judgment) {
  const state = states.find((s) => s.noteId === noteId);
  if (state) state.status = judgment;
}