import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  DEFAULT_SETTINGS,
  STORAGE_KEY,
  getSettings,
  onSettingsChange,
  saveSettings,
} from '../src/storage/settings';
import type { Settings } from '../src/types/game';

function createFakeStorage() {
  const data = new Map<string, string>();
  return {
    getItem: (key: string): string | null => data.get(key) ?? null,
    setItem: (key: string, value: string): void => {
      data.set(key, value);
    },
  };
}

let storage: ReturnType<typeof createFakeStorage>;

beforeEach(() => {
  storage = createFakeStorage();
  vi.stubGlobal('localStorage', storage);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('getSettings', () => {
  it('returns the defaults when nothing is saved', () => {
    expect(getSettings()).toEqual(DEFAULT_SETTINGS);
  });

  it('uses the defaults when the saved text is not valid JSON', () => {
    storage.setItem(STORAGE_KEY, '{not json');
    expect(getSettings()).toEqual(DEFAULT_SETTINGS);
  });

  it.each(['null', '42', '"text"', '[]'])(
    'uses the defaults when the saved value is %s',
    (raw) => {
      storage.setItem(STORAGE_KEY, raw);
      expect(getSettings()).toEqual(DEFAULT_SETTINGS);
    },
  );

  it('replaces only the invalid field with its default', () => {
    storage.setItem(STORAGE_KEY, JSON.stringify({ volume: 150, showNoteNames: false }));
    expect(getSettings()).toEqual({ ...DEFAULT_SETTINGS, showNoteNames: false });
  });

  it('always returns the default speed because speed is not saved yet', () => {
    storage.setItem(STORAGE_KEY, JSON.stringify({ volume: 40, showNoteNames: true, speed: 2 }));
    expect(getSettings().speed).toBe(1);
  });

  it('returns the defaults when the storage cannot be read', () => {
    vi.stubGlobal('localStorage', {
      getItem: () => {
        throw new Error('blocked');
      },
      setItem: () => {},
    });
    expect(getSettings()).toEqual(DEFAULT_SETTINGS);
  });

  it('returns the defaults when localStorage does not exist', () => {
    vi.stubGlobal('localStorage', undefined);
    expect(getSettings()).toEqual(DEFAULT_SETTINGS);
  });
});

describe('saveSettings', () => {
  it('saves valid values and restores them', () => {
    const result = saveSettings({ volume: 30, showNoteNames: false });
    expect(result).toEqual({ ok: true, value: { volume: 30, showNoteNames: false, speed: 1 } });
    expect(getSettings()).toEqual({ volume: 30, showNoteNames: false, speed: 1 });
  });

  it('keeps the other saved field when only one field changes', () => {
    saveSettings({ volume: 30, showNoteNames: false });
    saveSettings({ volume: 80 });
    expect(getSettings()).toEqual({ volume: 80, showNoteNames: false, speed: 1 });
  });

  it.each([0, 100])('accepts %s as the volume', (volume) => {
    expect(saveSettings({ volume }).ok).toBe(true);
    expect(getSettings().volume).toBe(volume);
  });

  it.each([150, -1, 50.5, Number.NaN])('does not save the invalid volume %s', (volume) => {
    const result = saveSettings({ volume });
    expect(result.ok).toBe(false);
    expect(getSettings()).toEqual(DEFAULT_SETTINGS);
  });

  it('keeps the earlier saved value when a new value is invalid', () => {
    saveSettings({ volume: 30 });
    saveSettings({ volume: 150 });
    expect(getSettings().volume).toBe(30);
  });

  it('does not save a showNoteNames value that is not a boolean', () => {
    const result = saveSettings({ showNoteNames: 'yes' as unknown as boolean });
    expect(result.ok).toBe(false);
    expect(getSettings()).toEqual(DEFAULT_SETTINGS);
  });

  it('returns a failure when the storage cannot be written', () => {
    vi.stubGlobal('localStorage', {
      getItem: () => null,
      setItem: () => {
        throw new Error('quota exceeded');
      },
    });
    expect(saveSettings({ volume: 30 }).ok).toBe(false);
  });
});

describe('onSettingsChange', () => {
  const stops: (() => void)[] = [];
  const listen = (listener: (settings: Settings) => void) => {
    const stop = onSettingsChange(listener);
    stops.push(stop);
    return stop;
  };

  afterEach(() => {
    for (const stop of stops.splice(0)) stop();
  });

  it('tells the listener the saved settings after a successful save', () => {
    const listener = vi.fn();
    listen(listener);
    saveSettings({ volume: 30, showNoteNames: false });
    expect(listener).toHaveBeenCalledTimes(1);
    expect(listener).toHaveBeenCalledWith({ volume: 30, showNoteNames: false, speed: 1 });
  });

  it('tells every listener', () => {
    const first = vi.fn();
    const second = vi.fn();
    listen(first);
    listen(second);
    saveSettings({ showNoteNames: false });
    expect(first).toHaveBeenCalledTimes(1);
    expect(second).toHaveBeenCalledTimes(1);
  });

  it('does not tell the listener when the value is rejected', () => {
    const listener = vi.fn();
    listen(listener);
    saveSettings({ volume: 150 });
    expect(listener).not.toHaveBeenCalled();
  });

  it('does not tell the listener when the storage cannot be written', () => {
    const listener = vi.fn();
    listen(listener);
    vi.stubGlobal('localStorage', {
      getItem: () => null,
      setItem: () => {
        throw new Error('quota exceeded');
      },
    });
    saveSettings({ volume: 30 });
    expect(listener).not.toHaveBeenCalled();
  });

  it('stops telling a listener after it is removed', () => {
    const listener = vi.fn();
    const stop = listen(listener);
    stop();
    saveSettings({ volume: 30 });
    expect(listener).not.toHaveBeenCalled();
  });

  it('keeps saving and telling the other listeners when one listener throws', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const other = vi.fn();
    listen(() => {
      throw new Error('broken listener');
    });
    listen(other);
    const result = saveSettings({ volume: 30 });
    expect(result.ok).toBe(true);
    expect(getSettings().volume).toBe(30);
    expect(other).toHaveBeenCalledTimes(1);
    expect(warn).toHaveBeenCalled();
    warn.mockRestore();
  });
});