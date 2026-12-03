/**
 * Configuration parsing for DeadParallax.
 *
 * Every option is read from a `data-*` attribute exactly once (at startup or
 * when the attribute changes) and cached. Nothing here runs per frame.
 */

export type EasingName = 'linear' | 'ease' | 'ease-in' | 'ease-out' | 'ease-in-out';

export interface Config {
  /** `data-orientation="horizontal"` → movement on the X axis. */
  horizontal: boolean;
  /** `data-scale`: enlargement factor, > 1 and ≤ MAX_SCALE. */
  scale: number;
  /** `data-delay`: follow-through duration in seconds, 0 … MAX_DELAY. */
  delay: number;
  /** `data-easing`: shape of the follow-through. */
  easing: EasingName;
}

export const DEFAULT_SCALE = 1.4;
export const DEFAULT_DELAY = 0;
export const DEFAULT_EASING: EasingName = 'ease-out';
export const MAX_SCALE = 3;
export const MAX_DELAY = 2;

/** The observed attribute names, in a stable order. */
export const ATTRIBUTES = ['data-orientation', 'data-scale', 'data-delay', 'data-easing'];

const EASINGS: readonly string[] = ['linear', 'ease', 'ease-in', 'ease-out', 'ease-in-out'];

/** Strict number parsing: rejects empty strings, units and non-finite values. */
const toNumber = (value: string | null): number => {
  const text = value == null ? '' : value.trim();
  return text ? Number(text) : NaN;
};

const keyword = (value: string | null): string => (value == null ? '' : value.trim().toLowerCase());

/**
 * Parse a configuration from an attribute getter (usually
 * `name => element.getAttribute(name)`). Pure: no DOM access of its own.
 */
export const parseConfig = (get: (name: string) => string | null): Config => {
  const scale = toNumber(get('data-scale'));
  const delay = toNumber(get('data-delay'));
  const easing = keyword(get('data-easing'));

  return {
    horizontal: keyword(get('data-orientation')) === 'horizontal',
    scale: Number.isFinite(scale) && scale > 1 ? Math.min(scale, MAX_SCALE) : DEFAULT_SCALE,
    delay: Number.isFinite(delay) && delay > 0 ? Math.min(delay, MAX_DELAY) : DEFAULT_DELAY,
    easing: EASINGS.indexOf(easing) < 0 ? DEFAULT_EASING : (easing as EasingName),
  };
};
