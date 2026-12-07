import './style.css';

import { initAudio } from './audio/piano';
import { createScreenManager } from './ui/screenManager';

import { createTitleScreen } from './ui/titleScreen';
import { createPlayScreen } from './ui/playScreen';
import { createSongSelectScreen } from './ui/songSelectScreen';
import { createResultScreen } from './ui/resultScreen';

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
    createPlayScreen(state.songId ?? '', (result) => go({ type: 'FINISH', result })),
  );

  app.register('result', createResultScreen);

  app.start();
}