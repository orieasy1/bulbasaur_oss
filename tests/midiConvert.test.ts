/// <reference types="node" />
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { convertMidi, groupNotes, readTrackNotes, trimOverlaps } from '../src/core/midiConvert';
import type { MelodyGroup, RawNote } from '../src/core/midiConvert';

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

// A melody group with one sound, for tests that do not need a MIDI file
const group = (startTime: number, duration: number, pitch = 60): MelodyGroup => ({
  startTime,
  pitchClass: pitch % 12,
  sounds: [{ pitch, duration, velocity: 0.8 }],
});

// Read a test file, group its notes, and cut the overlaps (track 0)
function trimFile(name: string) {
  return trimOverlaps(groupFile(name).groups);
}

// No note may still be sounding when the next one starts (tiny margin for float rounding)
function expectNoOverlap(groups: MelodyGroup[]) {
  groups.forEach((g, i) => {
    const next = groups[i + 1];
    if (next === undefined) return;
    const end = g.startTime + Math.max(...g.sounds.map((s) => s.duration));
    expect(end).toBeLessThanOrEqual(next.startTime + 1e-9);
  });
}

describe('trimOverlaps', () => {
  it('cuts notes that are still sounding when the next note starts', () => {
    const before = groupFile('overlap.mid').groups.map((g) => g.sounds[0].duration);
    const after = trimFile('overlap.mid');
    expect(before).toEqual([1, 1, 0.5]); // as written in the file
    expect(after.map((g) => g.sounds[0].duration)).toEqual([0.5, 0.5, 0.5]);
    expect(after.map((g) => g.startTime)).toEqual([0, 0.5, 1]); // start times do not move
  });

  it('keeps the length of notes that end before the next note starts', () => {
    const result = trimOverlaps([group(0, 0.2), group(1, 0.3)]);
    expect(result.map((g) => g.sounds[0].duration)).toEqual([0.2, 0.3]);
  });

  it('keeps the full length of the last note', () => {
    const result = trimOverlaps([group(0, 5)]);
    expect(result[0].sounds[0].duration).toBe(5);
  });

  it('cuts every sound of a grouped note', () => {
    const grouped: MelodyGroup = {
      startTime: 0,
      pitchClass: 0,
      sounds: [48, 60, 72].map((pitch) => ({ pitch, duration: 2, velocity: 0.8 })),
    };
    const result = trimOverlaps([grouped, group(0.5, 0.5, 62)]);
    expect(result[0].sounds.map((s) => s.duration)).toEqual([0.5, 0.5, 0.5]);
  });

  it('cuts the first note of a pair that is just outside the grouping tolerance', () => {
    const result = trimFile('grouping-tolerance.mid');
    // E4 at 4 s and E5 at 4.011 s are two notes, so E4 is cut after 0.011 s; same for F4 (0.020 s)
    expect(result[2].sounds[0].duration).toBeCloseTo(0.011, 6);
    expect(result[4].sounds[0].duration).toBeCloseTo(0.02, 6);
  });

  it('does not change a melody that does not overlap', () => {
    const before = groupFile('tempo-change.mid').groups.map((g) => g.sounds[0].duration);
    const after = trimFile('tempo-change.mid').map((g) => g.sounds[0].duration);
    after.forEach((duration, i) => expect(duration).toBeCloseTo(before[i], 6));
  });

  it('leaves no overlapping notes in any test file', () => {
    const files = [
      'basic-melody.mid',
      'two-tracks.mid',
      'same-pitch-class.mid',
      'chord-highest-note.mid',
      'grouping-tolerance.mid',
      'overlap.mid',
      'tempo-change.mid',
    ];
    files.forEach((name) => expectNoOverlap(trimFile(name)));
  });

  it('does not change the list it receives', () => {
    const input = [group(0, 2), group(0.5, 2)];
    trimOverlaps(input);
    expect(input.map((g) => g.sounds[0].duration)).toEqual([2, 2]);
  });

  it('sorts the result by start time even if the input is not sorted', () => {
    const result = trimOverlaps([group(1, 0.5), group(0, 0.5), group(0.5, 0.5)]);
    expect(result.map((g) => g.startTime)).toEqual([0, 0.5, 1]);
  });

  it('returns an empty list for an empty list', () => {
    expect(trimOverlaps([])).toEqual([]);
  });
});

