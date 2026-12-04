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
    if (showNoteNames) {
      const name = document.createElement('span');
      name.textContent = noteName;
      key.append(name);
    }
    return key;
  });

  element.replaceChildren(...keys);
  return (pitchClass: number, pressed: boolean) => {
    keys[pitchClass].classList.toggle('kf-play__key--pressed', pressed);
  };
}
