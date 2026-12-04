import { Frequency, Gain, getContext, PolySynth, start, Synth } from 'tone';
import type { MidiSound, Result } from '../types/game';

const TAP_DURATION = 0.25;

let piano: ReturnType<typeof createPiano> | undefined;
let initialization: Promise<Result<void>> | undefined;

function createPiano() {
  const instrument = new PolySynth(Synth);
  const output = new Gain().toDestination();
  instrument.connect(output);
  return { instrument, output };
}

/** Call directly from a user gesture so the browser can enable audio. */
export function initAudio(): Promise<Result<void>> {
  if (initialization) return initialization;

  initialization = (async (): Promise<Result<void>> => {
    try {
      if (getContext().state !== 'running') await start();
      return { ok: true, value: undefined };
    } catch {
      return { ok: false, reason: 'Unable to start audio.' };
    }
  })().finally(() => { initialization = undefined; });

  return initialization;
}

export function playNote(pitch: number, duration: number = TAP_DURATION, velocity: number = 1): void {
  playNotes([{ pitch, duration, velocity }]);
}

/** Give every sound in a grouped note the same attack time. */
export function playNotes(sounds: readonly (MidiSound | number)[]): void {
  const context = getContext();
  if (sounds.length === 0 || context.state !== 'running') return;

  if (!piano) {
    piano = createPiano();
  }

  const time = context.immediate();
  for (const sound of sounds) {
    const { pitch, duration, velocity } = typeof sound === 'number'
      ? { pitch: sound, duration: TAP_DURATION, velocity: 1 }
      : sound;
    piano.instrument.triggerAttackRelease(Frequency(pitch, 'midi').toFrequency(), duration, time, velocity);
  }
}

export function stopAll(): void {
  const stopped = piano;
  piano = undefined;
  if (!stopped) return;
  stopped.output.dispose();
  stopped.instrument.dispose();
}
