import { Midi } from '@tonejs/midi';
import type { BackgroundNote, GameNote, MidiSound, Result } from '../types/game';
import { pitchClassToCode } from './keyMapping';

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

/** Notes starting within this many seconds of the first note of a group count as simultaneous. */
export const GROUPING_TOLERANCE = 0.01;

// 0.01 cannot be stored exactly as a float, so "exactly 0.010 s apart" could land on either side.
// This tiny margin makes the limit inclusive (the tolerance means "at most 0.01 s").
const EPSILON = 1e-9;

/** One note the player has to hit, before it gets an id and a keyboard key. */
export interface MelodyGroup {
  startTime: number; // seconds, earliest start among the selected sounds
  pitchClass: number; // integer 0-11 (0 = C)
  sounds: MidiSound[]; // original notes with this pitch class, lowest pitch first
}

/**
 * Turn simultaneous notes into melody groups.
 * - Note Grouping: notes that start together and share a pitch class become one group with several sounds.
 * - Highest Note Selection: when pitch classes differ, the pitch class of the highest note is kept.
 * - The other notes are not lost: they come back as background notes.
 */
export function groupNotes(notes: RawNote[]): { groups: MelodyGroup[]; background: RawNote[] } {
  const sorted = [...notes].sort((a, b) => a.startTime - b.startTime);
  const groups: MelodyGroup[] = [];
  const background: RawNote[] = [];

  let start = 0;
  while (start < sorted.length) {
    const first = sorted[start];
    // The distance is measured from the FIRST note of the group, so a run of close notes
    // cannot chain together into one big group.
    let end = start + 1;
    while (end < sorted.length && sorted[end].startTime - first.startTime <= GROUPING_TOLERANCE + EPSILON) {
      end += 1;
    }

    const chunk = sorted.slice(start, end);
    const highest = chunk.reduce((a, b) => (b.pitch > a.pitch ? b : a));
    const pitchClass = highest.pitch % 12;
    const selected = chunk.filter((n) => n.pitch % 12 === pitchClass);

    groups.push({
      startTime: Math.min(...selected.map((n) => n.startTime)),
      pitchClass,
      sounds: selected
        .sort((a, b) => a.pitch - b.pitch)
        .map((n) => ({ pitch: n.pitch, duration: n.duration, velocity: n.velocity })),
    });
    background.push(...chunk.filter((n) => n.pitch % 12 !== pitchClass));
    start = end;
  }

  return { groups, background };
}

/**
 * Cut every sound at the start of the next note, so two melody notes never sound together.
 * Only the melody groups are cut; background notes keep their length.
 * The input is not changed, and the result is sorted by start time.
 */
export function trimOverlaps(groups: MelodyGroup[]): MelodyGroup[] {
  const sorted = [...groups].sort((a, b) => a.startTime - b.startTime);
  return sorted.map((group, i) => {
    const next = sorted[i + 1];
    // Time between this note and the next one. The last note has no next note, so no limit.
    const room = next === undefined ? Infinity : next.startTime - group.startTime;
    return {
      ...group,
      sounds: group.sounds.map((sound) => ({ ...sound, duration: Math.min(sound.duration, room) })),
    };
  });
}

/** What the conversion returns: the notes the player must hit, and the notes that only play as background. */
export interface NoteChart {
  notes: GameNote[]; // sorted by start time, ids start at 1
  backgroundNotes: BackgroundNote[]; // chord tones that were not selected
}

/**
 * Convert one track of a MIDI file into a note chart.
 * Steps: read the notes -> group simultaneous notes -> cut overlaps -> add id and key.
 */
export function convertMidi(data: ArrayBuffer, melodyTrack: number): Result<NoteChart> {
  const read = readTrackNotes(data, melodyTrack);
  if (!read.ok) return read;

  const { groups, background } = groupNotes(read.value);
  const trimmed = trimOverlaps(groups);

  const notes: GameNote[] = [];
  for (const [index, group] of trimmed.entries()) {
    const key = pitchClassToCode(group.pitchClass);
    if (key === null) return { ok: false, reason: `No keyboard key for pitch class ${group.pitchClass}` };
    notes.push({ id: index + 1, pitchClass: group.pitchClass, key, startTime: group.startTime, sounds: group.sounds });
  }
  return { ok: true, value: { notes, backgroundNotes: background } };
}
