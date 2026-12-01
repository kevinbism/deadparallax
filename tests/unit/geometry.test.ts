import { describe, expect, it } from 'vitest';
import { maxOffset, offset, progress } from '../../src/engine/geometry.ts';

const VIEWPORT = 800;

describe('progress', () => {
  it('is 0 when the element touches the bottom of the viewport', () => {
    expect(progress(VIEWPORT, 400, VIEWPORT)).toBe(0);
  });

  it('is 1 when the element touches the top of the viewport', () => {
    expect(progress(-400, 400, VIEWPORT)).toBe(1);
  });

  it('is 0.5 when the element is centred in the viewport', () => {
    expect(progress((VIEWPORT - 400) / 2, 400, VIEWPORT)).toBe(0.5);
  });

  it('is clamped outside the viewport', () => {
    expect(progress(5000, 400, VIEWPORT)).toBe(0);
    expect(progress(-5000, 400, VIEWPORT)).toBe(1);
  });

  it('increases monotonically as the page scrolls down (top decreases)', () => {
    let previous = -1;
    for (let top = VIEWPORT; top >= -400; top -= 25) {
      const p = progress(top, 400, VIEWPORT);
      expect(p).toBeGreaterThan(previous);
      previous = p;
    }
  });

  it('handles degenerate sizes', () => {
    expect(progress(0, 0, 0)).toBe(0.5);
  });
});

describe('offset', () => {
  it('overhang equals (scale − 1) · size / 2', () => {
    expect(maxOffset(500, 1.2)).toBeCloseTo(50);
    expect(maxOffset(1000, 1.5)).toBeCloseTo(250);
    expect(maxOffset(1000, 1)).toBe(0);
  });

  it('vertical spans exactly +max … −max across the viewport (moves against the scroll)', () => {
    expect(offset(0, 500, 1.2, false)).toBeCloseTo(50);
    expect(offset(0.5, 500, 1.2, false)).toBeCloseTo(0);
    expect(offset(1, 500, 1.2, false)).toBeCloseTo(-50);
  });

  it('horizontal spans exactly −max … +max across the viewport (left to right)', () => {
    expect(offset(0, 500, 1.2, true)).toBeCloseTo(-50);
    expect(offset(0.5, 500, 1.2, true)).toBeCloseTo(0);
    expect(offset(1, 500, 1.2, true)).toBeCloseTo(50);
  });

  it('never reveals an edge of the scaled layer', () => {
    for (const horizontal of [false, true]) {
      for (const scale of [1.05, 1.2, 1.5, 2, 3]) {
        for (let p = 0; p <= 1; p += 0.05) {
          expect(Math.abs(offset(p, 600, scale, horizontal))).toBeLessThanOrEqual(maxOffset(600, scale) + 1e-9);
        }
      }
    }
  });

  it('uses the axis size it is given (height for vertical, width for horizontal)', () => {
    const height = 400;
    const width = 1200;
    expect(offset(1, height, 1.2, false)).toBeCloseTo(-40);
    expect(offset(1, width, 1.2, true)).toBeCloseTo(120);
  });

  it('scales linearly with the scale factor', () => {
    expect(offset(1, 1000, 1.4, false)).toBeCloseTo(2 * offset(1, 1000, 1.2, false));
    expect(offset(1, 1000, 1.4, true)).toBeCloseTo(2 * offset(1, 1000, 1.2, true));
  });
});
