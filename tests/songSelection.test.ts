import { describe, expect, it } from 'vitest';
import { navigate } from '../src/core/navigation';
import { initialSongIndex, moveSongIndex, playSelectedSong, selectSongIndex } from '../src/core/songSelection';

describe('song selection', () => {
  it.each([null, 'unknown'])('starts on Twinkle when the previous ID is %s', (songId) => {
    expect(playSelectedSong(initialSongIndex({ songId })).songId).toBe('twinkle');
  });

  it('restores the song carried back from the result screen', () => {
    const state = navigate({ screen: 'result', songId: 'greensleeves' }, { type: 'SONG_SELECT' });
    expect(state).toEqual({ screen: 'songSelect', songId: 'greensleeves' });
    expect(playSelectedSong(initialSongIndex(state!)).songId).toBe('greensleeves');
  });

  it('selects a listed song and ignores unknown IDs', () => {
    const index = selectSongIndex(0, 'ode-to-joy');
    expect(index).toBe(2);
    expect(selectSongIndex(index, 'unknown')).toBe(index);
  });

  it('moves one row at a time and stops at both ends', () => {
    expect(moveSongIndex(1, -1)).toBe(0);
    expect(moveSongIndex(1, 1)).toBe(2);
    expect(moveSongIndex(0, -1)).toBe(0);
    expect(moveSongIndex(4, 1)).toBe(4);
  });

  it('passes the current song ID to the play screen', () => {
    const state = { screen: 'songSelect', songId: 'twinkle' };
    const event = playSelectedSong(moveSongIndex(initialSongIndex(state), 1));
    expect(event).toEqual({ type: 'PLAY_SONG', songId: 'jingle-bells' });
    expect(navigate(state, event)).toEqual({ screen: 'play', songId: 'jingle-bells' });
  });
});
