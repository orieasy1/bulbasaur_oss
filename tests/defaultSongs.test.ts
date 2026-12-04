import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import { convertMidi } from '../src/core/midiConvert';
import { loadPlaySong } from '../src/ui/playSong';

const songs = [
  { file: 'twinkle-twinkle-little-star.mid', notes: 84 },
  { file: 'jingle-bells.mid', notes: 100 },
  { file: 'ode-to-joy.mid', notes: 124 },
  { file: 'minuet-in-g.mid', notes: 127 },
  { file: 'greensleeves.mid', notes: 72 },
];

describe('default songs', () => {
  for (const song of songs) {
    it(`${song.file} converts without errors`, () => {
      const data = readFileSync(`public/resources/songs/${song.file}`);
      const result = convertMidi(data, 0); // 실제 시그니처에 맞게 수정
      expect(result.ok).toBe(true);
      if (!result.ok) return;
      expect(result.value.notes).toHaveLength(song.notes);
      expect(result.value.backgroundNotes).toHaveLength(0);
    });
  }
});

it.each([
  ['minuet-in-g', 'Minuet in G major', 127],
  ['greensleeves', 'Greensleeves', 72],
] as const)('loads %s through the play song loader', async (id, title, noteCount) => {
  const file = `${id}.mid`;
  const bytes = Uint8Array.from(readFileSync(`public/resources/songs/${file}`));
  const fetchSong = vi.fn().mockResolvedValue(new Response(bytes));
  vi.stubGlobal('fetch', fetchSong);
  try {
    const signal = new AbortController().signal;
    const result = await loadPlaySong(id, signal);
    expect(fetchSong).toHaveBeenCalledExactlyOnceWith(`${import.meta.env.BASE_URL}resources/songs/${file}`, { signal });
    if (!result.ok) throw new Error(result.reason);
    expect(result.value.song).toMatchObject({ id, title, source: 'default' });
    expect(result.value.song.notes).toHaveLength(noteCount);
    expect(result.value.states).toHaveLength(noteCount);
  } finally {
    vi.unstubAllGlobals();
  }
});
