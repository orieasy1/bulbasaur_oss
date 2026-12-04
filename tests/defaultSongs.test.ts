import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { convertMidi } from '../src/core/midiConvert';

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