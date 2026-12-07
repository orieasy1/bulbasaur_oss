import { createResultDisplay, RESULT_BAR_CELLS } from '../core/resultDisplay';
import { createButton, createPanel, createSegmentBar, createTag, createText, createTitle } from './components';
import type { ScreenContext } from './screenManager';
import './resultScreen.css';

const COLORS = { perfect: '--kf-green', good: '--kf-white', miss: '--kf-pink' };

export function createResultScreen({ state, go }: ScreenContext): HTMLElement {
  const screen = document.createElement('section');
  screen.className = 'kf kf-stars kf-result';
  const actions = document.createElement('nav');
  actions.className = 'kf-result__actions';
  actions.setAttribute('aria-label', 'Result actions');
  actions.append(
    createButton('TITLE', { variant: 'secondary', onClick: () => go({ type: 'TITLE' }) }),
    createButton('SONG SELECT', { variant: 'secondary', onClick: () => go({ type: 'SONG_SELECT' }) }),
  );

  if (!state.result) {
    screen.append(createTitle('RESULT', 'plain'), createText('No result available.'), actions);
    return screen;
  }

  const display = createResultDisplay(state.result, state.songId);
  const layout = document.createElement('div');
  layout.className = 'kf-result__layout';
  const summary = document.createElement('div');
  summary.className = 'kf-result__summary';
  const song = document.createElement('div');
  song.className = 'kf-result__song';
  song.append(createTag('RESULT'), createText(display.songTitle));
  const score = createText(display.score);
  score.classList.add('kf-result__score');
  summary.append(
    song,
    createTitle(display.title, display.titleStyle),
    ...display.messages.map((message) => createText(message)),
    createTag('SCORE', 'green'),
    score,
  );

  const panel = createPanel();
  panel.classList.add('kf-result__stats');
  for (const { judgment, count, filled } of display.rows) {
    const row = document.createElement('div');
    row.className = 'kf-result__row';
    row.style.setProperty('--kf-result-row-color', `var(${COLORS[judgment]})`);
    const { element: bar } = createSegmentBar({
      total: RESULT_BAR_CELLS, filled, small: true, color: 'var(--kf-result-row-color)',
    });
    bar.setAttribute('aria-hidden', 'true');
    row.append(createText(judgment.toUpperCase()), bar, createText(String(count)));
    panel.append(row);
  }
  const accuracy = document.createElement('div');
  accuracy.className = 'kf-result__accuracy';
  accuracy.append(createText('ACCURACY'), createText(display.accuracy));
  panel.append(accuracy);

  actions.append(createButton('RETRY', { onClick: () => go({ type: 'RETRY' }) }));
  layout.append(summary, panel);
  screen.append(layout, actions);
  return screen;
}
