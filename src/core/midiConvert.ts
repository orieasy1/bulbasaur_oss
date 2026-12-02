import { Midi } from '@tonejs/midi';
import type { Result } from '../types/game';

/** One note exactly as it is written in the MIDI file, before any grouping. */
export interface RawNote {
  pitch: number; // MIDI pitch, integer 0-127
  startTime: number; // seconds, tempo changes already applied
  duration: number; // seconds
  velocity: number; // 0-1
}

/** Read the notes of one track. The track is chosen by its index in the file. */
export function readTrackNotes(data: ArrayBuffer, trackIndex: number): Result<RawNote[]> {
  let midi: Midi;
  try {
    midi = new Midi(data); // throws when the bytes are not a MIDI file
  } catch {
    return { ok: false, reason: 'Could not read the file as MIDI' };
  }

  const track = midi.tracks[trackIndex];
  if (track === undefined) {
    return { ok: false, reason: `Track ${trackIndex} does not exist (file has ${midi.tracks.length})` };
  }

  const notes = track.notes.map((note) => ({
    pitch: note.midi,
    startTime: note.time,
    duration: note.duration,
    velocity: note.velocity,
  }));
  return { ok: true, value: notes };
}
