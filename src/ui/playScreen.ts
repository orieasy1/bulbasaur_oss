import { setVolume, startNotes, stopAll, stopNotes } from '../audio/piano';
import { countdownNumber } from '../core/countdown';
import { createGameClock } from '../core/gameClock';
import { isNoteVisible, noteDuration, noteLane, notePosition, WHITE_LANE_COUNT } from '../core/noteGeometry';
import { getOutputPitch, octaveOf } from '../core/octave';
import { createPlayInput } from '../core/playInput';
import { createPlaySession } from '../core/playSession';
import { getSettings, onSettingsChange } from '../storage/settings';
import type { GameResult, Judgment, PlaybackSpeed } from '../types/game';
import { createCountdownOverlay, createPauseOverlay } from './pauseOverlay';
import { createPlayHud } from './playHud';
import { renderPlayKeyboard, setNoteNamesVisible } from './playKeyboard';
import { loadPlaySong } from './playSong';
import { isSettingsOpen } from './settingsOverlay';
import './playScreen.css';

const APPROACH_TIME = 2;

/** Moves from the pause screen (#27) */
export interface PauseActions {
  songSelect: () => void;
  startOver: () => void;
}

/** countdown → playing ⇄ paused (#27) */
type Phase = 'countdown' | 'playing' | 'paused';

class PlayScreen extends HTMLElement {
  songId = '';
  speed: PlaybackSpeed = 1;
  onFinish: (result: GameResult) => void = () => {};
  pauseActions: PauseActions = { songSelect: () => {}, startOver: () => {} };
  private load?: AbortController;
  private frame?: number;
  private stopInput?: () => void;

  connectedCallback() {
    this.load = new AbortController();
    void this.play(this.load.signal);
  }

  disconnectedCallback() {
    this.load?.abort();
    this.stopSession();
  }

  private stopSession() {
    if (this.frame !== undefined) cancelAnimationFrame(this.frame);
    this.frame = undefined;
    this.stopInput?.();
    this.stopInput = undefined;
  }

