import { startNotes, stopAll, stopNotes } from '../audio/piano';
import { createGameClock } from '../core/gameClock';
import { createNoteStates, judgeKey } from '../core/judgment';
import { isNoteVisible, noteDuration, noteLane, notePosition, WHITE_LANE_COUNT } from '../core/noteGeometry';
import { getOutputPitch } from '../core/octave';
import { createPlayInput } from '../core/playInput';
import type { GameNote } from '../types/game';
import { renderPlayKeyboard } from './playKeyboard';
import { loadPlaySong } from './playSong';
import './playScreen.css';

const APPROACH_TIME = 2;
const SHOW_NOTE_NAMES = true;

class PlayScreen extends HTMLElement {
  songId = '';
  onFinish: () => void = () => {};
  private load?: AbortController;
  private frame?: number;
  private stopInput?: () => void;

  connectedCallback() {
    this.load = new AbortController();
    void this.play(this.load.signal);
  }

  disconnectedCallback() {
    this.load?.abort();
    this.stopInput?.();
    this.stopInput = undefined;
    if (this.frame !== undefined) cancelAnimationFrame(this.frame);
    this.frame = undefined;
  }

  private async play(signal: AbortSignal) {
    const hud = document.createElement('div');
    hud.className = 'kf-play__hud';
    const canvas = document.createElement('canvas');
    canvas.className = 'kf-play__lanes';
    const keyboard = document.createElement('div');
    keyboard.className = 'kf-play__keyboard';

    const status = document.createElement('div');
    status.setAttribute('role', 'status');
    status.textContent = 'Loading song…';
    hud.append(status);
    this.replaceChildren(hud, canvas, keyboard);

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
    const states = new Map(song.value.states.map((state) => [state.noteId, state]));
    const blocks = notes.map((note) => ({ note, duration: noteDuration(note), lane: noteLane(note.pitchClass) }));
    const clock = createGameClock(() => performance.now() / 1000, song.value.song.duration, APPROACH_TIME);

    const setPressed = renderPlayKeyboard(keyboard, SHOW_NOTE_NAMES);
    const input = createPlayInput(clock, song.value.song.duration);
    // Track the audio target without updating the play screen’s judgment state.
    const audioTargets = createNoteStates(notes);
    let lastTarget: GameNote | null = null;
    const unsubscribeNoteOn = input.onNoteOn((pitchClass, songTime) => {
      setPressed(pitchClass, true);
      const result = judgeKey(notes, audioTargets, pitchClass, songTime);
      const target = result ? notesById.get(result.noteId) ?? null : null;
      const previousTarget = lastTarget;
      if (target) lastTarget = target;

      try {
        if (target && target.pitchClass === pitchClass) {
          startNotes(pitchClass, target.sounds);
        } else {
          startNotes(pitchClass, [{ pitch: getOutputPitch(pitchClass, target, previousTarget), velocity: 1 }]);
        }
      } catch (error) {
        console.warn('Unable to play key sound.', error);
      }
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

    window.addEventListener('keydown', (event) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      input.press(event);
    }, { signal: inputListeners.signal });
    window.addEventListener('keyup', (event) => {
      input.release(event.code);
    }, { signal: inputListeners.signal });
    window.addEventListener('blur', releaseAll, { signal: inputListeners.signal });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) releaseAll();
    }, { signal: inputListeners.signal });

    this.stopInput = () => {
      inputListeners.abort();
      releaseAll();
      unsubscribeNoteOn();
      unsubscribeNoteOff();
    };

    const theme = getComputedStyle(canvas);
    const color = (name: string) => theme.getPropertyValue(`--kf-${name}`).trim();
    const colors = { gray: color('gray'), yellow: color('yellow'), white: color('white'), pink: color('pink') };

    const draw = () => {
      if (clock.takeEndSignal()) {
        this.frame = undefined;
        this.stopInput?.();
        this.stopInput = undefined;
        this.onFinish();
        return;
      }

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
      const time = clock.now();
      context.fillStyle = colors.gray;
      for (let lane = 1; lane < WHITE_LANE_COUNT; lane++) {
        context.fillRect(lane * laneWidth, 0, 1, height);
      }

      for (const { note, lane, duration } of blocks) {
        const position = notePosition(note.startTime, duration, time, lineY, lineY / APPROACH_TIME);
        const state = states.get(note.id);
        if (!state || !isNoteVisible(state.status, position, height)) continue;

        context.fillStyle = lane.isBlack ? colors.pink : colors.white;
        context.fillRect(
          (lane.center - lane.width / 2) * laneWidth,
          position.top,
          lane.width * laneWidth,
          position.bottom - position.top,
        );
      }

      context.fillStyle = colors.yellow;
      context.fillRect(0, lineY, width, 2);
      this.frame = requestAnimationFrame(draw);
    };

    clock.start();
    this.frame = requestAnimationFrame(draw);
  }
}

customElements.define('keyfall-play-screen', PlayScreen);

export function createPlayScreen(songId: string, onFinish: () => void): HTMLElement {
  const screen = new PlayScreen();
  screen.className = 'kf-play';
  screen.songId = songId;
  screen.onFinish = onFinish;
  return screen;
}
