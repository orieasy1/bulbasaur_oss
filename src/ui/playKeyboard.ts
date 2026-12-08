import { pitchClassToCode } from '../core/keyMapping';
import { noteLane, WHITE_LANE_COUNT } from '../core/noteGeometry';

const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

export function renderPlayKeyboard(element: HTMLElement, showNoteNames: boolean) {
  const keys = NOTE_NAMES.map((noteName, pitchClass) => {
    const lane = noteLane(pitchClass);
    const key = document.createElement('div');
    key.className = lane.isBlack ? 'kf-play__key kf-play__key--black' : 'kf-play__key';
    key.style.left = `${lane.center / WHITE_LANE_COUNT * 100}%`;
    key.style.width = `${(lane.isBlack ? lane.width : 1) / WHITE_LANE_COUNT * 100}%`;

    const label = document.createElement('kbd');
    label.textContent = pitchClassToCode(pitchClass)?.slice('Key'.length) ?? '';
    key.append(label);
    const name = document.createElement('span');
    name.textContent = noteName;
    key.append(name);
    return key;
  });

  element.replaceChildren(...keys);
  setNoteNamesVisible(element, showNoteNames);
  return (pitchClass: number, pressed: boolean) => {
    keys[pitchClass].classList.toggle('kf-play__key--pressed', pressed);
  };
}

/** Shows or hides the note names (C, C#, D …) of a keyboard drawn by renderPlayKeyboard. */
export function setNoteNamesVisible(element: HTMLElement, visible: boolean): void {
  element.querySelectorAll<HTMLElement>('.kf-play__key > span').forEach((name) => {
    name.style.display = visible ? '' : 'none';
  });
}