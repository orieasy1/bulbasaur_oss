import {
  createButton,
  createModal,
  createPanel,
  createSegmentBar,
  createSettingsButton,
  createTag,
  createText,
  createTitle,
  createToggle,
  filledCells,
} from './components';

/** Sample screen to check the shared components against the design (#18). Not part of the app. */
const app = document.querySelector<HTMLDivElement>('#app');

function row(...children: HTMLElement[]): HTMLDivElement {
  const div = document.createElement('div');
  div.style.cssText = 'display:flex; gap:24px; align-items:center; margin:24px 0; flex-wrap:wrap;';
  div.append(...children);
  return div;
}

if (app) {
    app.style.cssText = 'padding:48px 48px 160px;';

  const openSuccess = () => {
    const modal = createModal(
      'success',
      createTag('UPLOAD COMPLETE', 'green'),
      createTitle('SUCCESS', 'plain'),
      createText('Your song was added to MY UPLOADS.'),
      createText('[song name].mid', 'caption'),
      createButton('OK', { onClick: () => modal.close() }),
    );
    document.body.append(modal.element);
  };

  const openError = () => {
    const modal = createModal(
      'error',
      createTag('UPLOAD FAILED', 'pink'),
      createTitle('ERROR', 'plain'),
      createText("This file can't be used in the game."),
      createText('Please choose another MIDI file.'),
      createText('[song name].mid', 'caption'),
      createButton('OK', { variant: 'danger', onClick: () => modal.close() }),
    );
    document.body.append(modal.element);
  };

  // Volume: click a cell to change the value
  const volumeValue = document.createElement('span');
  let volume = 70;
  const volumeBar = createSegmentBar({
    total: 10,
    filled: filledCells(volume, 100, 10),
    onSelect: (i) => {
      volume = (i + 1) * 10;
      volumeBar.setFilled(filledCells(volume, 100, 10));
      volumeValue.textContent = String(volume);
    },
  });
  volumeValue.textContent = String(volume);

  // Speed: 8 steps, the selected step is outlined
  const speeds = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2];
  const speedValue = document.createElement('span');
  const speedBar = createSegmentBar({
    total: speeds.length,
    filled: 4,
    markCurrent: true,
    onSelect: (i) => {
      speedBar.setFilled(i + 1);
      speedValue.textContent = `${speeds[i].toFixed(2)}x`;
    },
  });
  speedValue.textContent = '1.00x';

  app.append(
    row(createTag('STAGE 02'), createTag('SCORE', 'green'), createTag('UPLOAD FAILED', 'pink')),
    row(createTitle('KEYFALL'), createTitle('COMPLETE', 'success'), createTitle('FAIL', 'fail')),
    createPanel(
      row(
        createButton('START'),
        createButton('SONG SELECT', { variant: 'secondary' }),
        createButton('UPLOAD MIDI', { variant: 'secondary', disabled: true }),
      ),
      row(
        createButton('SUCCESS MODAL', { variant: 'secondary', onClick: openSuccess }),
        createButton('ERROR MODAL', { variant: 'secondary', onClick: openError }),
      ),
      row(createText('VOLUME'), volumeBar.element, volumeValue),
      row(createText('SPEED'), speedBar.element, speedValue),
      row(createText('PERFECT'), createSegmentBar({ total: 10, filled: 7, small: true }).element),
      row(createText('GOOD'), createSegmentBar({ total: 10, filled: 2, small: true, color: 'var(--kf-white)' }).element),
      row(createText('MISS'), createSegmentBar({ total: 10, filled: 1, small: true, color: 'var(--kf-pink)' }).element),
      row(createText('NOTE NAMES'), createToggle({ on: true })),
      createText('You played the song to the end.'),
    ),
    createSettingsButton(),
  );
}