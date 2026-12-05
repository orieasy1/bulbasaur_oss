import { codeToPitchClass, readKeyDown, type KeyDownInput } from './keyMapping';

type NoteOnListener = (pitchClass: number, songTime: number) => void;
type NoteOffListener = (pitchClass: number) => void;

export function createPlayInput(clock: { now: () => number }, duration: number) {
  const pressed = new Set<number>();
  const noteOnListeners = new Set<NoteOnListener>();
  const noteOffListeners = new Set<NoteOffListener>();

  return {
    onNoteOn(listener: NoteOnListener): () => void {
      noteOnListeners.add(listener);
      return () => { noteOnListeners.delete(listener); };
    },
    onNoteOff(listener: NoteOffListener): () => void {
      noteOffListeners.add(listener);
      return () => { noteOffListeners.delete(listener); };
    },
    press(event: KeyDownInput): number | null {
      const pitchClass = readKeyDown(event);
      if (pitchClass === null || pressed.has(pitchClass)) return null;

      const songTime = clock.now();
      if (songTime >= duration) return null;

      pressed.add(pitchClass);
      for (const listener of noteOnListeners) listener(pitchClass, songTime);
      return pitchClass;
    },
    release(code: string): number | null {
      const pitchClass = codeToPitchClass(code);
      if (pitchClass === null || !pressed.delete(pitchClass)) return null;
      for (const listener of noteOffListeners) listener(pitchClass);
      return pitchClass;
    },
    releaseAll(): number[] {
      const released = [...pressed];
      pressed.clear();
      for (const pitchClass of released) {
        for (const listener of noteOffListeners) listener(pitchClass);
      }
      return released;
    },
  };
}
