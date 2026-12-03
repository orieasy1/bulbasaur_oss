import {
  INITIAL_STATE,
  MVP_RULES,
  navigate,
  type NavEvent,
  type NavRule,
  type NavState,
  type ScreenId,
} from '../core/navigation';

export interface ScreenContext {
  state: NavState;
  go: (event: NavEvent) => void;
}

/** Builds the element for one screen. Called again every time the screen is shown. */
export type ScreenRender = (context: ScreenContext) => HTMLElement;

/**
 * Shows one screen at a time inside `root` and moves between screens with `go`.
 * New screens are added with `register` and new rules, without changing existing screens.
 */
export function createScreenManager(root: HTMLElement, rules: readonly NavRule[] = MVP_RULES) {
  const screens = new Map<ScreenId, ScreenRender>();
  let state: NavState = INITIAL_STATE;

  const render = () => {
    const screen = screens.get(state.screen);
    if (!screen) {
      console.warn(`No screen registered for "${state.screen}"`);
      return;
    }
    root.replaceChildren(screen({ state, go }));
  };

  const go = (event: NavEvent) => {
    const next = navigate(state, event, rules);
    if (!next) {
      console.warn(`Move "${event.type}" is not allowed from "${state.screen}"`);
      return;
    }
    state = next;
    render();
  };

  return {
    register(id: ScreenId, screen: ScreenRender) {
      screens.set(id, screen);
    },
    start() {
      state = INITIAL_STATE;
      render();
    },
    go,
    getState: () => state,
  };
}