import './theme.css';

export type ButtonVariant = 'primary' | 'secondary' | 'danger';

export interface ButtonOptions {
  variant?: ButtonVariant;
  disabled?: boolean;
  onClick?: () => void;
}

/**
 * primary: green with pink shadow (START, RETRY)
 * secondary: black with white border (SETTINGS, SONG SELECT)
 * danger: pink with green shadow (OK on the error modal)
 */
export function createButton(label: string, options: ButtonOptions = {}): HTMLButtonElement {
  const { variant = 'primary', disabled = false, onClick } = options;
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = label;
  button.className = `kf-button kf-button--${variant}`;
  button.disabled = disabled;
  if (onClick) button.addEventListener('click', onClick);
  return button;
}

export type TagColor = 'white' | 'green' | 'pink';

/** Label tag such as "STAGE 02" (white), "SCORE" (green), or "UPLOAD FAILED" (pink) */
export function createTag(text: string, color: TagColor = 'white'): HTMLSpanElement {
  const tag = document.createElement('span');
  tag.className = color === 'white' ? 'kf-tag' : `kf-tag kf-tag--${color}`;
  tag.textContent = text;
  return tag;
}

export type TitleStyle = 'default' | 'plain' | 'success' | 'fail';

/** Big title: KEYFALL/PAUSE (default, green shadow), SUCCESS/ERROR in modals (plain), COMPLETE (success), FAIL (fail) */
export function createTitle(text: string, style: TitleStyle = 'default'): HTMLHeadingElement {
  const title = document.createElement('h1');
  title.className = style === 'default' ? 'kf-title' : `kf-title kf-title--${style}`;
  title.textContent = text;
  return title;
}

export type TextStyle = 'body' | 'caption';

/** Sentence text (body) or small secondary text such as a file name (caption) */
export function createText(content: string, style: TextStyle = 'body'): HTMLParagraphElement {
  const p = document.createElement('p');
  p.className = style === 'body' ? 'kf-text' : 'kf-text kf-caption';
  p.textContent = content;
  return p;
}

/** Bordered panel that holds other elements */
export function createPanel(...children: HTMLElement[]): HTMLDivElement {
  const panel = document.createElement('div');
  panel.className = 'kf-panel';
  panel.append(...children);
  return panel;
}

export type ModalKind = 'success' | 'error';

/** Modal frame with a dark backdrop. Call `close()` to remove it. */
export function createModal(
  kind: ModalKind,
  ...children: HTMLElement[]
): { element: HTMLDivElement; close: () => void } {
  const backdrop = document.createElement('div');
  backdrop.className = 'kf-modal-backdrop';
  const modal = createPanel(...children);
  modal.classList.add('kf-modal', `kf-modal--${kind}`);
  modal.setAttribute('role', 'dialog');
  modal.setAttribute('aria-modal', 'true');
  backdrop.append(modal);
  return { element: backdrop, close: () => backdrop.remove() };
}

const GEAR_ICON = `
<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
  <circle cx="12" cy="12" r="3"/>
  <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>
</svg>`;

/** Gear button in the bottom-left corner. Disabled in the MVP; connected to settings in #29. */
export function createSettingsButton(options: { disabled?: boolean; onClick?: () => void } = {}): HTMLButtonElement {
  const { disabled = true, onClick } = options;
  const button = createButton('', { variant: 'secondary', disabled, onClick });
  button.classList.add('kf-settings-button');
  button.setAttribute('aria-label', 'Settings');
  button.innerHTML = GEAR_ICON;
  return button;
}

/** Number of filled cells for a value, e.g. volume 70 of 100 in 10 cells → 7. Clamped to 0–total. */
export function filledCells(value: number, max: number, total: number): number {
  if (max <= 0 || total <= 0) return 0;
  const cells = Math.round((value / max) * total);
  return Math.min(total, Math.max(0, cells));
}

export interface SegmentBarOptions {
  total: number; // number of cells
  filled: number; // number of filled cells from the left
  color?: string; // CSS color of filled cells, green by default
  small?: boolean; // smaller cells, e.g. result bars
  markCurrent?: boolean; // outline the last filled cell, e.g. selected speed
  onSelect?: (cellIndex: number) => void; // makes cells clickable (0-based index)
}

/** Row of square cells used for volume, speed, result counts, and progress */
export function createSegmentBar(options: SegmentBarOptions): {
  element: HTMLDivElement;
  setFilled: (filled: number) => void;
} {
  const { total, color, small = false, markCurrent = false, onSelect } = options;
  const element = document.createElement('div');
  element.className = small ? 'kf-segments kf-segments--small' : 'kf-segments';
  if (color) element.style.setProperty('--kf-segment-color', color);

  const cells: HTMLElement[] = [];
  for (let i = 0; i < total; i++) {
    const cell = document.createElement(onSelect ? 'button' : 'span');
    cell.className = 'kf-segment';
    if (cell instanceof HTMLButtonElement) {
      cell.type = 'button';
      cell.setAttribute('aria-label', `${i + 1} of ${total}`);
      cell.addEventListener('click', () => onSelect?.(i));
    }
    cells.push(cell);
  }
  element.append(...cells);

  const setFilled = (filled: number) => {
    cells.forEach((cell, i) => {
      cell.classList.toggle('kf-segment--filled', i < filled);
      cell.classList.toggle('kf-segment--current', markCurrent && i === filled - 1);
    });
  };
  setFilled(options.filled);
  return { element, setFilled };
}

/** ON/OFF switch, e.g. note names */
export function createToggle(options: { on: boolean; onChange?: (on: boolean) => void }): HTMLButtonElement {
  let on = options.on;
  const toggle = document.createElement('button');
  toggle.type = 'button';
  toggle.className = 'kf-toggle';
  toggle.setAttribute('role', 'switch');
  const render = () => {
    toggle.setAttribute('aria-checked', String(on));
    toggle.textContent = on ? 'ON' : 'OFF';
  };
  toggle.addEventListener('click', () => {
    on = !on;
    render();
    options.onChange?.(on);
  });
  render();
  return toggle;
}