  private async play(signal: AbortSignal) {
    const hud = document.createElement('div');
    hud.className = 'kf-play__hud';
    const canvas = document.createElement('canvas');
    canvas.className = 'kf-play__lanes';
    const lanes = document.createElement('div');
    lanes.className = 'kf-play__lane-area';
    lanes.append(canvas);
    const keyboard = document.createElement('div');
    keyboard.className = 'kf-play__keyboard';

    const status = document.createElement('div');
    status.setAttribute('role', 'status');
    status.textContent = 'Loading song…';
    hud.append(status);
    this.replaceChildren(hud, lanes, keyboard);

    const context = canvas.getContext('2d');
    if (!context) {
      status.textContent = 'Canvas is unavailable.';
      return;
    }

    const song = await loadPlaySong(this.songId, signal);
    if (signal.aborted) return;
    if (!song.ok) {
      status.textContent = song.reason;
      return;
    }

    status.remove();
    canvas.setAttribute('aria-label', `Falling notes for ${song.value.song.title}`);
    const notes = song.value.song.notes;
    const notesById = new Map(notes.map((note) => [note.id, note]));
    const noteStates = song.value.states;
    const states = new Map(noteStates.map((state) => [state.noteId, state]));
    const session = createPlaySession(notes, noteStates, this.speed);
    const playHud = createPlayHud(song.value.song.title, song.value.song.duration, this.speed);
    hud.append(playHud.element);
    const pauseHint = document.createElement('span');
    pauseHint.className = 'kf-play__hint';
    pauseHint.textContent = 'SPACE: PAUSE';
    hud.append(pauseHint);
    lanes.append(playHud.feedback);
    playHud.updateState(session.getState());
    playHud.updateTime(0);

    const showJudgment = (judgment: Judgment, time: number) => {
      const state = session.getState();
      playHud.updateState(state);
      playHud.showJudgment(judgment, state.combo, time);
    };
    const finishIfReady = () => {
      const result = session.takeResult();
      if (!result) return false;
      this.stopSession();
      this.onFinish(result);
      return true;
    };
    const blocks = notes.map((note) => ({ note, duration: noteDuration(note), lane: noteLane(note.pitchClass) }));
    const readTime = () => performance.now() / 1000;
    const clock = createGameClock(readTime, song.value.song.duration, APPROACH_TIME, this.speed);

    const settings = getSettings();
    try {
      setVolume(settings.volume);
    } catch (error) {
      console.warn('Unable to apply the saved volume.', error);
    }
    const setPressed = renderPlayKeyboard(keyboard, settings.showNoteNames);
    const stopWatchingSettings = onSettingsChange((next) => {
      setNoteNamesVisible(keyboard, next.showNoteNames);
    });
    const input = createPlayInput(clock, song.value.song.duration);
    let lastSoundedOctave: number | null = null;
    const unsubscribeNoteOn = input.onNoteOn((pitchClass, songTime) => {
      setPressed(pitchClass, true);
      const result = session.judgeInput(pitchClass, songTime);
      const target = result ? notesById.get(result.noteId) ?? null : null;
      const sounds = target?.pitchClass === pitchClass
        ? target.sounds
        : [{ pitch: getOutputPitch(pitchClass, target, lastSoundedOctave), velocity: 1 }];

      try {
        if (startNotes(pitchClass, sounds)) {
          lastSoundedOctave = octaveOf(Math.max(...sounds.map(({ pitch }) => pitch)));
        }
      } catch (error) {
        console.warn('Unable to play key sound.', error);
      }
      if (result) showJudgment(result.judgment, songTime);
      finishIfReady();
    });
    const unsubscribeNoteOff = input.onNoteOff((pitchClass) => {
      setPressed(pitchClass, false);
      try {
        stopNotes(pitchClass);
      } catch (error) {
        console.warn('Unable to stop key sound.', error);
      }
    });
    const inputListeners = new AbortController();

    const releaseAll = () => {
      try {
        stopAll();
      } catch (error) {
        console.warn('Unable to stop key sounds.', error);
      }
      input.releaseAll();
    };

    // Countdown and pause (#27)
    let phase: Phase = 'countdown';
    let started = false;
    let countdownStartedAt = readTime();
    const countdown = createCountdownOverlay();
    lanes.append(countdown.element);

    // The pause screen is created on the first pause, so play without pausing never builds it
    let pauseOverlay: ReturnType<typeof createPauseOverlay> | undefined;
    const startCountdown = () => {
      if (isSettingsOpen()) return; // never resume behind the settings overlay (#29)
      phase = 'countdown';
      countdownStartedAt = readTime();
      pauseOverlay?.hide();
    };
    const pause = () => {
      if (phase === 'paused') return;
      clock.pause();
      releaseAll();
      phase = 'paused';
      countdown.hide();
      if (!pauseOverlay) {
        pauseOverlay = createPauseOverlay({
          songTitle: song.value.song.title,
          onResume: startCountdown,
          onSongSelect: () => this.pauseActions.songSelect(),
          onStartOver: () => this.pauseActions.startOver(),
        });
        this.append(pauseOverlay.element);
      }
      pauseOverlay.show();
    };

    window.addEventListener('keydown', (event) => {
      if (isSettingsOpen()) return; // the settings overlay (#29) uses the keys
      if (event.code === 'Space') {
        event.preventDefault(); // no page scroll or button click
        if (event.repeat) return;
        if (phase === 'playing') pause();
        else if (phase === 'paused') startCountdown();
        return; // ignored during the countdown
      }
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (phase !== 'playing') return; // no judgment while paused or counting down
      input.press(event);
    }, { signal: inputListeners.signal });
    window.addEventListener('keyup', (event) => {
      input.release(event.code);
    }, { signal: inputListeners.signal });
    window.addEventListener('blur', releaseAll, { signal: inputListeners.signal });
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) return;
      if (phase === 'paused') releaseAll();
      else pause(); // pauses automatically and releases held keys and sounds
    }, { signal: inputListeners.signal });

    this.stopInput = () => {
      inputListeners.abort();
      releaseAll();
      unsubscribeNoteOn();
      unsubscribeNoteOff();
      stopWatchingSettings();
    };

    const theme = getComputedStyle(canvas);
    const color = (name: string) => theme.getPropertyValue(`--kf-${name}`).trim();
    const colors = { gray: color('gray'), yellow: color('yellow'), white: color('white'), pink: color('pink') };

    const draw = () => {
      if (this.frame === undefined) return;
      this.frame = undefined;

      if (phase === 'countdown') {
        const value = countdownNumber(readTime() - countdownStartedAt);
        if (value === null) {
          countdown.hide();
          if (started) clock.resume();
          else clock.start();
          started = true;
          phase = 'playing';
        } else {
          countdown.show(value);
        }
      }

      const time = clock.now();
      if (session.updateFrame(time, clock.takeEndSignal) > 0) showJudgment('miss', time);
      playHud.updateTime(time);
      if (finishIfReady()) return;

      const width = canvas.clientWidth;
      const height = canvas.clientHeight;
      const scale = window.devicePixelRatio || 1;
      const bufferWidth = Math.round(width * scale);
      const bufferHeight = Math.round(height * scale);
      if (canvas.width !== bufferWidth) canvas.width = bufferWidth;
      if (canvas.height !== bufferHeight) canvas.height = bufferHeight;
      context.setTransform(scale, 0, 0, scale, 0, 0);
      context.clearRect(0, 0, width, height);

      const laneWidth = width / WHITE_LANE_COUNT;
      const lineY = height * 0.9;
      context.fillStyle = colors.gray;
      for (let lane = 1; lane < WHITE_LANE_COUNT; lane++) {
        context.fillRect(lane * laneWidth, 0, 1, height);
      }

      for (const { note, lane, duration } of blocks) {
        const position = notePosition(note.startTime, duration, time, lineY, lineY / APPROACH_TIME);
        const state = states.get(note.id);
        if (!isNoteVisible(position, height)) continue;

        context.globalAlpha = state?.status === 'miss' ? 0.35 : 1;

        context.fillStyle = lane.isBlack ? colors.pink : colors.white;
        context.fillRect(
          (lane.center - lane.width / 2) * laneWidth,
          position.top,
          lane.width * laneWidth,
          position.bottom - position.top,
        );
      }

      context.globalAlpha = 1;
      context.fillStyle = colors.yellow;
      context.fillRect(0, lineY, width, 2);
      this.frame = requestAnimationFrame(draw);
    };

    this.frame = requestAnimationFrame(draw);
  }
}

customElements.define('keyfall-play-screen', PlayScreen);

export function createPlayScreen(
  songId: string,
  onFinish: (result: GameResult) => void,
  speed: PlaybackSpeed = 1,
  pauseActions?: PauseActions,
): HTMLElement {
  const screen = new PlayScreen();
  screen.className = 'kf-play';
  screen.songId = songId;
  screen.speed = speed;
  screen.onFinish = onFinish;
  if (pauseActions) screen.pauseActions = pauseActions;
  return screen;
}