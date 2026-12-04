import { inject } from '@vercel/analytics';

/**
 * Vercel Web Analytics for the website only (never part of the library build).
 * The mode is set explicitly because auto-detection relies on
 * `process.env.NODE_ENV`: in production the script loads from the same-origin
 * `/_vercel/insights/script.js` (served by Vercel once Web Analytics is enabled
 * for the project); in `pnpm dev` the debug script only logs events to the
 * console and sends nothing.
 */
export const setupAnalytics = (): void => {
  inject({ mode: import.meta.env.DEV ? 'development' : 'production' });
};
