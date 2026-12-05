import { Midi } from '@tonejs/midi';
import { createNoteStates } from '../core/judgment';
import { convertMidi } from '../core/midiConvert';
import type { NoteState, Result, Song } from '../types/game';

export const DEFAULT_SONGS: ReadonlyMap<string, { title: string; file: string }> = new Map([
  ['twinkle', { title: 'Twinkle Twinkle Little Star', file: 'twinkle-twinkle-little-star.mid' }],
  ['jingle-bells', { title: 'Jingle Bells', file: 'jingle-bells.mid' }],
  ['ode-to-joy', { title: 'Ode to Joy', file: 'ode-to-joy.mid' }],
  ['minuet-in-g', { title: 'Minuet in G major', file: 'minuet-in-g.mid' }],
  ['greensleeves', { title: 'Greensleeves', file: 'greensleeves.mid' }],
]);

export async function loadPlaySong(id: string, signal: AbortSignal): Promise<Result<{ song: Song; states: NoteState[] }>> {
  const entry = DEFAULT_SONGS.get(id);
  if (!entry) return { ok: false, reason: 'Unknown song.' };

  try {
    let response = await fetch(`${import.meta.env.BASE_URL}resources/songs/${entry.file}`, { signal });
    let title = entry.title;
    const missing = (res: Response) => res.status === 404 || res.headers.get('content-type')?.includes('text/html');
    if (import.meta.env.DEV && missing(response)) {
      const fixture = new URL('../../tests/test-midi/basic-melody.mid', import.meta.url);
      response = await fetch(fixture, { signal });
      title = 'Test Melody';
    }
    if (!response.ok || missing(response)) return { ok: false, reason: 'Song file unavailable.' };

    const bytes = await response.arrayBuffer();
    const melodyTrack = 0;
    const chart = convertMidi(bytes, melodyTrack);
    if (!chart.ok) return chart;
    if (chart.value.notes.length === 0) return { ok: false, reason: 'The melody track has no playable notes.' };

    const midi = new Midi(bytes);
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
        states: createNoteStates(chart.value.notes),
      },
    };
  } catch {
    return { ok: false, reason: 'Unable to load the song.' };
  }
}