// Convert a test file and fail the test with the reason if the conversion fails
function convertFile(name: string, track = 0) {
  const result = convertMidi(loadMidi(name), track);
  if (!result.ok) throw new Error(result.reason);
  return result.value;
}

describe('convertMidi', () => {
  it('gives the expected notes, pitch classes, keys, and start times for a simple melody', () => {
    const { notes, backgroundNotes } = convertFile('basic-melody.mid');
    expect(notes.map((n) => n.id)).toEqual([1, 2, 3, 4, 5]);
    expect(notes.map((n) => n.pitchClass)).toEqual([0, 2, 4, 5, 7]);
    expect(notes.map((n) => n.key)).toEqual(['KeyA', 'KeyS', 'KeyD', 'KeyH', 'KeyJ']);
    expect(notes.map((n) => n.startTime)).toEqual([0, 0.5, 1, 1.5, 2]);
    expect(backgroundNotes).toEqual([]);
  });

  it('includes only the notes of the given track', () => {
    expect(convertFile('two-tracks.mid', 0).notes.map((n) => n.pitchClass)).toEqual([0, 4, 7]);
    expect(convertFile('two-tracks.mid', 1).notes.map((n) => n.pitchClass)).toEqual([9, 2]);
  });

  it('turns C3, C4, C5 starting together into one note with three sounds', () => {
    const { notes } = convertFile('same-pitch-class.mid');
    expect(notes).toHaveLength(2);
    expect(notes[0].sounds.map((s) => s.pitch)).toEqual([48, 60, 72]);
    expect(notes[0].key).toBe('KeyA');
  });

  it('keeps G4 from a C4 E4 G4 chord and returns C4 and E4 as background notes', () => {
    const { notes, backgroundNotes } = convertFile('chord-highest-note.mid');
    expect(notes[0].pitchClass).toBe(7);
    expect(notes[0].key).toBe('KeyJ');
    expect(notes[0].sounds.map((s) => s.pitch)).toEqual([67]);
    expect(backgroundNotes.map((n) => n.pitch)).toEqual([60, 64]);
  });

  it('keeps notes that start farther apart than the tolerance separate', () => {
    const { notes } = convertFile('grouping-tolerance.mid');
    expect(notes.map((n) => n.sounds.length)).toEqual([2, 2, 1, 1, 1, 1]);
  });

  it('cuts overlapping notes', () => {
    const { notes } = convertFile('overlap.mid');
    expect(notes.map((n) => n.sounds[0].duration)).toEqual([0.5, 0.5, 0.5]);
  });

  it('gives correct start times for a MIDI file with tempo changes', () => {
    const { notes } = convertFile('tempo-change.mid');
    expect(notes.map((n) => n.startTime)).toEqual([0, 0.5, 1, 1.5, 2, 3, 4, 5]);
  });

  it('returns sorted notes, ids 1..n, and no overlaps for every test file', () => {
    const files = [
      'basic-melody.mid',
      'two-tracks.mid',
      'same-pitch-class.mid',
      'chord-highest-note.mid',
      'grouping-tolerance.mid',
      'overlap.mid',
      'tempo-change.mid',
    ];
    files.forEach((name) => {
      const { notes } = convertFile(name);
      expect(notes.map((n) => n.id)).toEqual(notes.map((_, i) => i + 1));
      notes.forEach((n, i) => {
        if (i > 0) expect(n.startTime).toBeGreaterThanOrEqual(notes[i - 1].startTime);
      });
      expectNoOverlap(notes);
    });
  });

  it('fails instead of throwing for a missing track or a file that is not MIDI', () => {
    expect(convertMidi(loadMidi('basic-melody.mid'), 5).ok).toBe(false);
    const notMidi = new TextEncoder().encode('this is not a midi file').buffer as ArrayBuffer;
    expect(convertMidi(notMidi, 0).ok).toBe(false);
  });
});
