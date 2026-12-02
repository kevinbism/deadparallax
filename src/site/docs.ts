import type { EasingName } from '../engine/config.ts';
import { EASINGS } from '../engine/easing.ts';
import { setupCommon } from './common.ts';
import { t } from './i18n/ui.ts';

/** Sidebar: always expanded on wide screens, a collapsible menu on narrow ones. */
const setupSidebar = (): void => {
  const nav = document.querySelector<HTMLDetailsElement>('.docs-nav');
  if (!nav) return;
  const narrow = matchMedia('(max-width: 900px)');
  const sync = () => {
    nav.open = !narrow.matches;
  };
  sync();
  narrow.addEventListener('change', sync);
  nav.addEventListener('click', (event) => {
    if (narrow.matches && (event.target as Element).closest('a')) nav.open = false;
  });
};

/** Plots each easing preset from the library's own easing functions. */
const drawCurves = (): void => {
  document.querySelectorAll<HTMLElement>('[data-curve]').forEach((figure) => {
    const ease = EASINGS[figure.dataset.curve as EasingName];
    if (!ease) return;
    const size = 100;
    const pad = 8;
    let path = '';
    for (let i = 0; i <= 60; i++) {
      const t = i / 60;
      const x = pad + t * (size - pad * 2);
      const y = size - pad - ease(t) * (size - pad * 2);
      path += `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`;
    }
    figure.insertAdjacentHTML(
      'afterbegin',
      `<svg viewBox="0 0 ${size} ${size}" role="img" aria-label="${t('curve', { name: figure.dataset.curve ?? '' })}">
        <rect x="${pad}" y="${pad}" width="${size - pad * 2}" height="${size - pad * 2}" fill="none" stroke="var(--color-border)" stroke-dasharray="2 3"/>
        <path d="${path}" fill="none" stroke="var(--color-accent-hover)" stroke-width="2.5" stroke-linecap="round"/>
      </svg>`,
    );
  });
};

setupCommon();
setupSidebar();
drawCurves();
