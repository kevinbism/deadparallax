import type { Locator, Page } from '@playwright/test';

export interface Transform {
  x: number;
  y: number;
  s: number;
}

/** Parse the inline transform the library writes; null when none is set. */
export const readTransform = (target: Locator): Promise<Transform | null> =>
  target.evaluate((el: HTMLElement) => {
    const value = el.style.transform;
    if (!value) return null;
    const t = /translate3d\(\s*(-?[\d.e+-]+)px,\s*(-?[\d.e+-]+)px/.exec(value);
    const s = /scale\(\s*([\d.]+)\s*\)/.exec(value);
    return { x: Number(t?.[1] ?? 0), y: Number(t?.[2] ?? 0), s: Number(s?.[1] ?? 1) };
  });

/** The moving layer injected for a background-mode host. */
export const layerOf = (page: Page, hostSelector: string): Locator =>
  page.locator(`${hostSelector} > [data-deadparallax-layer] > div`);

export const scrollToY = async (page: Page, y: number): Promise<void> => {
  await page.evaluate((top) => window.scrollTo(0, top), y);
  await frames(page, 3);
};

/** Wait for `count` animation frames. */
export const frames = (page: Page, count = 2): Promise<void> =>
  page.evaluate(
    (n) =>
      new Promise<void>((resolve) => {
        const next = (left: number) => (left ? requestAnimationFrame(() => next(left - 1)) : resolve());
        next(n);
      }),
    count,
  );

/** Wait using timers only, so no animation frames are requested by the test itself. */
export const sleep = (page: Page, ms: number): Promise<void> =>
  page.evaluate((delay) => new Promise<void>((resolve) => setTimeout(resolve, delay)), ms);

/**
 * Counts requestAnimationFrame calls, scroll/resize listeners and observers
 * created by the page. Must be installed before the page loads.
 */
export const instrument = async (page: Page): Promise<void> => {
  await page.addInitScript(() => {
    const counters = { raf: 0, listeners: 0, observers: 0 };
    (window as unknown as { __dp: typeof counters }).__dp = counters;
    const raf = window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame = (callback) => {
      counters.raf++;
      return raf(callback);
    };
    const add = EventTarget.prototype.addEventListener;
    EventTarget.prototype.addEventListener = function (this: EventTarget, ...args: Parameters<typeof add>) {
      if (args[0] === 'scroll' || args[0] === 'resize') counters.listeners++;
      return add.apply(this, args);
    };
    for (const name of ['IntersectionObserver', 'ResizeObserver', 'MutationObserver'] as const) {
      const Original = window[name] as unknown as new (...args: unknown[]) => object;
      (window as unknown as Record<string, unknown>)[name] = class extends Original {
        constructor(...args: unknown[]) {
          super(...args);
          counters.observers++;
        }
      };
    }
  });
};

export const counters = (page: Page): Promise<{ raf: number; listeners: number; observers: number }> =>
  page.evaluate(() => (window as unknown as { __dp: { raf: number; listeners: number; observers: number } }).__dp);

/**
 * Independently computes the offset the library should apply to an <img> that
 * fills its clipping parent, from the parent's (untransformed) geometry.
 */
export const expectedImageOffset = (img: Locator, scale: number, horizontal: boolean): Promise<number> =>
  img.evaluate(
    (el: HTMLElement, [s, h]) => {
      const box = el.parentElement!.getBoundingClientRect();
      const vh = window.innerHeight;
      const p = Math.min(1, Math.max(0, (vh - box.top) / (vh + box.height)));
      const size = h ? el.offsetWidth : el.offsetHeight;
      return (h ? p * 2 - 1 : 1 - p * 2) * ((s - 1) * size) / 2;
    },
    [scale, horizontal] as const,
  );
