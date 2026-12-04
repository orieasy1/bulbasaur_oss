import { getSongs } from '../core/defaultSongs';
import { initialSongIndex, moveSongIndex, playSelectedSong, selectSongIndex } from '../core/songSelection';
import { createButton, createPanel, createSettingsButton, createTag, createText, createTitle } from './components';
import type { ScreenContext } from './screenManager';
import './songSelectScreen.css';

class SongSelectScreen extends HTMLElement {
  connect?: (signal: AbortSignal) => void;
  private lifetime?: AbortController;

  connectedCallback() {
    this.lifetime = new AbortController();
    this.connect?.(this.lifetime.signal);
  }

  disconnectedCallback() {
    this.lifetime?.abort();
  }
}

customElements.define('kf-song-select', SongSelectScreen);

export function createSongSelectScreen({ state, go }: ScreenContext): HTMLElement {
  const songs = getSongs();
  let selected = initialSongIndex(state);

  const screen = document.createElement('kf-song-select') as SongSelectScreen;
  screen.className = 'kf kf-stars kf-song-select';
  const header = document.createElement('header');
  header.append(createTag('STAGE 02'), createTitle('SONG SELECT', 'plain'));

  const layout = document.createElement('div');
  layout.className = 'kf-song-select__layout';
  const list = document.createElement('section');
  const listHeading = createText('DEFAULT SONGS');
  listHeading.id = 'default-songs-label';
  list.setAttribute('aria-labelledby', listHeading.id);
  list.append(listHeading);

  const rows = songs.map(({ id, title }, index) => {
    const row = createButton('', { variant: 'secondary' });
    row.classList.add('kf-song-select__row');
    row.dataset.songId = id;
    const number = document.createElement('span');
    number.textContent = String(index + 1).padStart(2, '0');
    number.setAttribute('aria-hidden', 'true');
    const name = document.createElement('span');
    name.textContent = title;
    const marker = document.createElement('span');
    marker.textContent = '>>';
    marker.setAttribute('aria-hidden', 'true');
    row.append(number, name, marker);
    list.append(row);
    return row;
  });

  const title = document.createElement('h2');
  const details = createText('');
  const play = createButton('PLAY THIS SONG');
  const panel = createPanel(createTag('DEFAULT SONG'), title, details, play);
  panel.classList.add('kf-song-select__panel');
  layout.append(list, panel);
  screen.append(header, layout, createSettingsButton());

  const renderSelection = () => {
    rows.forEach((row, index) => {
      const active = index === selected;
      row.setAttribute('aria-pressed', String(active));
      row.tabIndex = active ? 0 : -1;
    });
    const song = songs[selected];
    title.textContent = song.title;
    const seconds = Math.round(song.duration);
    const length = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
    details.textContent = `${song.composer} · ${song.bpm} BPM · ${length}`;
  };

  const start = () => go(playSelectedSong(selected));
  screen.connect = (signal) => {
    list.addEventListener('click', (event) => {
      if (!(event.target instanceof Element)) return;
      const row = event.target.closest<HTMLButtonElement>('button[data-song-id]');
      if (!row?.dataset.songId) return;
      selected = selectSongIndex(selected, row.dataset.songId);
      renderSelection();
      row.focus();
    }, { signal });

    list.addEventListener('keydown', (event) => {
      if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      if (event.key === 'Enter') {
        event.preventDefault();
        if (!event.repeat) start();
      } else if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
        event.preventDefault();
        selected = moveSongIndex(selected, event.key === 'ArrowUp' ? -1 : 1);
        renderSelection();
        rows[selected].focus();
      }
    }, { signal });

    play.addEventListener('click', start, { signal });
  };

  renderSelection();
  return screen;
}
