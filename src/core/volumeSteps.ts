/** Volume steps for the settings screen bar (#29). DOM-free so the rule can be tested. */

export const VOLUME_CELLS = 10;
const STEP = 100 / VOLUME_CELLS;

/**
 * Volume (0–100) after clicking a cell of the volume bar (0-based index).
 * Clicking an empty or filled cell fills the bar up to that cell. Clicking the last
 * filled cell lowers the volume by one step, so 0 can be reached from the first cell.
 */
export function volumeAfterClick(cellIndex: number, current: number): number {
  if (!Number.isInteger(cellIndex)) return current;
  const filled = Math.round((current / 100) * VOLUME_CELLS); // same rule as filledCells()
  const target = cellIndex + 1;
  const cells = target === filled ? cellIndex : target;
  return Math.min(100, Math.max(0, cells * STEP));
}