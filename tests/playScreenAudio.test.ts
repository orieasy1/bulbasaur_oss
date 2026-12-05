import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { convertMidi } from '../src/core/midiConvert';
import { createNoteStates } from '../src/core/judgment';
import type { GameNote } from '../src/types/game';

const audio = vi.hoisted(() => ({
  startNotes: vi.fn(),
  stopNotes: vi.fn(),
  stopAll: vi.fn(),
}));
const loadPlaySong = vi.hoisted(() => vi.fn());

vi.mock('../src/audio/piano', () => audio);
vi.mock('../src/ui/playSong', () => ({ loadPlaySong }));
vi.mock('../src/ui/playKeyboard', () => ({ renderPlayKeyboard: () => () => {} }));

class ElementStub {
  children: ElementStub[] = [];
  attributes = new Map<string, string>();
  classes = new Set<string>();
  classList = {
    add: (name: string) => { this.classes.add(name); },
    toggle: (name: string, active: boolean) => {
      if (active) this.classes.add(name);
      else this.classes.delete(name);
    },
  };
  style = { setProperty() {} };
  append(...children: ElementStub[]) { this.children.push(...children); }
  replaceChildren(...children: ElementStub[]) { this.children = children; }
  setAttribute(name: string, value: string) { this.attributes.set(name, value); }
  remove() {}
  getContext() { return {}; }
}

const windowEvents = new EventTarget();
const documentEvents = Object.assign(new EventTarget(), {
  hidden: false,
  createElement: () => new ElementStub(),
});
const requestFrame = vi.fn((_draw: () => void) => 1);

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
  const previousFrames = requestFrame.mock.calls.length;
  screen.connectedCallback();
  await vi.waitFor(() => expect(requestFrame).toHaveBeenCalledTimes(previousFrames + 1));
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
    vi.mocked(performance.now).mockReturnValue(7000);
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
    vi.mocked(performance.now).mockReturnValue((2 + targetTime) * 1000);
    key('keydown', correctKey);
    expect(audio.startNotes.mock.lastCall?.[1]).toEqual(target?.sounds);
  } finally {
    correct.disconnectedCallback();
  }

  vi.mocked(performance.now).mockReturnValue(0);
  const wrong = await mount(notes, vi.fn(), 100);
  try {
    vi.mocked(performance.now).mockReturnValue((2 + targetTime) * 1000);
    key('keydown', wrongKey);
    expect(audio.startNotes.mock.lastCall?.[1]).toEqual([{ pitch: wrongPitch, velocity: 1 }]);
    vi.mocked(performance.now).mockReturnValue((2.25 + targetTime) * 1000);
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
    vi.mocked(performance.now).mockReturnValue(2000);
    key('keydown', 'KeyK');
    expect(audio.startNotes.mock.lastCall?.[1]).toEqual([{ pitch: 117, velocity: 1 }]);
    vi.mocked(performance.now).mockReturnValue(2250);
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
    vi.mocked(performance.now).mockReturnValue(2000);
    key('keydown', 'KeyA');
    expect(audio.startNotes.mock.lastCall).toEqual([0, sounds]);
    vi.mocked(performance.now).mockReturnValue(2250);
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
    vi.mocked(performance.now).mockReturnValue(10000);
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


test('renders score, remaining lives, and progress from lead-in to song end', async () => {
  const { createPlayHud } = await import('../src/ui/playHud');
  const hud = createPlayHud('Test', 24);
  const [, progress, score, lives] = (hud.element as unknown as ElementStub).children;
  const filled = (bar: ElementStub) => bar.children.filter((cell) => cell.classes.has('kf-segment--filled'));

  hud.updateState({ score: 5.25, combo: 0, lives: 7, counts: { perfect: 1, good: 0, miss: 1 } });
  expect(score.children[1]).toHaveProperty('textContent', '005.25 PT');
  expect(lives.children[1].children).toHaveLength(8);
  expect(filled(lives.children[1])).toHaveLength(7);

  hud.updateTime(-2);
  expect(filled(progress)).toHaveLength(0);
  hud.updateTime(12);
  expect(progress.attributes.get('aria-valuenow')).toBe('50');
  expect(filled(progress)).toHaveLength(13);
  expect(progress.children[12].classes.has('kf-segment--current')).toBe(true);
  hud.updateTime(24);
  expect(progress.attributes.get('aria-valuenow')).toBe('100');
  expect(filled(progress)).toHaveLength(24);
});

test('replaces judgment feedback immediately and hides it 600 ms after the latest judgment', async () => {
  const { createPlayHud } = await import('../src/ui/playHud');
  const hud = createPlayHud('Test', 10);
  const [label, combo] = (hud.feedback as unknown as ElementStub).children;
  hud.showJudgment('perfect', 1, 0);
  expect(combo).toHaveProperty('hidden', true);
  hud.showJudgment('perfect', 2, 0.1);
  expect(combo).toHaveProperty('textContent', '2 COMBO');
  expect(combo).toHaveProperty('hidden', false);
  hud.showJudgment('good', 0, 0.4);
  expect(label).toHaveProperty('textContent', 'Good');
  expect(combo).toHaveProperty('hidden', true);
  hud.updateTime(0.99);
  expect(hud.feedback.hidden).toBe(false);
  hud.updateTime(1);
  expect(hud.feedback.hidden).toBe(true);
});
