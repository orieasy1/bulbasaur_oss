/** Times are in seconds. A negative song time gives the first note room to fall. */
export function createGameClock(readTime: () => number, duration: number, leadIn: number) {
  let startedAt: number | undefined;
  let finished = false;

  function now(): number {
    if (startedAt === undefined) return -leadIn;
    return Math.min(readTime() - startedAt - leadIn, duration);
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
