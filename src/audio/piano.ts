import { Frequency, Gain, getContext, PolySynth, start, Synth } from 'tone';
import type { MidiSound, Result, Settings } from '../types/game';

const TAP_DURATION = 0.25;
const KEY_RELEASE = 0.035;

type HeldSound = Pick<MidiSound, 'pitch' | 'velocity'>;

type KeyVoice = {
  instrument: PolySynth<Synth>;
  frequencies: number[];
};

let volume: Settings['volume'] = 70;
let piano: ReturnType<typeof createPiano> | undefined;
let initialization: Promise<Result<void>> | undefined;

function createInstrument(output: Gain, held: boolean): PolySynth<Synth> {
  const instrument = new PolySynth(Synth);
  if (held) instrument.set({ envelope: { release: KEY_RELEASE } });
  return instrument.connect(output);
}

/** Linear gain for the current volume (0–100). 0 is silent. */
function currentGain(): number {
  const decibels = -40 + (volume / 100) * 40;
  return volume === 0 ? 0 : 10 ** (decibels / 20);
}

function createPiano() {
  // Start at the current volume. Setting gain.value later takes effect only after Tone's
  // lookAhead (0.1 s), so the first sound would play at full volume.
  const output = new Gain(currentGain()).toDestination();
  return { output, taps: undefined as PolySynth<Synth> | undefined, keys: new Map<number, KeyVoice>() };
}

function getPiano() {
  if (!piano) {
    piano = createPiano();
    applyVolume();
  }
  return piano;
}

function applyVolume(): void {
  if (!piano) return;
  piano.output.gain.value = currentGain();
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

  const session = getPiano();
  const instrument = session.taps ??= createInstrument(session.output, false);
  const time = context.immediate();
  for (const sound of sounds) {
    const { pitch, duration, velocity } = typeof sound === 'number'
      ? { pitch: sound, duration: TAP_DURATION, velocity: 1 }
      : sound;
    instrument.triggerAttackRelease(Frequency(pitch, 'midi').toFrequency(), duration, time, velocity);
  }
}

/** Start a group on one key and hold it until that key is released. */
export function startNotes(key: number, sounds: readonly HeldSound[]): boolean {
  const context = getContext();
  if (sounds.length === 0 || context.state !== 'running') return false;

  const { keys, output } = getPiano();
  let voice = keys.get(key);
  if (!voice) {
    voice = { instrument: createInstrument(output, true), frequencies: [] };
    keys.set(key, voice);
  }
  if (voice.frequencies.length > 0) return false;

  const time = context.immediate();
  for (const { pitch, velocity } of sounds) {
    const frequency = Frequency(pitch, 'midi').toFrequency();
    voice.instrument.triggerAttack(frequency, time, velocity);
    voice.frequencies.push(frequency);
  }
  return true;
}

export function stopNotes(key: number): void {
  const voice = piano?.keys.get(key);
  if (!voice || voice.frequencies.length === 0) return;

  const { frequencies } = voice;
  voice.frequencies = [];
  voice.instrument.triggerRelease(frequencies, getContext().immediate());
}

export function stopAll(): void {
  const stopped = piano;
  piano = undefined;
  if (!stopped) return;
  stopped.output.dispose();
  stopped.taps?.dispose();
  for (const { instrument } of stopped.keys.values()) instrument.dispose();
}