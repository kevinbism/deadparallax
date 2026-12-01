/**
 * One shared requestAnimationFrame loop for every element.
 *
 * `request()` is cheap and idempotent: it only schedules a frame if none is
 * pending. The loop keeps running only while `tick` returns true (motion still
 * in flight); otherwise it stops and no frames are requested while idle.
 */
export const createScheduler = (tick: (now: number) => boolean): (() => void) => {
  let pending = 0;
  const run = (now: number): void => {
    pending = 0;
    if (tick(now)) pending = requestAnimationFrame(run);
  };
  return () => {
    if (!pending) pending = requestAnimationFrame(run);
  };
};
