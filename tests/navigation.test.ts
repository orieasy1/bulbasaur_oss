import { describe, expect, it } from 'vitest';
import { INITIAL_STATE, MVP_RULES, navigate, type NavState } from '../src/core/navigation';

describe('navigate (MVP flow)', () => {
  it('title → song select → play → result', () => {
    const s1 = navigate(INITIAL_STATE, { type: 'START' });
    expect(s1).toEqual({ screen: 'songSelect', songId: null });

    const s2 = navigate(s1!, { type: 'PLAY_SONG', songId: 'canon' });
    expect(s2).toEqual({ screen: 'play', songId: 'canon' });

    const s3 = navigate(s2!, { type: 'FINISH' });
    expect(s3).toEqual({ screen: 'result', songId: 'canon' });
  });

  it('result → title, song select, or retry', () => {
    const result: NavState = { screen: 'result', songId: 'canon' };
    expect(navigate(result, { type: 'TITLE' })?.screen).toBe('title');
    expect(navigate(result, { type: 'SONG_SELECT' })?.screen).toBe('songSelect');
  });

  it('retry starts the same song again', () => {
    const result: NavState = { screen: 'result', songId: 'canon' };
    expect(navigate(result, { type: 'RETRY' })).toEqual({ screen: 'play', songId: 'canon' });
  });

  it('returns null for a move that is not in the rules', () => {
    expect(navigate(INITIAL_STATE, { type: 'FINISH' })).toBeNull();
    expect(navigate({ screen: 'play', songId: 'canon' }, { type: 'START' })).toBeNull();
  });

  it('cannot start playing without a song', () => {
    expect(navigate({ screen: 'songSelect', songId: null }, { type: 'PLAY_SONG' })).toBeNull();
  });

  it('a new screen can be added with a new rule, without changing the MVP rules', () => {
    const rules = [...MVP_RULES, { from: 'songSelect', event: 'OPTIONS', to: 'playOptions' }];
    expect(navigate({ screen: 'songSelect', songId: 'canon' }, { type: 'OPTIONS' }, rules)).toEqual({
      screen: 'playOptions',
      songId: 'canon',
    });
    expect(MVP_RULES).toHaveLength(6);
  });
});