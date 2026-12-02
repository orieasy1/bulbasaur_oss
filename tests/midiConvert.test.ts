/// <reference types="node" />
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { groupNotes, readTrackNotes } from '../src/core/midiConvert';
import type { RawNote } from '../src/core/midiConvert';

// Read a test MIDI file as an ArrayBuffer (a Buffer can share a larger memory pool, so slice it)
function loadMidi(name: string): ArrayBuffer {
  const buf = readFileSync(new URL(`./test-midi/${name}`, import.meta.url));
  return buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength) as ArrayBuffer;
}

describe('readTrackNotes', () => {
  it('reads pitch and start time of a simple melody', () => {
    const result = readTrackNotes(loadMidi('basic-melody.mid'), 0);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.value.map((n) => n.pitch)).toEqual([60, 62, 64, 65, 67]);
    expect(result.value.map((n) => n.startTime)).toEqual([0, 0.5, 1, 1.5, 2]);
  });

  it('returns only the notes of the given track', () => {
    const melody = readTrackNotes(loadMidi('two-tracks.mid'), 0);
    const bass = readTrackNotes(loadMidi('two-tracks.mid'), 1);
    expect(melody.ok && melody.value.map((n) => n.pitch)).toEqual([60, 64, 67]);
    expect(bass.ok && bass.value.map((n) => n.pitch)).toEqual([45, 50]);
  });

  it('applies tempo changes to the start times', () => {
    const result = readTrackNotes(loadMidi('tempo-change.mid'), 0);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.value.map((n) => n.startTime)).toEqual([0, 0.5, 1, 1.5, 2, 3, 4, 5]);
  });

  it('fails instead of throwing when the track does not exist', () => {
    const result = readTrackNotes(loadMidi('basic-melody.mid'), 5);
    expect(result.ok).toBe(false);
  });

  it('fails instead of throwing when the bytes are not a MIDI file', () => {
    const notMidi = new TextEncoder().encode('this is not a midi file').buffer as ArrayBuffer;
    const result = readTrackNotes(notMidi, 0);
    expect(result.ok).toBe(false);
  });
});

// A plain note for tests that do not need a MIDI file
const note = (pitch: number, startTime: number): RawNote => ({ pitch, startTime, duration: 0.5, velocity: 0.8 });

// Read a test file and group its notes (track 0)
function groupFile(name: string) {
  const read = readTrackNotes(loadMidi(name), 0);
  if (!read.ok) throw new Error(read.reason);
  return groupNotes(read.value);
}

describe('groupNotes', () => {
  it('groups C3, C4, C5 starting together into one note with three sounds', () => {
    const { groups, background } = groupFile('same-pitch-class.mid');
    expect(groups).toHaveLength(2);
    expect(groups[0].pitchClass).toBe(0);
    expect(groups[0].startTime).toBe(0);
    expect(groups[0].sounds.map((s) => s.pitch)).toEqual([48, 60, 72]);
    expect(groups[1].pitchClass).toBe(2); // D4 alone
    expect(background).toEqual([]);
  });

  it('keeps G4 from a C4 E4 G4 chord and returns C4 and E4 as background notes', () => {
    const { groups, background } = groupFile('chord-highest-note.mid');
    expect(groups).toHaveLength(2);
    expect(groups[0].pitchClass).toBe(7); // G
    expect(groups[0].sounds.map((s) => s.pitch)).toEqual([67]);
    expect(background.map((n) => n.pitch)).toEqual([60, 64]);
    expect(background.every((n) => n.startTime === 0)).toBe(true);
    expect(groups[1].pitchClass).toBe(0); // the lone C4 at 1.0 s
  });

  it('groups pairs inside the 0.01 s tolerance and separates pairs outside it', () => {
    const { groups } = groupFile('grouping-tolerance.mid');
    // 5 ms and 9 ms pairs: one group each. 11 ms and 20 ms pairs: two groups each.
    expect(groups.map((g) => g.sounds.length)).toEqual([2, 2, 1, 1, 1, 1]);
    expect(groups.map((g) => g.startTime)).toEqual([0, 2, 4, 4.011, 6, 6.02]);
  });

  it('treats exactly 0.01 s as inside the tolerance and a bit more as outside', () => {
    // 1.01 - 1 is 0.010000000000000009 as a float: without the small margin this pair would split
    expect(groupNotes([note(60, 1), note(72, 1.01)]).groups).toHaveLength(1);
    expect(groupNotes([note(60, 0), note(72, 0.01)]).groups).toHaveLength(1);
    expect(groupNotes([note(60, 0), note(72, 0.0101)]).groups).toHaveLength(2);
  });

  it('measures the tolerance from the first note so close notes do not chain', () => {
    // 0 and 0.008 are close; 0.016 is close to 0.008 but 0.016 s away from the first note
    const { groups } = groupNotes([note(60, 0), note(60, 0.008), note(60, 0.016)]);
    expect(groups.map((g) => g.sounds.length)).toEqual([2, 1]);
  });

  it('sorts groups by start time even if the input is not sorted', () => {
    const { groups } = groupNotes([note(64, 1), note(60, 0), note(62, 0.5)]);
    expect(groups.map((g) => g.startTime)).toEqual([0, 0.5, 1]);
  });

  it('returns nothing for an empty list', () => {
    expect(groupNotes([])).toEqual({ groups: [], background: [] });
  });
});
