import { setVolume } from '../audio/piano';
import { VOLUME_CELLS, volumeAfterClick } from '../core/volumeSteps';
import { getSettings, saveSettings } from '../storage/settings';
import {
  createButton,
  createModal,
  createSegmentBar,
  createTag,
  createText,
  createTitle,
  createToggle,
  filledCells,
} from './components';
import { createCreditsView } from './creditsView';
import './settingsOverlay.css';

export interface SettingsOverlayOptions {
  parent?: HTMLElement; // where the overlay is added; document.body by default
  onClose?: () => void;
}

export interface SettingsOverlay {
  close: () => void;
}

let current: SettingsOverlay | undefined;

/** True while the settings overlay is open. Screens use it to ignore their own keys (#29). */
export function isSettingsOpen(): boolean {
  return current !== undefined;
}

function applyVolume(volume: number): void {
  try {
    setVolume(volume);
  } catch (error) {
    console.warn('Unable to apply the volume.', error);
  }
  const saved = saveSettings({ volume });
  if (!saved.ok) console.warn(saved.reason);
}

function createRow(label: string, ...controls: HTMLElement[]): HTMLDivElement {
  const row = document.createElement('div');
  row.className = 'kf-settings__row';
  row.append(createTag(label), ...controls);
  return row;
}

/**
 * Opens the settings as an overlay on top of the current screen (#29).
 * It is not a screen change, so the screen below (for example a paused play screen) keeps
 * its state. Volume and note-name changes are applied and saved at once. Only one overlay
 * can be open: calling this again returns the open one. While it is open, Tab stays inside it.
 */
export function openSettings(options: SettingsOverlayOptions = {}): SettingsOverlay {
  if (current) return current;
  const { parent = document.body, onClose } = options;
  const settings = getSettings();
  let volume = settings.volume;

  const volumeValue = createText(String(volume));
  volumeValue.classList.add('kf-settings__value');
  const volumeBar = createSegmentBar({
    total: VOLUME_CELLS,
    filled: filledCells(volume, 100, VOLUME_CELLS),
    onSelect: (cellIndex) => {
      volume = volumeAfterClick(cellIndex, volume);
      volumeBar.setFilled(filledCells(volume, 100, VOLUME_CELLS));
      volumeValue.textContent = String(volume);
      applyVolume(volume);
    },
  });

  const noteNames = createToggle({
    on: settings.showNoteNames,
    onChange: (on) => {
      const saved = saveSettings({ showNoteNames: on });
      if (!saved.ok) console.warn(saved.reason);
    },
  });

  const closeButton = createButton('CLOSE', { onClick: () => close() });
  const creditsButton = createButton('CREDITS', { variant: 'secondary', onClick: showCredits });
  const actions = document.createElement('div');
  actions.className = 'kf-settings__actions';
  actions.append(closeButton, creditsButton);

  const content = document.createElement('section');
  content.className = 'kf-settings';
  content.append(
    createTitle('SETTINGS', 'plain'),
    createRow('VOLUME', volumeBar.element, volumeValue),
    createRow('NOTE NAMES', noteNames),
    actions,
  );

  // createModal has no neutral kind yet, so 'success' (green) is used for the frame.
  const modal = createModal('success', content);
  // Above the pause screen (z-index 10) and the countdown (z-index 5) of the play screen.
  modal.element.classList.add('kf-settings-backdrop');
  const dialog = modal.element.querySelector<HTMLElement>('[role="dialog"]')!;
  dialog.setAttribute('aria-label', 'Settings');

  function showCredits(): void {
    const credits = createCreditsView(() => {
      modal.element.classList.remove('kf-settings-backdrop--credits');
      dialog.replaceChildren(content);
      dialog.setAttribute('aria-label', 'Settings');
      creditsButton.focus();
    });
    modal.element.classList.add('kf-settings-backdrop--credits');
    dialog.replaceChildren(credits.element);
    dialog.setAttribute('aria-label', 'Credits');
    credits.backButton.focus();
  }

  const lifetime = new AbortController();
  const overlay: SettingsOverlay = { close };
  function close(): void {
    if (current !== overlay) return;
    lifetime.abort();
    modal.close();
    current = undefined;
    onClose?.();
  }

  // Keep Tab inside the overlay so the buttons of the screen below cannot be reached.
  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Tab') return;
    const stops = dialog.querySelectorAll<HTMLElement>('button:not(:disabled), [tabindex="0"]');
    const first = stops[0];
    const last = stops[stops.length - 1];
    if (!first || !last) return;
    const active = document.activeElement;
    const inside = active instanceof Node && modal.element.contains(active);
    if (event.shiftKey && (!inside || active === first)) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && (!inside || active === last)) {
      event.preventDefault();
      first.focus();
    }
  }, { signal: lifetime.signal });

  parent.append(modal.element);
  current = overlay;
  closeButton.focus();
  return overlay;
}