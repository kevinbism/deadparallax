import { parseConfig, type Config } from './config.ts';
import { EASINGS, type Ease } from './easing.ts';
import { createSmoother, type Smoother } from './smoothing.ts';

/** Runtime state for one `.deadparallax` element. */
export interface Item {
  /** The element carrying the `deadparallax` class. */
  el: HTMLElement;
  /** The element that receives the transform: the `<img>` itself or the injected layer. */
  node: HTMLElement;
  /** Background mode only: the injected clipping box (untransformed, measured each frame). */
  clip: HTMLElement | null;
  cfg: Config;
  ease: Ease;
  sm: Smoother;
  /** Jump to the target on the next frame instead of easing towards it. */
  snap: boolean;
  /** Currently applied translation and scale (what is in the DOM right now). */
  x: number;
  y: number;
  s: number;
  /** Target offset computed in the read phase of the current frame. */
  t: number;
  /** Background mode: the author's original inline `background-image` value. */
  inline: string;
  /** Background mode: signature of the background copied to the layer. */
  bg: string;
  /** Invalid-attribute warnings already printed for this element. */
  warned: Set<string>;
}

const BACKGROUND = ['backgroundImage', 'backgroundSize', 'backgroundPosition', 'backgroundRepeat'] as const;

/** (Re)read the data attributes. Called at startup and when an attribute changes. */
export const readConfig = (item: Item): void => {
  // Each distinct invalid value is reported once per element, so live
  // reconfiguration of another attribute does not repeat the warning.
  item.cfg = parseConfig(
    (name) => item.el.getAttribute(name),
    (message) => {
      if (!item.warned.has(message)) {
        item.warned.add(message);
        console.warn(message, item.el);
      }
    },
  );
  item.ease = EASINGS[item.cfg.easing];
  item.snap = true;
};

export const createItem = (el: HTMLElement): Item => {
  let node = el;
  let clip: HTMLElement | null = null;

  if (el.tagName !== 'IMG') {
    // Background mode: the image moves on a dedicated layer behind the content.
    // The clip box sits at z-index -1 inside the host's own stacking context,
    // i.e. above the host's background colour but below all of its children.
    clip = document.createElement('div');
    node = document.createElement('div');
    clip.setAttribute('aria-hidden', 'true');
    clip.setAttribute('data-deadparallax-layer', '');
    clip.style.cssText =
      'position:absolute;top:0;left:0;width:100%;height:100%;overflow:hidden;z-index:-1;pointer-events:none;border-radius:inherit';
    node.style.cssText = 'position:absolute;top:0;left:0;width:100%;height:100%';
    clip.appendChild(node);
    el.insertBefore(clip, el.firstChild);
  }

  const item: Item = {
    el,
    node,
    clip,
    cfg: parseConfig(() => null),
    ease: EASINGS.linear,
    sm: createSmoother(),
    snap: true,
    x: 0,
    y: 0,
    s: 1,
    t: 0,
    inline: el.style.backgroundImage,
    bg: '',
    warned: new Set(),
  };
  readConfig(item);
  return item;
};

/**
 * Copy each host's computed background to its moving layer and hide the
 * original. Runs at startup and after viewport resizes so media-query and
 * `image-set()` backgrounds stay responsive. Writes, reads and writes are
 * batched across all hosts: one style recalculation in total.
 */
export const syncBackgrounds = (items: Item[], setup: boolean): void => {
  for (const item of items) item.el.style.backgroundImage = item.inline;

  const values = items.map((item) => {
    const style = getComputedStyle(item.el);
    return {
      bg: BACKGROUND.map((prop) => style[prop]),
      static: setup && style.position === 'static',
    };
  });

  items.forEach((item, i) => {
    const { bg, static: isStatic } = values[i]!;
    const host = item.el.style;
    host.backgroundImage = 'none';
    if (setup) {
      if (isStatic) host.position = 'relative';
      host.isolation = 'isolate';
    }
    const signature = bg.join('|');
    if (signature !== item.bg) {
      item.bg = signature;
      BACKGROUND.forEach((prop, j) => {
        item.node.style[prop] = bg[j]!;
      });
    }
  });
};
