import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { convertMidi } from '../src/core/midiConvert';
import { createNoteStates } from '../src/core/judgment';
import type { GameNote } from '../src/types/game';

const audio = vi.hoisted(() => ({
  setVolume: vi.fn(),
  startNotes: vi.fn(),
  stopNotes: vi.fn(),
  stopAll: vi.fn(),
}));
const loadPlaySong = vi.hoisted(() => vi.fn());

vi.mock('../src/audio/piano', () => audio);
vi.mock('../src/ui/playSong', () => ({ loadPlaySong }));
vi.mock('../src/ui/playKeyboard', () => ({ renderPlayKeyboard: () => () => {} }));

class ElementStub {
  classList = { add() {}, toggle() {} };
  style = { setProperty() {} };
  append() {}
  replaceChildren() {}
  setAttribute() {}
  remove() {}
  addEventListener() {}
  focus() {}
  getContext() {
    return { setTransform() {}, clearRect() {}, fillRect() {} };
  }
}

const windowEvents = new EventTarget();
const documentEvents = Object.assign(new EventTarget(), {
  hidden: false,
  createElement: () => new ElementStub(),
});
const requestFrame = vi.fn((_draw: () => void) => 1);

/** Play starts after the 3-second countdown (#27), so the song clock starts at this time */
const COUNTDOWN_MS = 3000;

beforeEach(() => {
  audio.startNotes.mockReturnValue(true);
  vi.stubGlobal('HTMLElement', ElementStub);
  vi.stubGlobal('HTMLButtonElement', class extends ElementStub {});
  vi.stubGlobal('customElements', { define() {} });
  vi.stubGlobal('window', windowEvents);
  vi.stubGlobal('document', documentEvents);
  vi.stubGlobal('getComputedStyle', () => ({ getPropertyValue: () => '' }));
  vi.stubGlobal('requestAnimationFrame', requestFrame);
  vi.stubGlobal('cancelAnimationFrame', vi.fn());
  vi.spyOn(performance, 'now').mockReturnValue(0);
});

afterEach(() => {
  documentEvents.hidden = false;
  vi.restoreAllMocks();
  vi.clearAllMocks();
  vi.unstubAllGlobals();
});

function key(type: 'keydown' | 'keyup', code: string) {
  windowEvents.dispatchEvent(Object.assign(new Event(type), { code, repeat: false }));
}

/** Opens the play screen and finishes the countdown, so the song clock starts at COUNTDOWN_MS */
async function mount(notes: GameNote[] = [], onFinish = vi.fn(), duration = 5) {
  loadPlaySong.mockResolvedValue({
    ok: true,
    value: { song: { title: 'Test', notes, duration }, states: createNoteStates(notes) },
  });
  const { createPlayScreen } = await import('../src/ui/playScreen');
  const screen = createPlayScreen('test', onFinish) as HTMLElement & {
    connectedCallback(): void;
    disconnectedCallback(): void;
  };
  vi.mocked(performance.now).mockReturnValue(0);
  const previousFrames = requestFrame.mock.calls.length;
  screen.connectedCallback();
  await vi.waitFor(() => expect(requestFrame).toHaveBeenCalledTimes(previousFrames + 1));
  vi.mocked(performance.now).mockReturnValue(COUNTDOWN_MS);
  requestFrame.mock.lastCall?.[0](); // the countdown ends and the clock starts
  return screen;
}

test('wires key-up, blur, and tab hiding to audio cleanup', async () => {
  const screen = await mount();
  try {
    key('keydown', 'KeyA');
    key('keydown', 'KeyS');
    key('keyup', 'KeyA');
    key('keyup', 'KeyA');
    expect(audio.startNotes.mock.calls).toEqual([
      [0, [{ pitch: 60, velocity: 1 }]],
      [2, [{ pitch: 62, velocity: 1 }]],
    ]);
    expect(audio.stopNotes.mock.calls).toEqual([[0]]);

    windowEvents.dispatchEvent(new Event('blur'));
    expect(audio.stopAll).toHaveBeenCalledTimes(1);
    key('keyup', 'KeyS');
    expect(audio.stopNotes.mock.calls).toEqual([[0], [2]]);

    key('keydown', 'KeyS');
    documentEvents.dispatchEvent(new Event('visibilitychange'));
    expect(audio.stopAll).toHaveBeenCalledTimes(1);
    documentEvents.hidden = true;
    documentEvents.dispatchEvent(new Event('visibilitychange'));
    expect(audio.stopAll).toHaveBeenCalledTimes(2);
  } finally {
    screen.disconnectedCallback();
  }
});

test('clears audio at song end and when leaving a fresh play session', async () => {
  const finish = vi.fn();
  const initial = await mount([], finish);
  try {
    key('keydown', 'KeyA');
    vi.mocked(performance.now).mockReturnValue(COUNTDOWN_MS + 7000);
    requestFrame.mock.lastCall?.[0]();
    expect(audio.stopAll).toHaveBeenCalledTimes(1);
    expect(finish).toHaveBeenCalledOnce();
    key('keydown', 'KeyS');
    expect(audio.startNotes).toHaveBeenCalledTimes(1);
  } finally {
    initial.disconnectedCallback();
  }

  const retry = await mount();
  try {
    key('keydown', 'KeyA');
    expect(audio.startNotes).toHaveBeenCalledTimes(2);
  } finally {
    retry.disconnectedCallback();
  }
  expect(audio.stopAll).toHaveBeenCalledTimes(2);
});

