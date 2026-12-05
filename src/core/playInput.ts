import { codeToPitchClass, readKeyDown, type KeyDownInput } from './keyMapping';

type NoteOnListener = (pitchClass: number, songTime: number) => void;

export function createPlayInput(clock: { now: () => number }, duration: number) {
  const pressed = new Set<number>();
  const listeners = new Set<NoteOnListener>();

  return {
    onNoteOn(listener: NoteOnListener): () => void {
      listeners.add(listener);
      return () => { listeners.delete(listener); };
    },
    press(event: KeyDownInput): number | null {
      const pitchClass = readKeyDown(event);
      if (pitchClass === null || pressed.has(pitchClass)) return null;

      const songTime = clock.now();
      if (songTime >= duration) return null;

      pressed.add(pitchClass);
      for (const listener of listeners) listener(pitchClass, songTime);
      return pitchClass;
    },
    release(code: string): number | null {
      const pitchClass = codeToPitchClass(code);
      return pitchClass !== null && pressed.delete(pitchClass) ? pitchClass : null;
    },
    releaseAll(): number[] {
      const released = [...pressed];
      pressed.clear();
      return released;
    },
  };
}
