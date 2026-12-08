import { getSongs } from '../core/defaultSongs';
import { noteDuration, noteLane, notePosition, WHITE_LANE_COUNT } from '../core/noteGeometry';
import { firstTwoMeasures } from '../core/songPreview';
import { initialSongIndex, moveSongIndex, playSelectedSong, selectSongIndex } from '../core/songSelection';
import type { GameNote } from '../types/game';
import { createButton, createPanel, createSettingsButton, createTag, createText, createTitle } from './components';
import { loadSongData } from './playSong';
import type { ScreenContext } from './screenManager';
import { openSettings } from './settingsOverlay';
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

const PREVIEW_HEIGHT = 160;

function renderPreview(chart: HTMLElement, notes: readonly GameNote[], duration: number) {
  const pixelsPerSecond = PREVIEW_HEIGHT / duration;
  const blocks = notes.map((note) => {
    const { center, width, isBlack } = noteLane(note.pitchClass);
    const { top, bottom } = notePosition(note.startTime, noteDuration(note), 0, PREVIEW_HEIGHT, pixelsPerSecond);
    const block = document.createElement('span');
    block.className = isBlack ? 'kf-song-select__note kf-song-select__note--black' : 'kf-song-select__note';
    block.style.left = `${(center - width / 2) / WHITE_LANE_COUNT * 100}%`;
    block.style.width = `${width / WHITE_LANE_COUNT * 100}%`;
    block.style.top = `${Math.max(0, top) / PREVIEW_HEIGHT * 100}%`;
    block.style.height = `${(bottom - Math.max(0, top)) / PREVIEW_HEIGHT * 100}%`;
    return block;
  });
  chart.replaceChildren(...blocks);
}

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
  const preview = document.createElement('div');
  preview.className = 'kf-song-select__preview';
  const chart = document.createElement('div');
  chart.className = 'kf-song-select__chart';
  chart.style.setProperty('--kf-preview-lanes', String(WHITE_LANE_COUNT));
  chart.setAttribute('role', 'img');
  chart.hidden = true;
  const status = createText('');
  status.setAttribute('role', 'status');
  preview.append(chart, status);
  const play = createButton('PLAY THIS SONG');
  const panel = createPanel(createTag('DEFAULT SONG'), title, details, preview, play);
  panel.classList.add('kf-song-select__panel');
  layout.append(list, panel);
  // Settings open as an overlay on this screen (#29); closing it puts the focus back on the button.
  const settingsButton = createSettingsButton({
    disabled: false,
    onClick: () => {
      openSettings({ onClose: () => settingsButton.focus() });
    },
  });
  screen.append(header, layout, settingsButton);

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
    let request: AbortController | undefined;
    signal.addEventListener('abort', () => request?.abort(), { once: true });

    const updatePreview = async () => {
      request?.abort();
      request = new AbortController();
      const previewSignal = request.signal;
      const song = songs[selected];
      chart.hidden = true;
      chart.replaceChildren();
      status.textContent = 'Loading preview…';

      const result = await loadSongData(song.id, previewSignal);
      if (previewSignal.aborted) return;
      if (!result.ok) {
        status.textContent = 'Preview unavailable.';
        return;
      }

      const { song: loadedSong, bpm, beatsPerMeasure, beatUnit } = result.value;
      const excerpt = firstTwoMeasures(loadedSong.notes, bpm, beatsPerMeasure, beatUnit);
      renderPreview(chart, excerpt.notes, excerpt.duration);
      chart.setAttribute('aria-label', `First two measures of ${song.title}`);
      chart.hidden = false;
      status.textContent = '';
    };

    const select = (index: number) => {
      if (selected === index) return;
      selected = index;
      renderSelection();
      void updatePreview();
    };

    list.addEventListener('click', (event) => {
      if (!(event.target instanceof Element)) return;
      const row = event.target.closest<HTMLButtonElement>('button[data-song-id]');
      if (!row?.dataset.songId) return;
      select(selectSongIndex(selected, row.dataset.songId));
      row.focus();
    }, { signal });

    list.addEventListener('keydown', (event) => {
      if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      if (event.key === 'Enter') {
        event.preventDefault();
        if (!event.repeat) start();
      } else if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
        event.preventDefault();
        select(moveSongIndex(selected, event.key === 'ArrowUp' ? -1 : 1));
        rows[selected].focus();
      }
    }, { signal });

    play.addEventListener('click', start, { signal });
    void updatePreview();
  };

  renderSelection();
  return screen;
}