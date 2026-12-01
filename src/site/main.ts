import { setupCommon } from './common.ts';
import { setupPlayground } from './playground.ts';

/**
 * Shows the real production file in the code viewer. It is fetched from the
 * same URL as the <script> tag and the download link, so it can never drift
 * from what the page actually runs.
 */
const setupViewer = async (): Promise<void> => {
  const viewer = document.querySelector<HTMLElement>('#viewer-code');
  if (!viewer) return;
  try {
    const response = await fetch(new URL('./deadparallax.min.js', document.baseURI));
    if (!response.ok) throw new Error(String(response.status));
    viewer.textContent = await response.text();
  } catch {
    viewer.textContent = '// Could not load deadparallax.min.js — use the download link above.';
  }
};

setupCommon();
setupPlayground();
void setupViewer();
