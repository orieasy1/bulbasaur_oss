import { afterEach, expect, test, vi } from 'vitest';
import { initAudio, playNote, playNotes, setVolume, stopAll } from '../src/audio/piano';

const audio = vi.hoisted(() => ({
  context: { state: 'suspended', immediate: () => 12 },
  start: vi.fn(),
  attack: vi.fn(),
  gain: { value: 1 },
  dispose: vi.fn(),
}));

vi.mock('tone', () => ({
  getContext: () => audio.context,
  start: audio.start,
  Synth: class {},
  PolySynth: class {
    connect() {}
    triggerAttackRelease = audio.attack;
    dispose = audio.dispose;
  },
  Gain: class {
    gain = audio.gain;
    toDestination() { return this; }
    dispose() {}
  },
  Frequency: (pitch: number) => ({ toFrequency: () => 440 * 2 ** ((pitch - 69) / 12) }),
}));

afterEach(() => {
  stopAll();
  setVolume(70);
  audio.context.state = 'suspended';
  vi.resetAllMocks();
});

test('ignores playback before activation and shares an in-flight start', async () => {
  playNote(69);
  expect(audio.attack).not.toHaveBeenCalled();

  audio.start.mockRejectedValueOnce(new Error('Audio unavailable'));
  const first = initAudio();
  expect(initAudio()).toBe(first);
  await expect(first).resolves.toMatchObject({ ok: false });
  expect(audio.start).toHaveBeenCalledTimes(1);

  audio.start.mockImplementationOnce(async () => { audio.context.state = 'running'; });
  await expect(initAudio()).resolves.toMatchObject({ ok: true });
  playNote(69);
  expect(audio.attack).toHaveBeenCalledWith(440, 0.25, 12, 1);
});

test('plays a group at one instant and applies mute across playback sessions', () => {
  audio.context.state = 'running';
  setVolume(-1);
  playNotes([{ pitch: 69, duration: 0.5, velocity: 0.6 }, { pitch: 81, duration: 1, velocity: 0.8 }]);
  expect(audio.attack.mock.calls).toEqual([[440, 0.5, 12, 0.6], [880, 1, 12, 0.8]]);
  expect(audio.gain.value).toBe(0);
  stopAll();
  expect(audio.dispose).toHaveBeenCalledOnce();
  playNotes([69]);
  expect(audio.gain.value).toBe(0);
  setVolume(101);
  expect(audio.gain.value).toBe(1);
});
