import { afterEach, beforeEach, expect, test, vi } from 'vitest';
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
  append() {}
  replaceChildren() {}
  setAttribute() {}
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
  vi.stubGlobal('HTMLElement', ElementStub);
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

async function mount(notes: GameNote[] = [], onFinish = vi.fn()) {
  loadPlaySong.mockResolvedValue({
    ok: true,
    value: { song: { title: 'Test', notes, duration: 5 }, states: createNoteStates(notes) },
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
