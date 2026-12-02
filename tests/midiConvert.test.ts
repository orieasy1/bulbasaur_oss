/// <reference types="node" />


import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { readTrackNotes } from '../src/core/midiConvert';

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
