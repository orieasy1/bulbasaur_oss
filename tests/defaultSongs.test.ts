import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { Midi } from '@tonejs/midi';
import { describe, expect, it, vi } from 'vitest';
import { getSongs } from '../src/core/defaultSongs';
import { convertMidi } from '../src/core/midiConvert';
import { loadPlaySong } from '../src/ui/playSong';

const require = createRequire(import.meta.url);
const { parseMidi } = createRequire(require.resolve('@tonejs/midi'))('midi-file') as typeof import('midi-file');

const songs = [
  { file: 'twinkle-twinkle-little-star.mid', notes: 84, bpm: 100, meter: 4, key: 0, scale: 0, beats: 96, seconds: 57.6 },
  { file: 'jingle-bells.mid', notes: 100, bpm: 120, meter: 4, key: 0, scale: 0, beats: 128, seconds: 64 },
  { file: 'ode-to-joy.mid', notes: 124, bpm: 120, meter: 4, key: 0, scale: 0, beats: 128, seconds: 64 },
  { file: 'minuet-in-g.mid', notes: 127, bpm: 120, meter: 3, key: 1, scale: 0, beats: 96, seconds: 48 },
  { file: 'greensleeves.mid', notes: 72, bpm: 120, meter: 3, key: 0, scale: 1, beats: 97, seconds: 48.5 },
];

describe('default songs', () => {
  for (const song of songs) {
    it(`${song.file} converts without errors`, () => {
      const data = readFileSync(`public/resources/songs/${song.file}`);
      const result = convertMidi(data, 0);
      if (!result.ok) throw new Error(result.reason);
      expect(result.value.notes).toHaveLength(song.notes);
      expect(result.value.backgroundNotes).toHaveLength(0);
    });

    it(`${song.file} has the expected timing, key signature, and clean metadata`, () => {
      const data = readFileSync(`public/resources/songs/${song.file}`);
      const midi = new Midi(data);
      expect(midi.header.tempos).toEqual([{ ticks: 0, bpm: song.bpm, time: 0 }]);
      expect(midi.header.timeSignatures).toMatchObject([{ ticks: 0, timeSignature: [song.meter, 4] }]);
      expect(midi.header.timeSignatures).toHaveLength(1);
      expect(midi.durationTicks / midi.header.ppq).toBe(song.beats);
      expect(Math.abs(midi.duration - song.seconds)).toBeLessThanOrEqual(0.01);

      const raw = parseMidi(data);
      expect(raw.tracks).toHaveLength(1);
      const events = raw.tracks[0];
      // Check the raw accidental count and mode. Zero accidentals in minor means A minor.
      expect(events.filter((event) => event.type === 'keySignature')).toMatchObject([
        { deltaTime: 0, key: song.key, scale: song.scale },
      ]);
      expect(events.filter((event) => event.type === 'keySignature')).toHaveLength(1);
      expect(events.filter((event) => event.meta).map(({ type }) => type).sort()).toEqual([
        'endOfTrack', 'keySignature', 'setTempo', 'timeSignature', 'trackName',
      ]);
      expect(events.find((event) => event.type === 'trackName')).toMatchObject({ text: 'melody' });
      expect(data.toString('latin1')).not.toMatch(/lilypond|mutopia/i);

      const noteOns = events.filter((event) => event.type === 'noteOn');
      expect(noteOns).toHaveLength(song.notes);
      expect(noteOns.every(({ velocity }) => velocity === 101)).toBe(true);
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

it('lists the five built-in song IDs and files in display order', () => {
  expect(getSongs().map(({ id, file }) => [id, file])).toEqual([
    ['twinkle', 'twinkle-twinkle-little-star.mid'],
    ['jingle-bells', 'jingle-bells.mid'],
    ['ode-to-joy', 'ode-to-joy.mid'],
    ['greensleeves', 'greensleeves.mid'],
    ['minuet-in-g', 'minuet-in-g.mid'],
  ]);
});

it.each(getSongs())('matches the catalog metadata to $file', ({ file, bpm, duration, melodyTrack }) => {
  const midi = new Midi(readFileSync(`public/resources/songs/${file}`));
  expect(midi.tracks[melodyTrack]?.notes.length).toBeGreaterThan(0);
  expect(midi.header.tempos[0]?.bpm).toBe(bpm);
  expect(midi.duration).toBeCloseTo(duration);
});

it('rejects an unknown song ID', async () => {
  await expect(loadPlaySong('unknown', new AbortController().signal)).resolves.toEqual({
    ok: false,
    reason: 'Unknown song.',
  });
});
