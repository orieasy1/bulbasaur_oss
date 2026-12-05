import './style.css';

import { initAudio } from './audio/piano';
import { createScreenManager } from './ui/screenManager';

import { createTitleScreen } from './ui/titleScreen';
import { createPlayScreen } from './ui/playScreen';
import { createSongSelectScreen } from './ui/songSelectScreen';

/**
 * Temporary result screen for the MVP flow (#14), pending #28.
 */
function placeholder(title: string, buttons: [label: string, onClick: () => void][]): HTMLElement {
  const screen = document.createElement('section');
  const heading = document.createElement('h1');
  heading.textContent = title;
  screen.append(heading);
  for (const [label, onClick] of buttons) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = label;
    button.addEventListener('click', onClick);
    screen.append(button);
  }
  return screen;
}

const root = document.querySelector<HTMLDivElement>('#app');
if (root) {
  const app = createScreenManager(root);

  app.register('title', ({ go }) => {
    let starting = false;
    return createTitleScreen({
      onStart: () => {
        if (starting) return;
        starting = true;
        void initAudio().then((result) => {
          if (!result.ok) console.warn(result.reason);
          go({ type: 'START' });
        });
      },
    });
  });

  app.register('songSelect', createSongSelectScreen);

  app.register('play', ({ state, go }) =>
    createPlayScreen(state.songId ?? '', () => go({ type: 'FINISH' })),
  );

  app.register('result', ({ state, go }) =>
    placeholder(`RESULT: ${state.songId}`, [
      ['TITLE', () => go({ type: 'TITLE' })],
      ['SONG SELECT', () => go({ type: 'SONG_SELECT' })],
      ['RETRY', () => go({ type: 'RETRY' })],
    ]),
  );

  app.start();
}