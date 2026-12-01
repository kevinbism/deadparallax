import type { EasingName } from './config.ts';

/** Maps linear time progress 0…1 to eased progress 0…1. */
export type Ease = (t: number) => number;

/**
 * Cubic Bézier timing function, identical to CSS `cubic-bezier(x1, y1, x2, y2)`.
 * Solves x(u) = t with Newton's method, falling back to bisection.
 */
export const cubicBezier = (x1: number, y1: number, x2: number, y2: number): Ease => {
  // Polynomial coefficients of B(u) = ((a·u + b)·u + c)·u for each axis.
  const cx = 3 * x1;
  const bx = 3 * (x2 - x1) - cx;
  const ax = 1 - cx - bx;
  const cy = 3 * y1;
  const by = 3 * (y2 - y1) - cy;
  const ay = 1 - cy - by;
  const sampleX = (u: number) => ((ax * u + bx) * u + cx) * u;

  return (t) => {
    if (t <= 0) return 0;
    if (t >= 1) return 1;
    let u = t;
    for (let i = 0; i < 8; i++) {
      const error = sampleX(u) - t;
      if (Math.abs(error) < 1e-7) return ((ay * u + by) * u + cy) * u;
      const slope = (3 * ax * u + 2 * bx) * u + cx;
      if (Math.abs(slope) < 1e-6) break;
      u -= error / slope;
    }
    // Bisection fallback for flat slopes (x(u) is monotonic on 0…1).
    let lo = 0;
    let hi = 1;
    u = t;
    for (let i = 0; i < 40; i++) {
      const x = sampleX(u);
      if (Math.abs(x - t) < 1e-7) break;
      if (x < t) lo = u;
      else hi = u;
      u = (lo + hi) / 2;
    }
    return ((ay * u + by) * u + cy) * u;
  };
};

/** The supported presets. Curves match the CSS keywords of the same name. */
export const EASINGS: Record<EasingName, Ease> = {
  linear: (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t),
  ease: cubicBezier(0.25, 0.1, 0.25, 1),
  'ease-in': cubicBezier(0.42, 0, 1, 1),
  'ease-out': cubicBezier(0, 0, 0.58, 1),
  'ease-in-out': cubicBezier(0.42, 0, 0.58, 1),
};
