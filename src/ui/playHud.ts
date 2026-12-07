import { START_LIVES } from '../core/result';
import { formatScore } from '../core/scoring';
import { formatHudSpeed } from '../core/playbackSpeed';
import type { Judgment, PlaybackSpeed, PlayState } from '../types/game';
import { createSegmentBar, createTag, createText } from './components';

const PROGRESS_CELLS = 24;
const FEEDBACK_SECONDS = 0.6;
const LABELS: Record<Judgment, string> = { perfect: 'Perfect', good: 'Good', miss: 'Miss' };

export function createPlayHud(title: string, duration: number, speed: PlaybackSpeed = 1) {
  const element = document.createElement('div');
  element.className = 'kf-play__stats';

  const song = document.createElement('div');
  song.className = 'kf-play__song';
  song.append(createTag(`♪ ${title}`), createTag(formatHudSpeed(speed), 'green'));

  const progress = createSegmentBar({ total: PROGRESS_CELLS, filled: 0, markCurrent: true });
  progress.element.classList.add('kf-play__progress');
  progress.element.setAttribute('role', 'progressbar');
  progress.element.setAttribute('aria-label', 'Song progress');

  const score = document.createElement('div');
  score.className = 'kf-play__score';
  const points = createText('');
  score.append(createText('SCORE'), points);

  const lives = document.createElement('div');
  lives.className = 'kf-play__lives';
  const lifeBar = createSegmentBar({ total: START_LIVES, filled: START_LIVES, color: 'var(--kf-pink)' });
  lifeBar.element.setAttribute('role', 'meter');
  lifeBar.element.setAttribute('aria-label', 'Remaining lives');
  lifeBar.element.setAttribute('aria-valuemax', String(START_LIVES));
  lives.append(createText('MISS'), lifeBar.element);
  element.append(song, progress.element, score, lives);

  const feedback = document.createElement('div');
  feedback.className = 'kf-play__feedback';
  feedback.hidden = true;
  const label = createText('');
  const combo = createText('');
  feedback.append(label, combo);

  let hideAt = 0;
  let previousPercent = -1;
  let previousFilled = -1;

  return {
    element,
    feedback,
    updateState({ score, lives }: PlayState) {
      points.textContent = `${formatScore(score)} PT`;
      lifeBar.setFilled(lives);
      lifeBar.element.setAttribute('aria-valuenow', String(lives));
    },
    showJudgment(judgment: Judgment, streak: number, time: number) {
      feedback.setAttribute('data-judgment', judgment);
      label.textContent = LABELS[judgment];
      combo.textContent = streak >= 2 ? `${streak} COMBO` : '';
      combo.hidden = streak < 2;
      feedback.hidden = false;
      hideAt = time + FEEDBACK_SECONDS;
    },
    updateTime(time: number) {
      const ratio = duration > 0 ? Math.min(1, Math.max(0, time / duration)) : 0;
      const filled = ratio === 0 ? 0 : Math.min(PROGRESS_CELLS, Math.floor(ratio * PROGRESS_CELLS) + 1);
      if (filled !== previousFilled) {
        progress.setFilled(filled);
        previousFilled = filled;
      }
      const percent = Math.floor(ratio * 100);
      if (percent !== previousPercent) {
        progress.element.setAttribute('aria-valuenow', String(percent));
        previousPercent = percent;
      }
      if (!feedback.hidden && time >= hideAt) feedback.hidden = true;
    },
  };
}