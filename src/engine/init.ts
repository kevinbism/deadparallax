import { ATTRIBUTES } from './config.ts';
import { offset, progress } from './geometry.ts';
import { createScheduler } from './scheduler.ts';
import { snap, step } from './smoothing.ts';
import { createItem, readConfig, syncBackgrounds, type Item } from './targets.ts';

/** Elements within this margin of the viewport are kept up to date. */
const ROOT_MARGIN = '25% 0px';

/**
 * Target changes smaller than this (px) are ignored. Browsers quantise layout
 * geometry (Firefox to 1/60 px), and an <img> is measured with its own
 * transform applied, so without a dead band that rounding error could feed
 * back into the target and keep the loop from ever going idle.
 */
const DEAD_BAND = 0.1;

const round = (n: number): number => Math.round(n * 100) / 100;

/**
 * Find every `.deadparallax` element and wire up the shared engine.
 * Does nothing at all (no listeners, no observers) when there is no match or
 * the browser lacks the required APIs.
 */
export const init = (): void => {
  const elements = document.querySelectorAll<HTMLElement>('.deadparallax');
  if (!elements.length || !window.IntersectionObserver || !window.ResizeObserver || !window.requestAnimationFrame) {
    return;
  }

  const items: Item[] = [];
  const byElement = new Map<Element, Item>();
  /** Items near the viewport; the only ones measured and written each frame. */
  const active = new Set<Item>();
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let reduced = motion.matches;
  let viewportHeight = innerHeight;
  let backgroundsDirty = false;

  elements.forEach((el) => {
    const item = createItem(el);
    items.push(item);
    byElement.set(el, item);
  });
  const backgrounds = items.filter((item) => item.clip);
  if (backgrounds.length) syncBackgrounds(backgrounds, true);

  const setWillChange = (item: Item, on: boolean): void => {
    item.node.style.willChange = on ? 'transform' : '';
  };

  const tick = (now: number): boolean => {
    if (backgroundsDirty) {
      backgroundsDirty = false;
      syncBackgrounds(backgrounds, false);
    }

    if (reduced) {
      for (const item of items) {
        if (item.s !== 1 || item.x || item.y) {
          item.x = item.y = 0;
          item.s = 1;
          item.node.style.transform = '';
        }
      }
      return false;
    }

    // Read phase: measure every active item before writing anything.
    for (const item of active) {
      const rect = (item.clip || item.el).getBoundingClientRect();
      // An <img> is measured with our own transform applied. Translate + scale
      // around the centre is easy to invert: divide out the scale and subtract
      // the translation. The background clip box is never transformed.
      const scale = item.clip ? 1 : item.s;
      const width = rect.width / scale;
      const height = rect.height / scale;
      const top = rect.top + (rect.height - height) / 2 - (item.clip ? 0 : item.y);
      const cfg = item.cfg;
      const target = offset(progress(top, height, viewportHeight), cfg.horizontal ? width : height, cfg.scale, cfg.horizontal);
      item.t = item.snap || Math.abs(target - item.sm.target) >= DEAD_BAND ? target : item.sm.target;
    }

    // Write phase.
    let moving = false;
    for (const item of active) {
      const cfg = item.cfg;
      const sm = item.sm;
      if (item.snap || !cfg.delay) {
        snap(sm, item.t);
        item.snap = false;
      } else if (step(sm, item.t, now, cfg.delay, item.ease)) {
        moving = true;
      }
      const value = round(sm.value);
      const x = cfg.horizontal ? value : 0;
      const y = cfg.horizontal ? 0 : value;
      if (x !== item.x || y !== item.y || cfg.scale !== item.s) {
        item.x = x;
        item.y = y;
        item.s = cfg.scale;
        item.node.style.transform = `translate3d(${x}px,${y}px,0) scale(${cfg.scale})`;
      }
    }
    return moving;
  };

  const request = createScheduler(tick);

  const intersection = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        const item = byElement.get(entry.target)!;
        if (entry.isIntersecting) {
          active.add(item);
          item.snap = true;
        } else {
          active.delete(item);
        }
        setWillChange(item, entry.isIntersecting && !reduced);
      }
      request();
    },
    { rootMargin: ROOT_MARGIN },
  );

  // Size changes (image decoded, container resized) only need a new frame.
  const resize = new ResizeObserver(() => request());

  // Live attributes: re-parse only the element that changed.
  const mutation = new MutationObserver((records) => {
    for (const record of records) readConfig(byElement.get(record.target as Element)!);
    request();
  });

  for (const item of items) {
    intersection.observe(item.el);
    resize.observe(item.clip || item.el);
    mutation.observe(item.el, { attributes: true, attributeFilter: ATTRIBUTES });
  }

  // Capture catches the viewport and nested scroll containers alike.
  document.addEventListener('scroll', request, { capture: true, passive: true });
  addEventListener(
    'resize',
    () => {
      viewportHeight = innerHeight;
      backgroundsDirty = backgrounds.length > 0;
      request();
    },
    { passive: true },
  );
  if (document.readyState !== 'complete') addEventListener('load', request, { once: true });

  motion.addEventListener('change', () => {
    reduced = motion.matches;
    for (const item of items) {
      item.snap = true;
      setWillChange(item, !reduced && active.has(item));
    }
    request();
  });
};
