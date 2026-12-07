import { describe, expect, it } from 'vitest';
import { MVP_RULES, OPTIONS_RULES, PAUSE_RULES, navigate } from '../src/core/navigation';
import {
  KEY_GUIDE_ROWS,
  keyGuideItem,
  speedCells,
  speedFromCell,
  volumeCells,
  volumeFromCell,
} from '../src/core/playOptions';

const rules = [...OPTIONS_RULES, ...MVP_RULES, ...PAUSE_RULES];

describe('play options navigation', () => {
  it('PLAY_SONG from song select opens the play options screen', () => {
    expect(navigate({ screen: 'songSelect', songId: null }, { type: 'PLAY_SONG', songId: 'twinkle' }, rules))
      .toEqual({ screen: 'playOptions', songId: 'twinkle' });
  });

  it('START_PLAY starts the song at the chosen speed', () => {
    expect(navigate({ screen: 'playOptions', songId: 'twinkle' }, { type: 'START_PLAY', speed: 2 }, rules))
      .toEqual({ screen: 'play', songId: 'twinkle', speed: 2 });
  });

  it('SONG_SELECT goes back to song select', () => {
    expect(navigate({ screen: 'playOptions', songId: 'twinkle' }, { type: 'SONG_SELECT' }, rules)?.screen)
      .toBe('songSelect');
  });

  it('keeps the speed through the result screen for RETRY', () => {
    const playing = { screen: 'play', songId: 'twinkle', speed: 0.5 } as const;
    const result = { outcome: 'complete', score: 5, accuracy: 100, counts: { perfect: 1, good: 0, miss: 0 } } as const;
    const onResult = navigate(playing, { type: 'FINISH', result }, rules);
    expect(onResult).toEqual({ screen: 'result', songId: 'twinkle', speed: 0.5, result });
    expect(navigate(onResult!, { type: 'RETRY' }, rules)).toEqual({ screen: 'play', songId: 'twinkle', speed: 0.5 });
  });

  it('keeps the speed for START OVER on the pause screen', () => {
    expect(navigate({ screen: 'play', songId: 'twinkle', speed: 1.5 }, { type: 'RETRY' }, rules))
      .toEqual({ screen: 'play', songId: 'twinkle', speed: 1.5 });
  });

  it('opens play directly with the MVP rules alone (the options rules are optional)', () => {
    expect(navigate({ screen: 'songSelect', songId: null }, { type: 'PLAY_SONG', songId: 'twinkle' })?.screen)
      .toBe('play');
  });
});

describe('speed bar', () => {
  it('maps the 8 speeds to cells and back', () => {
    expect([0.25, 0.5, 1, 2].map((s) => speedCells(s as 0.25 | 0.5 | 1 | 2))).toEqual([1, 2, 4, 8]);
    expect([0, 3, 7].map(speedFromCell)).toEqual([0.25, 1, 2]);
  });

  it('keeps clicks inside the 8 cells', () => {
    expect(speedFromCell(-1)).toBe(0.25);
    expect(speedFromCell(99)).toBe(2);
  });
});

describe('volume bar', () => {
  it('shows 10 per cell', () => {
    expect([0, 70, 100].map(volumeCells)).toEqual([0, 7, 10]);
  });

  it('sets the volume from the clicked cell', () => {
    expect(volumeFromCell(0, 70)).toBe(10);
    expect(volumeFromCell(9, 70)).toBe(100);
  });

  it('lowers by one cell when the last filled cell is clicked, so 0 can be reached', () => {
    expect(volumeFromCell(6, 70)).toBe(60);
    expect(volumeFromCell(0, 10)).toBe(0);
  });
});

describe('key guide', () => {
  it('reads the keys from the #10 key table', () => {
    expect(keyGuideItem('A')).toEqual({ letter: 'A', kind: 'white', noteName: 'C' });
    expect(keyGuideItem('W')).toEqual({ letter: 'W', kind: 'black', noteName: 'C#' });
    expect(keyGuideItem('L')).toEqual({ letter: 'L', kind: 'white', noteName: 'B' });
  });

  it('marks R, T, Y, F, and G as unused', () => {
    expect(['R', 'T', 'Y', 'F', 'G'].map((k) => keyGuideItem(k).kind)).toEqual(Array(5).fill('unused'));
  });

  it('shows 7 white keys and 5 black keys', () => {
    const items = KEY_GUIDE_ROWS.flat().map(keyGuideItem);
    expect(items.filter((i) => i.kind === 'white')).toHaveLength(7);
    expect(items.filter((i) => i.kind === 'black')).toHaveLength(5);
  });
});