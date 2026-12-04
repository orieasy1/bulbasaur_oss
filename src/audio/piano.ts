import { Frequency, Gain, getContext, PolySynth, start, Synth } from 'tone';
import type { MidiSound, Result, Settings } from '../types/game';

const TAP_DURATION = 0.25;

let volume: Settings['volume'] = 70;
let piano: ReturnType<typeof createPiano> | undefined;
let initialization: Promise<Result<void>> | undefined;

function createPiano() {
  const instrument = new PolySynth(Synth);
  const output = new Gain().toDestination();
  instrument.connect(output);
  return { instrument, output };
}

function applyVolume(): void {
  if (!piano) return;
  const decibels = -40 + (volume / 100) * 40;
  piano.output.gain.value = volume === 0 ? 0 : 10 ** (decibels / 20);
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

export function setVolume(value: Settings['volume']): void {
  if (!Number.isFinite(value)) return;
  volume = Math.min(100, Math.max(0, value));
  applyVolume();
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
    applyVolume();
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
