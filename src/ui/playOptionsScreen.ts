import { getSongs } from '../core/defaultSongs';
import { formatSpeed, PLAYBACK_SPEEDS } from '../core/playbackSpeed';
import {
  KEY_GUIDE_ROWS,
  keyGuideItem,
  speedCells,
  speedFromCell,
  VOLUME_CELLS,
  volumeCells,
  volumeFromCell,
} from '../core/playOptions';
import { getSettings, saveSettings } from '../storage/settings';
import type { PlaybackSpeed } from '../types/game';
import {
  createButton,
  createPanel,
  createSegmentBar,
  createSettingsButton,
  createTag,
  createText,
  createTitle,
  createToggle,
} from './components';
import type { ScreenContext } from './screenManager';
import { openSettings } from './settingsOverlay';
import './playOptionsScreen.css';

function element<K extends keyof HTMLElementTagNameMap>(tag: K, className: string, text?: string) {
  const node = document.createElement(tag);
  node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

/** Keyboard layout guide (design page 3): two keyboard rows, black keys in pink, unused keys dashed */
function createKeyGuide(showNoteNames: boolean): HTMLElement {
  const guide = element('div', 'kf-options__keys');
  for (const letters of KEY_GUIDE_ROWS) {
    const rowElement = element('div', 'kf-options__key-row');
    for (const letter of letters) {
      const item = keyGuideItem(letter);
      const key = element('div', `kf-options__key kf-options__key--${item.kind}`);
      key.append(element('span', 'kf-options__key-letter', item.letter));
      if (showNoteNames && item.noteName) key.append(element('span', 'kf-options__key-note', item.noteName));
      rowElement.append(key);
    }
    guide.append(rowElement);
  }
  return guide;
}

/** Legend under the key guide */
function createLegend(): HTMLElement {
  const legend = element('div', 'kf-options__legend');
  const entries: [string, string, string][] = [
    ['A S D H J K L', 'white', 'White keys x7'],
    ['W E U I O', 'black', 'Black keys x5'],
    ['SPACE', 'space', 'Pause'],
  ];
  for (const [keys, kind, label] of entries) {
    legend.append(
      element('span', `kf-options__legend-keys kf-options__legend-keys--${kind}`, keys),
      element('span', 'kf-options__legend-label', label),
    );
  }
  return legend;
}

/** Label on the left and value on the right, above a control */
function controlHeader(label: string, value?: HTMLElement): HTMLElement {
  const header = element('div', 'kf-options__control-header');
  header.append(element('span', 'kf-options__label', label));
  if (value) header.append(value);
  return header;
}

/** Small labels under a bar, e.g. .25 … 2 under the speed bar */
function scale(labels: string[]): HTMLElement {
  const row = element('div', 'kf-options__scale');
  for (const label of labels) row.append(element('span', '', label));
  return row;
}

/**
 * Play options screen between song select and play (#22, design page 3 top).
 * Speed is kept in the navigation state; volume and note names are saved with #15.
 */
export function createPlayOptionsScreen({ state, go }: ScreenContext): HTMLElement {
  const screen = element('section', 'kf kf-stars kf-options');
  const settings = getSettings();

  // Header: STAGE 03 + PLAY OPTIONS, and the song title on the right
  const songTitle = getSongs().find(({ id }) => id === state.songId)?.title ?? 'Unknown song';
  const titleGroup = element('div', 'kf-options__title');
  titleGroup.append(createTag('STAGE 03'), createTitle('PLAY OPTIONS', 'plain'));
  const song = element('div', 'kf-options__song');
  song.append(element('span', 'kf-options__song-label', 'SONG'), element('span', 'kf-options__song-title', songTitle));
  const header = element('header', 'kf-options__header');
  header.append(titleGroup, song);

  // Left panel: keyboard guide (#10 key table)
  let keys = createKeyGuide(settings.showNoteNames);
  const keyboardPanel = createPanel(
    createTag('KEYBOARD'),
    createText('12 keys on your keyboard play one octave.'),
    keys,
    createLegend(),
  );
  keyboardPanel.classList.add('kf-options__panel');

  // Right panel: speed (#43), volume and note names (#15)
  let speed: PlaybackSpeed = state.speed ?? 1;
  const speedValue = element('span', 'kf-options__value', formatSpeed(speed));
  const speedBar = createSegmentBar({
    total: PLAYBACK_SPEEDS.length,
    filled: speedCells(speed),
    markCurrent: true,
    onSelect: (cellIndex) => {
      speed = speedFromCell(cellIndex);
      speedBar.setFilled(speedCells(speed));
      speedValue.textContent = formatSpeed(speed);
    },
  });

  let volume = settings.volume;
  const volumeValue = element('span', 'kf-options__value', String(volume));
  const volumeBar = createSegmentBar({
    total: VOLUME_CELLS,
    filled: volumeCells(volume),
    onSelect: (cellIndex) => {
      const next = volumeFromCell(cellIndex, volume);
      const saved = saveSettings({ volume: next });
      if (!saved.ok) {
        console.warn(saved.reason);
        return;
      }
      volume = next;
      volumeBar.setFilled(volumeCells(volume));
      volumeValue.textContent = String(volume);
    },
  });

  let showNoteNames = settings.showNoteNames;
  const changeNoteNames = (on: boolean) => {
    showNoteNames = on;
    const saved = saveSettings({ showNoteNames: on });
    if (!saved.ok) console.warn(saved.reason);
    const next = createKeyGuide(on);
    keys.replaceWith(next);
    keys = next;
  };
  let noteNames = createToggle({ on: showNoteNames, onChange: changeNoteNames });
  const noteNamesText = element('div', 'kf-options__note-names');
  noteNamesText.append(
    element('span', 'kf-options__label', 'NOTE NAMES'),
    element('span', 'kf-options__hint', 'Show C D E F G A B on the keys.'),
  );
  const noteNamesRow = element('div', 'kf-options__note-row');
  noteNamesRow.append(noteNamesText, noteNames);

  // The settings overlay (#29) changes the same values, so read them again when it closes
  const refreshFromSettings = () => {
    const latest = getSettings();
    volume = latest.volume;
    volumeBar.setFilled(volumeCells(volume));
    volumeValue.textContent = String(volume);
    if (latest.showNoteNames === showNoteNames) return;
    showNoteNames = latest.showNoteNames;
    const nextToggle = createToggle({ on: showNoteNames, onChange: changeNoteNames });
    noteNames.replaceWith(nextToggle);
    noteNames = nextToggle;
    const nextKeys = createKeyGuide(showNoteNames);
    keys.replaceWith(nextKeys);
    keys = nextKeys;
  };

  const speedGroup = element('div', 'kf-options__control');
  speedGroup.append(
    controlHeader('SPEED', speedValue),
    speedBar.element,
    scale(PLAYBACK_SPEEDS.map((s) => String(s).replace(/^0/, ''))),
  );
  const volumeGroup = element('div', 'kf-options__control');
  volumeGroup.append(controlHeader('VOLUME', volumeValue), volumeBar.element, scale(['0', '100']));

  const settingsPanel = createPanel(speedGroup, volumeGroup, noteNamesRow);
  settingsPanel.classList.add('kf-options__panel');

  const panels = element('div', 'kf-options__panels');
  panels.append(keyboardPanel, settingsPanel);

  // Bottom: back to song select, START PLAY
  const actions = element('div', 'kf-options__actions');
  actions.append(
    createButton('SONG SELECT', { variant: 'secondary', onClick: () => go({ type: 'SONG_SELECT' }) }),
    createButton('START PLAY', { onClick: () => go({ type: 'START_PLAY', speed }) }),
  );

  // Settings open as an overlay on this screen (#29); closing it refreshes the values and returns the focus
  const settingsButton = createSettingsButton({
    disabled: false,
    onClick: () => {
      openSettings({
        onClose: () => {
          refreshFromSettings();
          settingsButton.focus();
        },
      });
    },
  });

  screen.append(header, panels, actions, settingsButton);
  return screen;
}