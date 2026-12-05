import { afterEach, expect, test, vi } from 'vitest';
import { initAudio, playNote, playNotes, setVolume, startNotes, stopAll, stopNotes } from '../src/audio/piano';

const audio = vi.hoisted(() => ({
  context: { state: 'suspended', immediate: () => 12 },
  start: vi.fn(),
  tap: vi.fn(),
  attack: vi.fn(),
  release: vi.fn(),
  gain: { value: 1 },
  dispose: vi.fn(),
}));

vi.mock('tone', () => ({
  getContext: () => audio.context,
  start: audio.start,
  Synth: class {},
  PolySynth: class {
    connect() { return this; }
    set() {}
    triggerAttackRelease = audio.tap;
    triggerAttack = (...args: unknown[]) => audio.attack(this, ...args);
    triggerRelease = (...args: unknown[]) => audio.release(this, ...args);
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
  expect(audio.tap).not.toHaveBeenCalled();

  audio.start.mockRejectedValueOnce(new Error('Audio unavailable'));
  const first = initAudio();
  expect(initAudio()).toBe(first);
  await expect(first).resolves.toMatchObject({ ok: false });
  expect(audio.start).toHaveBeenCalledTimes(1);

  audio.start.mockImplementationOnce(async () => { audio.context.state = 'running'; });
  await expect(initAudio()).resolves.toMatchObject({ ok: true });
  playNote(69);
  expect(audio.tap).toHaveBeenCalledWith(440, 0.25, 12, 1);
});

test('plays a group at one instant and applies mute across playback sessions', () => {
  audio.context.state = 'running';
  setVolume(-1);
  playNotes([{ pitch: 69, duration: 0.5, velocity: 0.6 }, { pitch: 81, duration: 1, velocity: 0.8 }]);
  expect(audio.tap.mock.calls).toEqual([[440, 0.5, 12, 0.6], [880, 1, 12, 0.8]]);
  expect(audio.gain.value).toBe(0);
  stopAll();
  expect(audio.dispose).toHaveBeenCalledOnce();
  playNotes([69]);
  expect(audio.gain.value).toBe(0);
  setVolume(101);
  expect(audio.gain.value).toBe(1);
});


test('holds a group at its original velocities and releases only the selected key', () => {
  startNotes(0, [{ pitch: 69, velocity: 0.6 }]);
  expect(audio.attack).not.toHaveBeenCalled();

  audio.context.state = 'running';
  startNotes(0, [{ pitch: 69, velocity: 0.6 }, { pitch: 81, velocity: 0.8 }]);
  startNotes(1, [{ pitch: 69, velocity: 0.9 }]);
  startNotes(1, [{ pitch: 69, velocity: 0.9 }]);
  expect(audio.attack).toHaveBeenCalledTimes(3);
  const [first, second, other] = audio.attack.mock.calls;
  expect(first.slice(1)).toEqual([440, 12, 0.6]);
  expect(second).toEqual([first[0], 880, 12, 0.8]);
  expect(other.slice(1)).toEqual([440, 12, 0.9]);
  expect(other[0]).not.toBe(first[0]);
  expect(audio.tap).not.toHaveBeenCalled();
  expect(audio.release).not.toHaveBeenCalled();

  stopNotes(0);
  stopNotes(0);
  expect(audio.release.mock.calls).toEqual([[first[0], [440, 880], 12]]);
  stopNotes(1);
  expect(audio.release.mock.calls[1]).toEqual([other[0], [440], 12]);
});

test('stops and clears all voices so the same key can start in the next session', () => {
  audio.context.state = 'running';
  startNotes(0, [{ pitch: 60, velocity: 1 }]);
  startNotes(1, [{ pitch: 61, velocity: 1 }]);
  const [previous] = audio.attack.mock.calls[0];

  stopAll();
  expect(audio.dispose).toHaveBeenCalledTimes(2);
  stopNotes(0);
  expect(audio.release).not.toHaveBeenCalled();

  startNotes(0, [{ pitch: 60, velocity: 1 }]);
  expect(audio.attack).toHaveBeenCalledTimes(3);
  expect(audio.attack.mock.calls[2][0]).not.toBe(previous);
});