test.each([
  ['twinkle-twinkle-little-star.mid', 0, 60, 'KeyA', 'KeyS', 62, 'KeyJ', 67],
  ['jingle-bells.mid', 0, 64, 'KeyD', 'KeyA', 60, 'KeyJ', 67],
  ['ode-to-joy.mid', 23, 55, 'KeyJ', 'KeyA', 48, 'KeyD', 52],
] as const)('uses the MIDI pitch and octave for %s', async (
  file, targetTime, targetPitch, correctKey, wrongKey, wrongPitch, freeKey, freePitch,
) => {
  const chart = convertMidi(readFileSync(`public/resources/songs/${file}`), 0);
  if (!chart.ok) throw new Error(chart.reason);
  const { notes } = chart.value;
  const target = notes.find((note) => note.startTime === targetTime);
  expect(target?.sounds.map(({ pitch }) => pitch)).toEqual([targetPitch]);

  const correct = await mount(notes, vi.fn(), 100);
  try {
    key('keydown', 'KeyA');
    expect(audio.startNotes.mock.lastCall?.[1]).toEqual([{ pitch: 60, velocity: 1 }]);
    key('keyup', 'KeyA');
    vi.mocked(performance.now).mockReturnValue(COUNTDOWN_MS + (2 + targetTime) * 1000);
    key('keydown', correctKey);
    expect(audio.startNotes.mock.lastCall?.[1]).toEqual(target?.sounds);
  } finally {
    correct.disconnectedCallback();
  }

  const wrong = await mount(notes, vi.fn(), 100);
  try {
    vi.mocked(performance.now).mockReturnValue(COUNTDOWN_MS + (2 + targetTime) * 1000);
    key('keydown', wrongKey);
    expect(audio.startNotes.mock.lastCall?.[1]).toEqual([{ pitch: wrongPitch, velocity: 1 }]);
    vi.mocked(performance.now).mockReturnValue(COUNTDOWN_MS + (2.25 + targetTime) * 1000);
    key('keydown', freeKey);
    expect(audio.startNotes.mock.lastCall?.[1]).toEqual([{ pitch: freePitch, velocity: 1 }]);
  } finally {
    wrong.disconnectedCallback();
  }
});

test('remembers the octave that actually sounded after an upper MIDI limit correction', async () => {
  const screen = await mount([{
    id: 1,
    startTime: 0,
    pitchClass: 7,
    key: 'KeyJ',
    sounds: [{ pitch: 127, duration: 0.5, velocity: 0.7 }],
  }]);
  try {
    vi.mocked(performance.now).mockReturnValue(COUNTDOWN_MS + 2000);
    key('keydown', 'KeyK');
    expect(audio.startNotes.mock.lastCall?.[1]).toEqual([{ pitch: 117, velocity: 1 }]);
    vi.mocked(performance.now).mockReturnValue(COUNTDOWN_MS + 2250);
    key('keydown', 'KeyA');
    expect(audio.startNotes.mock.lastCall?.[1]).toEqual([{ pitch: 108, velocity: 1 }]);
  } finally {
    screen.disconnectedCallback();
  }
});

test('starts a correct group at its original velocities and remembers its highest octave', async () => {
  const sounds = [
    { pitch: 48, duration: 0.5, velocity: 0.6 },
    { pitch: 72, duration: 1, velocity: 0.8 },
  ];
  const screen = await mount([{ id: 1, startTime: 0, pitchClass: 0, key: 'KeyA', sounds }]);
  try {
    vi.mocked(performance.now).mockReturnValue(COUNTDOWN_MS + 2000);
    key('keydown', 'KeyA');
    expect(audio.startNotes.mock.lastCall).toEqual([0, sounds]);
    vi.mocked(performance.now).mockReturnValue(COUNTDOWN_MS + 2250);
    key('keydown', 'KeyS');
    expect(audio.startNotes.mock.lastCall?.[1]).toEqual([{ pitch: 74, velocity: 1 }]);
  } finally {
    screen.disconnectedCallback();
  }
});

test('cleans up audio and input before reporting a frame failure once', async () => {
  const notes: GameNote[] = Array.from({ length: 8 }, (_, index) => ({
    id: index + 1,
    startTime: index,
    pitchClass: 0,
    key: 'KeyA',
    sounds: [{ pitch: 60, duration: 0.5, velocity: 1 }],
  }));
  const finish = vi.fn(() => {
    expect(audio.stopAll).toHaveBeenCalledOnce();
    key('keydown', 'KeyS');
    expect(audio.startNotes).toHaveBeenCalledOnce();
  });
  const screen = await mount(notes, finish, 8);
  try {
    key('keydown', 'KeyA');
    vi.mocked(performance.now).mockReturnValue(COUNTDOWN_MS + 10000);
    const draw = requestFrame.mock.lastCall?.[0];
    draw?.();
    draw?.();
    expect(finish).toHaveBeenCalledExactlyOnceWith({
      outcome: 'fail', score: 0, accuracy: 0, counts: { perfect: 0, good: 0, miss: 8 },
    });
    expect(audio.stopAll).toHaveBeenCalledOnce();
  } finally {
    screen.disconnectedCallback();
  }
});