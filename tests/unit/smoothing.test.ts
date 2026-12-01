import { describe, expect, it } from 'vitest';
import type { EasingName } from '../../src/engine/config.ts';
import { EASINGS } from '../../src/engine/easing.ts';
import { createSmoother, snap, step } from '../../src/engine/smoothing.ts';

/** A scroll-driven target: ramps from 0 to 200 px over 500 ms, then rests. */
const ramp = (t: number) => (t < 500 ? t * 0.4 : 200);

/** Simulates frames at `hz` and records the value at shared sample times (every 250 ms). */
const simulate = (hz: number, easing: EasingName, delay = 0.3, target = ramp) => {
  const s = createSmoother();
  snap(s, 0);
  const frame = 1000 / hz;
  const samples = new Map<number, number>();
  let lastActive = 0;
  for (let i = 1; i * frame <= 1500 + 1e-9; i++) {
    const now = i * frame;
    if (step(s, target(now), now, delay, EASINGS[easing])) lastActive = now;
    const rounded = Math.round(now);
    if (Math.abs(now - rounded) < 1e-6 && rounded % 250 === 0) samples.set(rounded, s.value);
  }
  return { samples, lastActive, queue: s.queue.length, value: s.value };
};

describe('smoothing', () => {
  it('snap jumps straight to the target and clears in-flight motion', () => {
    const s = createSmoother();
    step(s, 100, 16, 0.5, EASINGS.linear);
    expect(s.queue.length).toBeGreaterThan(0);
    snap(s, 42);
    expect(s.value).toBe(42);
    expect(s.queue.length).toBe(0);
    expect(step(s, 42, 32, 0.5, EASINGS.linear)).toBe(false);
  });

  it('follows the easing curve for a single change', () => {
    const s = createSmoother();
    snap(s, 0);
    // First call after idle: the change is stamped MAX_GAP / 2 = 25 ms before `now`.
    step(s, 100, 1000, 1, EASINGS.linear);
    const start = 1000 - 25;
    step(s, 100, start + 500, 1, EASINGS.linear);
    expect(s.value).toBeCloseTo(50, 6);
    step(s, 100, start + 750, 1, EASINGS.linear);
    expect(s.value).toBeCloseTo(75, 6);
  });

  it('lands exactly on the target `delay` after the last change, then reports idle', () => {
    const s = createSmoother();
    snap(s, 0);
    expect(step(s, 80, 1000, 0.2, EASINGS['ease-in-out'])).toBe(true);
    expect(step(s, 80, 1100, 0.2, EASINGS['ease-in-out'])).toBe(true);
    expect(step(s, 80, 1000 - 25 + 200, 0.2, EASINGS['ease-in-out'])).toBe(false);
    expect(s.value).toBe(80);
    expect(s.queue.length).toBe(0);
  });

  it('never stalls during continuous movement, even with ease-in', () => {
    const { samples } = simulate(60, 'ease-in');
    expect(samples.get(250)!).toBeGreaterThan(10);
    expect(samples.get(500)!).toBeGreaterThan(100);
  });

  it.each(['linear', 'ease', 'ease-in', 'ease-out', 'ease-in-out'] as const)(
    '%s produces the same motion at 60 Hz, 120 Hz and 144 Hz',
    (easing) => {
      const a = simulate(60, easing).samples;
      const b = simulate(120, easing).samples;
      const c = simulate(144, easing).samples;
      for (const [time, value] of a) {
        expect(Math.abs(b.get(time)! - value)).toBeLessThan(0.5);
        expect(Math.abs(c.get(time)! - value)).toBeLessThan(0.5);
      }
    },
  );

  it('settles at the same time regardless of refresh rate', () => {
    const a = simulate(60, 'ease-out');
    const b = simulate(144, 'ease-out');
    expect(a.value).toBe(200);
    expect(b.value).toBe(200);
    expect(a.queue).toBe(0);
    expect(b.queue).toBe(0);
    // The ramp stops at 500 ms; delay is 300 ms.
    expect(a.lastActive).toBeLessThanOrEqual(800 + 1000 / 60);
    expect(b.lastActive).toBeLessThanOrEqual(800 + 1000 / 144);
  });

  it('lags behind the target while moving (smoothing is actually applied)', () => {
    const { samples } = simulate(60, 'linear');
    expect(samples.get(250)!).toBeLessThan(ramp(250));
  });

  it('folds completed steps so the queue stays bounded', () => {
    const s = createSmoother();
    snap(s, 0);
    let maxQueue = 0;
    for (let i = 1; i < 2000; i++) {
      step(s, i, i * (1000 / 144), 0.5, EASINGS.linear);
      maxQueue = Math.max(maxQueue, s.queue.length / 2);
    }
    // At most delay × fps (+1) pending steps.
    expect(maxQueue).toBeLessThanOrEqual(0.5 * 144 + 1);
  });

  it('handles direction reversals', () => {
    const s = createSmoother();
    snap(s, 0);
    for (let t = 16; t < 400; t += 16) step(s, t < 200 ? 50 : -50, t, 0.1, EASINGS.ease);
    for (let t = 400; t < 800; t += 16) step(s, -50, t, 0.1, EASINGS.ease);
    expect(s.value).toBe(-50);
  });
});
