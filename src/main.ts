import './style.css';

import { initAudio } from './audio/piano';
import { MVP_RULES, OPTIONS_RULES, PAUSE_RULES } from './core/navigation';
import { createScreenManager } from './ui/screenManager';

import { createTitleScreen } from './ui/titleScreen';
import { createPlayScreen } from './ui/playScreen';
import { createSongSelectScreen } from './ui/songSelectScreen';
import { createResultScreen } from './ui/resultScreen';
import { createPlayOptionsScreen } from './ui/playOptionsScreen';


const root = document.querySelector<HTMLDivElement>('#app');
if (root) {
  // OPTIONS_RULES come first so PLAY_SONG opens the play options screen (#22)
  const app = createScreenManager(root, [...OPTIONS_RULES, ...MVP_RULES, ...PAUSE_RULES]);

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

  app.register('playOptions', createPlayOptionsScreen);

  app.register('play', ({ state, go }) =>
    createPlayScreen(state.songId ?? '', (result) => go({ type: 'FINISH', result }), state.speed ?? 1, {
      songSelect: () => go({ type: 'SONG_SELECT' }),
      startOver: () => go({ type: 'RETRY' }),
    }),
  );

  app.register('result', createResultScreen);

  app.start();
}