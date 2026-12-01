import type { Ease } from './easing.ts';

/**
 * Refresh-rate-independent follow-through.
 *
 * Every time the target moves by Δ, an eased step of size Δ starts at time tᵢ
 * and completes at tᵢ + delay. The rendered value is the sum of all steps,
 * each evaluated against absolute timestamps:
 *
 *   value(now) = settled + Σ Δᵢ · ease((now − tᵢ) / delay)
 *
 * This is a linear filter whose step response is exactly the easing curve, so
 *  - motion is the same at 60, 120 or 144 Hz (no per-frame constants),
 *  - every easing behaves sensibly during continuous scrolling (no stalls),
 *  - the value lands exactly on the target `delay` after the last change,
 *    which makes idle detection deterministic.
 *
 * A change observed at frame time `now` happened somewhere since the previous
 * frame, so it is stamped at the middle of that interval. This removes the
 * remaining sampling bias between refresh rates.
 */
export interface Smoother {
  /** Sum of all completed steps. */
  settled: number;
  /** Latest target. */
  target: number;
  /** Current rendered value. */
  value: number;
  /** Time of the previous step() call (ms). */
  last: number;
  /** Pending steps as a flat [time, delta, time, delta, …] list (oldest first). */
  queue: number[];
}

/** Longest frame gap (ms) considered when stamping a change. */
const MAX_GAP = 50;

export const createSmoother = (): Smoother => ({ settled: 0, target: 0, value: 0, last: -Infinity, queue: [] });

/** Jump straight to `target`, discarding any in-flight motion. */
export const snap = (s: Smoother, target: number): void => {
  s.settled = s.target = s.value = target;
  s.queue.length = 0;
};

/**
 * Advance to time `now` (ms) towards `target`. Returns true while motion is
 * still in flight, false once the value has settled on the target.
 */
export const step = (s: Smoother, target: number, now: number, delay: number, ease: Ease): boolean => {
  const q = s.queue;
  if (target !== s.target) {
    q.push(now - Math.min(now - s.last, MAX_GAP) / 2, target - s.target);
    s.target = target;
  }
  s.last = now;

  const duration = delay * 1000;
  let done = 0;
  while (done < q.length && now - q[done]! >= duration) {
    s.settled += q[done + 1]!;
    done += 2;
  }
  if (done) q.splice(0, done);

  if (!q.length) {
    // Remove accumulated floating-point drift once everything has landed.
    s.settled = s.value = target;
    return false;
  }

  let value = s.settled;
  for (let i = 0; i < q.length; i += 2) value += q[i + 1]! * ease((now - q[i]!) / duration);
  s.value = value;
  return true;
};
