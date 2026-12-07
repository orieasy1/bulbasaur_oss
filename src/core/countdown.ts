/** Seconds counted down before play starts and before it resumes (#27) */
export const COUNTDOWN_SECONDS = 3;

/**
 * Number to show for the time since the countdown began: 3, 2, 1, then null when it is over.
 * 0 – 0.99 s → 3, 1 – 1.99 s → 2, 2 – 2.99 s → 1, 3 s or more → null.
 */
export function countdownNumber(elapsed: number, seconds = COUNTDOWN_SECONDS): number | null {
  if (elapsed >= seconds) return null;
  return Math.ceil(seconds - Math.max(0, elapsed));
}