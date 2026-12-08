import { createButton, createSettingsButton, createText, createTitle } from './components';
import { openSettings } from './settingsOverlay';
import './pauseOverlay.css';

export interface PauseOverlayOptions {
  songTitle: string;
  onResume: () => void;
  onSongSelect: () => void;
  onStartOver: () => void;
}

/**
 * Pause screen shown over the play screen (#27, design page 4).
 * It is an overlay, not a separate screen, so the play state is kept while it is open.
 */
export function createPauseOverlay(options: PauseOverlayOptions) {
  const element = document.createElement('div');
  element.className = 'kf-pause';
  element.setAttribute('role', 'dialog');
  element.setAttribute('aria-modal', 'true');
  element.setAttribute('aria-label', 'Paused');
  element.hidden = true;

  const resume = createButton('RESUME', { onClick: options.onResume });
  const menu = document.createElement('div');
  menu.className = 'kf-pause__menu';
  menu.append(
    resume,
    createButton('SONG SELECT', { variant: 'secondary', onClick: options.onSongSelect }),
    createButton('START OVER', { variant: 'secondary', onClick: options.onStartOver }),
  );

  const hint = createText('Press SPACE or RESUME to continue.');
  hint.classList.add('kf-pause__hint');

  // The settings open as an overlay above this screen (#29); closing it puts the focus back here.
  const settingsButton = createSettingsButton({
    disabled: false,
    onClick: () => {
      openSettings({ onClose: () => settingsButton.focus() });
    },
  });

  element.append(
    createTitle('PAUSE'),
    createText(options.songTitle),
    menu,
    hint,
    settingsButton,
  );

  return {
    element,
    show() {
      element.hidden = false;
      resume.focus();
    },
    hide() {
      element.hidden = true;
    },
  };
}

/** Big 3, 2, 1 shown over the lanes before play starts or resumes (#27) */
export function createCountdownOverlay() {
  const element = document.createElement('div');
  element.className = 'kf-countdown';
  element.setAttribute('aria-live', 'assertive');
  element.hidden = true;
  return {
    element,
    show(value: number) {
      element.hidden = false;
      element.textContent = String(value);
    },
    hide() {
      element.hidden = true;
    },
  };
}