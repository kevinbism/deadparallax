/**
 * DeadParallax — dependency-free, auto-initialising parallax.
 *
 * Include the built file with a plain script tag; every `.deadparallax`
 * element is set up automatically. Nothing is exported or added to `window`.
 */
import { init } from '../engine/init.ts';

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true });
else init();
