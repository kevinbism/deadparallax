import { describe, expect, it } from 'vitest';
import { cubicBezier, EASINGS } from '../../src/engine/easing.ts';

describe('easing presets', () => {
  it.each(Object.entries(EASINGS))('%s starts at 0 and ends at 1', (_name, ease) => {
    expect(ease(0)).toBe(0);
    expect(ease(1)).toBe(1);
    expect(ease(-0.5)).toBe(0);
    expect(ease(1.5)).toBe(1);
  });

  it.each(Object.entries(EASINGS))('%s is monotonic', (_name, ease) => {
    let previous = 0;
    for (let t = 0.01; t <= 1; t += 0.01) {
      const value = ease(t);
      expect(value).toBeGreaterThanOrEqual(previous - 1e-9);
      previous = value;
    }
  });

  // Reference values of the CSS timing functions (computed with an exact solver).
  it.each([
    ['linear', 0.5, 0.5],
    ['ease', 0.25, 0.4085],
    ['ease', 0.5, 0.8024],
    ['ease-in', 0.5, 0.3154],
    ['ease-out', 0.5, 0.6846],
    ['ease-in-out', 0.5, 0.5],
    ['ease-in-out', 0.25, 0.1292],
  ] as const)('%s(%s) matches CSS ≈ %s', (name, t, expected) => {
    expect(EASINGS[name](t)).toBeCloseTo(expected, 3);
  });

  it('ease-in and ease-out are mirror images', () => {
    for (let t = 0.05; t < 1; t += 0.05) {
      expect(EASINGS['ease-in'](t) + EASINGS['ease-out'](1 - t)).toBeCloseTo(1, 4);
    }
  });
});

describe('cubicBezier', () => {
  it('reproduces linear for control points on the diagonal', () => {
    const ease = cubicBezier(0.25, 0.25, 0.75, 0.75);
    for (let t = 0; t <= 1; t += 0.1) expect(ease(t)).toBeCloseTo(t, 5);
  });

  it('converges for steep and flat curves', () => {
    const steep = cubicBezier(0, 1, 0, 1);
    const flat = cubicBezier(1, 0, 1, 0);
    for (let t = 0.01; t < 1; t += 0.07) {
      expect(Number.isFinite(steep(t))).toBe(true);
      expect(Number.isFinite(flat(t))).toBe(true);
    }
  });
});
