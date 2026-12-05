import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { createPlayHud } from '../src/ui/playHud';

class ElementStub {
  children: ElementStub[] = [];
  attributes = new Map<string, string>();
  classes = new Set<string>();
  classList = {
    add: (name: string) => { this.classes.add(name); },
    toggle: (name: string, active: boolean) => {
      if (active) this.classes.add(name);
      else this.classes.delete(name);
    },
  };
  style = { setProperty() {} };
  append(...children: ElementStub[]) { this.children.push(...children); }
  setAttribute(name: string, value: string) { this.attributes.set(name, value); }
}

beforeEach(() => {
  vi.stubGlobal('document', { createElement: () => new ElementStub() });
  vi.stubGlobal('HTMLButtonElement', class extends ElementStub {});
});

afterEach(() => vi.unstubAllGlobals());

test('renders score, remaining lives, and progress from lead-in to song end', () => {
  const hud = createPlayHud('Test', 24);
  const [, progress, score, lives] = (hud.element as unknown as ElementStub).children;
  const filled = (bar: ElementStub) => bar.children.filter((cell) => cell.classes.has('kf-segment--filled'));

  hud.updateState({ score: 5.25, combo: 0, lives: 7, counts: { perfect: 1, good: 0, miss: 1 } });
  expect(score.children[1]).toHaveProperty('textContent', '005.25 PT');
  expect(lives.children[1].children).toHaveLength(8);
  expect(filled(lives.children[1])).toHaveLength(7);

  hud.updateTime(-2);
  expect(filled(progress)).toHaveLength(0);
  hud.updateTime(12);
  expect(progress.attributes.get('aria-valuenow')).toBe('50');
  expect(filled(progress)).toHaveLength(13);
  expect(progress.children[12].classes.has('kf-segment--current')).toBe(true);
  hud.updateTime(24);
  expect(progress.attributes.get('aria-valuenow')).toBe('100');
  expect(filled(progress)).toHaveLength(24);
});

test('replaces judgment feedback immediately and hides it 600 ms after the latest judgment', () => {
  const hud = createPlayHud('Test', 10);
  const [label, combo] = (hud.feedback as unknown as ElementStub).children;
  hud.showJudgment('perfect', 1, 0);
  expect(combo).toHaveProperty('hidden', true);
  hud.showJudgment('perfect', 2, 0.1);
  expect(combo).toHaveProperty('textContent', '2 COMBO');
  expect(combo).toHaveProperty('hidden', false);
  hud.showJudgment('good', 0, 0.4);
  expect(label).toHaveProperty('textContent', 'Good');
  expect(combo).toHaveProperty('hidden', true);
  hud.updateTime(0.99);
  expect(hud.feedback.hidden).toBe(false);
  hud.updateTime(1);
  expect(hud.feedback.hidden).toBe(true);
});
