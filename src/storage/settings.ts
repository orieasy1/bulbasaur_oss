import type { PlaybackSpeed, Result, Settings } from '../types/game';

export const STORAGE_KEY = 'keyfall.settings';

export const DEFAULT_SETTINGS: Settings = {
  volume: 70,
  showNoteNames: true,
  speed: 1,
};

/** Only the saved fields. speed is not saved yet (see #22). */
type SavedSettings = Pick<Settings, 'volume' | 'showNoteNames'>;

type SettingsListener = (settings: Settings) => void;

const listeners = new Set<SettingsListener>();

function isValidVolume(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0 && value <= 100;
}

function isValidShowNoteNames(value: unknown): value is boolean {
  return typeof value === 'boolean';
}

/** Returns the saved settings, or the defaults for anything missing or invalid. Never throws. */
export function getSettings(): Settings {
  const speed: PlaybackSpeed = DEFAULT_SETTINGS.speed;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw === null) return { ...DEFAULT_SETTINGS };
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== 'object' || parsed === null) return { ...DEFAULT_SETTINGS };
    const data = parsed as Record<string, unknown>;
    return {
      volume: isValidVolume(data.volume) ? data.volume : DEFAULT_SETTINGS.volume,
      showNoteNames: isValidShowNoteNames(data.showNoteNames)
        ? data.showNoteNames
        : DEFAULT_SETTINGS.showNoteNames,
      speed,
    };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

/**
 * Calls `listener` with the new settings after they were saved. It is not called when the
 * values are rejected or cannot be written. Returns a function that removes the listener.
 */
export function onSettingsChange(listener: SettingsListener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function notifyChange(settings: Settings): void {
  for (const listener of [...listeners]) {
    try {
      listener({ ...settings });
    } catch (error) {
      console.warn('A settings listener failed.', error);
    }
  }
}

/** Saves the given fields after validating them. Invalid values are not saved. */
export function saveSettings(changes: Partial<SavedSettings>): Result<Settings> {
  const current = getSettings();
  const next: Settings = { ...current };

  if (changes.volume !== undefined) {
    if (!isValidVolume(changes.volume)) {
      return { ok: false, reason: `Invalid volume: ${String(changes.volume)}` };
    }
    next.volume = changes.volume;
  }
  if (changes.showNoteNames !== undefined) {
    if (!isValidShowNoteNames(changes.showNoteNames)) {
      return { ok: false, reason: `Invalid showNoteNames: ${String(changes.showNoteNames)}` };
    }
    next.showNoteNames = changes.showNoteNames;
  }

  try {
    const saved: SavedSettings = { volume: next.volume, showNoteNames: next.showNoteNames };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(saved));
  } catch (error) {
    return { ok: false, reason: `Could not save settings: ${String(error)}` };
  }
  notifyChange(next);
  return { ok: true, value: next };
}