/**
 * Configuration parsing for DeadParallax.
 *
 * Every option is read from a `data-*` attribute exactly once (at startup or
 * when the attribute changes) and cached. Nothing here runs per frame.
 */

export type EasingName = 'linear' | 'ease' | 'ease-in' | 'ease-out' | 'ease-in-out';

export interface Config {
  /** `data-dp-orientation="horizontal"` → movement on the X axis. */
  horizontal: boolean;
  /** `data-dp-scale`: enlargement factor, > 1 and ≤ MAX_SCALE. */
  scale: number;
  /** `data-dp-delay`: follow-through duration in seconds, 0 … MAX_DELAY. */
  delay: number;
  /** `data-dp-easing`: shape of the follow-through. */
  easing: EasingName;
}

export const DEFAULT_SCALE = 1.4;
export const DEFAULT_DELAY = 0;
export const DEFAULT_EASING: EasingName = 'ease-out';
export const MAX_SCALE = 3;
export const MAX_DELAY = 2;

/** The observed attribute names, in a stable order. */
export const ATTRIBUTES = ['data-dp-orientation', 'data-dp-scale', 'data-dp-delay', 'data-dp-easing'];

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
 *
 * Invalid or out-of-range values fall back to the default (or are clamped).
 * When `warn` is given, it receives one message per attribute that is present
 * but not valid; absent attributes are never reported.
 */
export const parseConfig = (get: (name: string) => string | null, warn?: (message: string) => void): Config => {
  const orientation = keyword(get('data-dp-orientation'));
  const scale = toNumber(get('data-dp-scale'));
  const delay = toNumber(get('data-dp-delay'));
  const easing = keyword(get('data-dp-easing'));

  const config: Config = {
    horizontal: orientation === 'horizontal',
    scale: Number.isFinite(scale) && scale > 1 ? Math.min(scale, MAX_SCALE) : DEFAULT_SCALE,
    delay: Number.isFinite(delay) && delay > 0 ? Math.min(delay, MAX_DELAY) : DEFAULT_DELAY,
    easing: EASINGS.indexOf(easing) < 0 ? DEFAULT_EASING : (easing as EasingName),
  };

  if (warn) {
    const check = (name: string, valid: boolean, used: string | number, expected: string): void => {
      const value = get(name);
      if (value != null && !valid) {
        warn(`DeadParallax: invalid ${name}="${value}" (expected ${expected}), using ${used}`);
      }
    };
    check('data-dp-orientation', orientation === 'vertical' || config.horizontal, 'vertical', 'vertical | horizontal');
    check('data-dp-scale', config.scale === scale, config.scale, `a number > 1 and <= ${MAX_SCALE}`);
    check('data-dp-delay', config.delay === delay, config.delay, `seconds from 0 to ${MAX_DELAY}, without unit`);
    check('data-dp-easing', config.easing === easing, config.easing, EASINGS.join(' | '));
  }

  return config;
};
