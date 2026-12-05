import { Midi } from '@tonejs/midi';
import { getSongs } from '../core/defaultSongs';
import { createNoteStates } from '../core/judgment';
import { convertMidi } from '../core/midiConvert';
import type { NoteState, Result, Song } from '../types/game';

interface SongData {
  song: Song;
  bpm: number;
  beatsPerMeasure: number;
  beatUnit: number;
}

export async function loadSongData(
  id: string,
  signal: AbortSignal,
  { allowDevFixture = false } = {},
): Promise<Result<SongData>> {
  const entry = getSongs().find((song) => song.id === id);
  if (!entry) return { ok: false, reason: 'Unknown song.' };

  try {
    let response = await fetch(`${import.meta.env.BASE_URL}resources/songs/${entry.file}`, { signal });
    let title = entry.title;
    const missing = (res: Response) => res.status === 404 || res.headers.get('content-type')?.includes('text/html');
    if (import.meta.env.DEV && allowDevFixture && missing(response)) {
      const fixture = new URL('../../tests/test-midi/basic-melody.mid', import.meta.url);
      response = await fetch(fixture, { signal });
      title = 'Test Melody';
    }
    if (!response.ok || missing(response)) return { ok: false, reason: 'Song file unavailable.' };

    const bytes = await response.arrayBuffer();
    const { melodyTrack } = entry;
    const chart = convertMidi(bytes, melodyTrack);
    if (!chart.ok) return chart;
    if (chart.value.notes.length === 0) return { ok: false, reason: 'The melody track has no playable notes.' };

    const midi = new Midi(bytes);
    const [beatsPerMeasure, beatUnit] = midi.header.timeSignatures[0]?.timeSignature ?? [4, 4];
    const tracks = midi.tracks.map((track, index) => ({
      index,
      name: track.name,
      noteCount: track.notes.length,
      isDrum: track.channel === 9,
    }));

    return {
      ok: true,
      value: {
        song: { id, title, source: 'default', notes: chart.value.notes, duration: midi.duration, tracks, melodyTrack },
        bpm: midi.header.tempos[0]?.bpm ?? 120,
        beatsPerMeasure,
        beatUnit,
      },
    };
  } catch {
    return { ok: false, reason: 'Unable to load the song.' };
  }
}

export async function loadPlaySong(id: string, signal: AbortSignal): Promise<Result<{ song: Song; states: NoteState[] }>> {
  const result = await loadSongData(id, signal, { allowDevFixture: true });
  if (!result.ok) return result;

  const { song } = result.value;
  return { ok: true, value: { song, states: createNoteStates(song.notes) } };
}
