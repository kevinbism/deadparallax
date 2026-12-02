import { setupCommon } from './common.ts';
import { t } from './i18n/ui.ts';
import { setupPlayground } from './playground.ts';

/**
 * Shows the real production file in the code viewer. It is fetched from the
 * URL of the page's own <script> tag (relative paths differ between /, /it/…),
 * so it can never drift from what the page actually runs.
 */
const setupViewer = async (): Promise<void> => {
  const viewer = document.querySelector<HTMLElement>('#viewer-code');
  const script = document.querySelector<HTMLScriptElement>('script[src$="/deadparallax.min.js"]');
  if (!viewer) return;
  try {
    if (!script) throw new Error('library <script> not found');
    const response = await fetch(script.src);
    if (!response.ok) throw new Error(String(response.status));
    viewer.textContent = await response.text();
  } catch {
    viewer.textContent = t('viewerError');
  }
};

setupCommon();
setupPlayground();
void setupViewer();
