import { readdirSync, readFileSync } from 'node:fs';
import { expect, it, vi } from 'vitest';
import { CREDIT_SONGS } from '../../src/core/credits';
import { getSongs } from '../../src/core/defaultSongs';

it('restores saved mute and note-name settings after reloading the storage module', async () => {
  const data = new Map<string, string>();
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => { data.set(key, value); },
  });
  vi.resetModules();
  try {
    const beforeReload = await import('../../src/storage/settings');
    expect(beforeReload.saveSettings({ volume: 0, showNoteNames: false }).ok).toBe(true);
    vi.resetModules();
    const afterReload = await import('../../src/storage/settings');
    expect(afterReload).not.toBe(beforeReload);
    expect(afterReload.getSettings()).toEqual({ volume: 0, showNoteNames: false, speed: 1 });
  } finally {
    vi.unstubAllGlobals();
    vi.resetModules();
  }
});

it('keeps exactly the same five songs in the catalog, shipped MIDI directory, docs, and credits', () => {
  const songs = getSongs();
  expect(songs).toHaveLength(5);
  const midiDirectory = new URL('../../public/resources/songs/', import.meta.url);
  const midiFiles = readdirSync(midiDirectory, { withFileTypes: true })
    .filter((entry) => entry.isFile() && /\.midi?$/i.test(entry.name))
    .map((entry) => entry.name);
  const docs = readFileSync(new URL('../../docs/default-songs.md', import.meta.url), 'utf8');
  const documentedFiles = [...docs.matchAll(/^\|[^|]+\|\s*`([^`]+\.midi?)`\s*\|/gmi)]
    .map((match) => match[1]);
  const catalogFiles = songs.map(({ file }) => file).sort();

  expect(midiFiles.sort()).toEqual(catalogFiles);
  expect(documentedFiles.sort()).toEqual(catalogFiles);
  expect(CREDIT_SONGS.map(({ id, title }) => [id, title])).toEqual(
    songs.map(({ id, title, originalTitle }) => [id, originalTitle ?? title]),
  );
});
