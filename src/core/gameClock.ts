/**
 * Times are in seconds. A negative song time gives the first note room to fall.
 * `speed` scales how fast song time passes (#43): at 2x, one real second is two song seconds.
 * `pause()` stops song time and `resume()` continues from the same position (#27).
 */
export function createGameClock(readTime: () => number, duration: number, leadIn: number, speed = 1) {
  let startedAt: number | undefined;
  let pausedAt: number | undefined;
  let pausedTotal = 0; // real seconds spent paused
  let finished = false;

  function now(): number {
    if (startedAt === undefined) return -leadIn;
    const until = pausedAt ?? readTime();
    return Math.min((until - startedAt - pausedTotal) * speed - leadIn, duration);
  }

  return {
    start() {
      startedAt ??= readTime();
    },
    /** Stops song time. Does nothing before start or when already paused. */
    pause() {
      if (startedAt === undefined || pausedAt !== undefined) return;
      pausedAt = readTime();
    },
    /** Continues song time from where it was paused. */
    resume() {
      if (pausedAt === undefined) return;
      pausedTotal += readTime() - pausedAt;
      pausedAt = undefined;
    },
    isPaused: () => pausedAt !== undefined,
    now,
    /** Report completion on the first update at or past the end. */
    takeEndSignal() {
      if (startedAt === undefined || finished || now() < duration) return false;
      finished = true;
      return true;
    },
  };
}