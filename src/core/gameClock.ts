/**
 * Times are in seconds. A negative song time gives the first note room to fall.
 * `speed` scales how fast song time passes (#43): at 2x, one real second is two song seconds.
 */
export function createGameClock(readTime: () => number, duration: number, leadIn: number, speed = 1) {
  let startedAt: number | undefined;
  let finished = false;

  function now(): number {
    if (startedAt === undefined) return -leadIn;
    return Math.min((readTime() - startedAt) * speed - leadIn, duration);
  }

  return {
    start() {
      startedAt ??= readTime();
    },
    now,
    /** Report completion on the first update at or past the end. */
    takeEndSignal() {
      if (startedAt === undefined || finished || now() < duration) return false;
      finished = true;
      return true;
    },
  };
}
