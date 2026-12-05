import { getSongs } from './defaultSongs';
import type { NavEvent, NavState } from './navigation';

export function initialSongIndex({ songId }: Pick<NavState, 'songId'>): number {
  return Math.max(0, getSongs().findIndex((song) => song.id === songId));
}

export function selectSongIndex(current: number, songId: string): number {
  const index = getSongs().findIndex((song) => song.id === songId);
  return index < 0 ? current : index;
}

export function moveSongIndex(current: number, direction: -1 | 1): number {
  return Math.max(0, Math.min(getSongs().length - 1, current + direction));
}

export function playSelectedSong(index: number): NavEvent {
  return { type: 'PLAY_SONG', songId: getSongs()[index].id };
}
