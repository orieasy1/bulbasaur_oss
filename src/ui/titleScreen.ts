import { createButton, createTag, createTitle } from './components';
import { openSettings } from './settingsOverlay';
import './titleScreen.css';

export interface TitleScreenOptions {
  onStart: () => void;
}

function element<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className: string,
  text?: string,
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

/**
 * Title screen (design page 1): logo, START, SETTINGS, and the PRESS START banner.
 * SETTINGS opens the settings overlay (#29) on top of this screen.
 */
export function createTitleScreen({ onStart }: TitleScreenOptions): HTMLElement {
  const screen = element('section', 'kf kf-stars kf-title-screen');

  const logo = element('div', 'kf-title-screen__logo');
  logo.append(createTag('PIANO RHYTHM GAME'), createTitle('KEYFALL'));

  const menu = element('div', 'kf-title-screen__menu');
  menu.append(
    createButton('START', { onClick: onStart }),
    createButton('SETTINGS', {
      variant: 'secondary',
      onClick: () => {
        openSettings();
      },
    }),
  );

  const banner = element('footer', 'kf-title-screen__banner');
  banner.append(
    element('p', 'kf-title-screen__press-start', 'PRESS START'),
    element('p', 'kf-title-screen__copyright', '© KEYFALL'),
  );

  screen.append(logo, menu, banner);
  return screen;
}