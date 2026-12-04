import { setupAnalytics } from './analytics.ts';
import { LANG_STORAGE_KEY } from './i18n/localize.ts';
import { t } from './i18n/ui.ts';

/** Copy text to the clipboard, falling back to a hidden textarea + execCommand. */
export const copyText = async (text: string): Promise<boolean> => {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.cssText = 'position:fixed;top:0;left:0;opacity:0';
    document.body.append(area);
    area.select();
    let ok = false;
    try {
      ok = document.execCommand('copy');
    } catch {
      ok = false;
    }
    area.remove();
    return ok;
  }
};

const resetTimers = new WeakMap<HTMLElement, number>();

const flash = (button: HTMLElement, ok: boolean): void => {
  const label = button.dataset.label ?? button.textContent ?? 'Copy';
  button.dataset.label = label;
  button.dataset.state = ok ? 'copied' : 'failed';
  button.textContent = ok ? t('copied') : t('copyFailed');
  window.clearTimeout(resetTimers.get(button));
  resetTimers.set(
    button,
    window.setTimeout(() => {
      button.textContent = label;
      delete button.dataset.state;
    }, 1800),
  );
};

/**
 * Copy buttons: `[data-copy]` copies the code of its enclosing `.code` block,
 * or the text of the element referenced by `data-copy="#id"`.
 */
const setupCopyButtons = (): void => {
  document.addEventListener('click', async (event) => {
    const button = (event.target as Element | null)?.closest<HTMLElement>('[data-copy]');
    if (!button) return;
    const selector = button.dataset.copy;
    const source = selector
      ? document.querySelector(selector)
      : button.closest('.code')?.querySelector('code');
    if (!source) return;
    const ok = await copyText(source.textContent ?? '');
    if (!ok && source instanceof HTMLElement) {
      // Leave the text selected so the user can copy it manually.
      const range = document.createRange();
      range.selectNodeContents(source);
      const selection = getSelection();
      selection?.removeAllRanges();
      selection?.addRange(range);
    }
    flash(button, ok);
  });
};

const setupNavigation = (): void => {
  const header = document.querySelector<HTMLElement>('.site-header');
  const toggle = header?.querySelector<HTMLButtonElement>('.nav-toggle');
  if (!header || !toggle) return;
  const set = (open: boolean) => {
    toggle.setAttribute('aria-expanded', String(open));
    toggle.textContent = open ? t('close') : t('menu');
    header.toggleAttribute('data-open', open);
  };
  toggle.addEventListener('click', () => set(toggle.getAttribute('aria-expanded') !== 'true'));
  header.querySelector('.nav')?.addEventListener('click', (event) => {
    if ((event.target as Element).closest('a')) set(false);
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') set(false);
  });
};

/**
 * Scroll spy for in-page navigation (header `.nav` and docs `.docs-nav`): the
 * link(s) of the section being read get `aria-current="true"`.
 *
 * - Scroll: the current section is the last one whose top has crossed a line
 *   about a third of the way down the viewport, so unlinked content between two
 *   linked sections belongs to the earlier one and nothing is active above the
 *   first. At the very bottom of the page the last visible section wins, so
 *   short final sections can still become active.
 * - Click (and back/forward): the target is activated at once and stays pinned
 *   through the smooth scroll (no flashing of the sections passed on the way)
 *   and afterwards, until the user scrolls again: a short last section that
 *   cannot reach the top must not lose to the bottom-of-page rule. The end of
 *   the link's scroll is `scrollend`, or 150 ms without scroll events where
 *   that event is not supported.
 */
const setupScrollSpy = (): void => {
  const groups = new Map<HTMLElement, HTMLAnchorElement[]>();
  document
    .querySelectorAll<HTMLAnchorElement>('.nav a[href^="#"], .docs-nav a[href^="#"]')
    .forEach((link) => {
      const section = document.getElementById(decodeURIComponent(link.hash.slice(1)));
      if (!section) return;
      groups.set(section, [...(groups.get(section) ?? []), link]);
    });
  if (!groups.size) return;

  const sections = [...groups.keys()].sort((a, b) =>
    a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1,
  );
  const root = document.documentElement;
  let paddingTop = 0;
  let current: HTMLElement | null | undefined;
  let pinned: HTMLElement | null = null;
  let settled = false;
  let frame = 0;

  const render = (section: HTMLElement | null): void => {
    if (section === current) return;
    current = section;
    groups.forEach((links, owner) => {
      for (const link of links) {
        if (owner === section) link.setAttribute('aria-current', 'true');
        else link.removeAttribute('aria-current');
      }
    });
  };

  const atBottom = (): boolean => Math.ceil(scrollY + innerHeight) >= root.scrollHeight - 2;

  const measure = (): HTMLElement | null => {
    // A section scrolled to by a link sits at its `scroll-margin-top`; allow for rounding.
    const line = Math.max(paddingTop + 2, innerHeight * 0.35);
    const bottom = atBottom();
    let found: HTMLElement | null = null;
    for (const section of sections) {
      const top = section.getBoundingClientRect().top;
      if (top <= line || (bottom && top < innerHeight)) found = section;
    }
    return found;
  };

  /** Whether a link's scroll reached its section (or the page can't scroll any further). */
  const arrived = (section: HTMLElement, orBottom: boolean): boolean =>
    Math.abs(section.getBoundingClientRect().top - paddingTop) <= 2 || (orBottom && atBottom());

  const update = (): void => {
    frame = 0;
    render(pinned ?? measure());
  };
  const schedule = (): void => {
    if (!frame) frame = requestAnimationFrame(update);
  };

  // A pin lasts through the link's scroll; once that scroll ends it stays until
  // the user scrolls again, unless the scroll was cut short (e.g. by the wheel).
  const settle = (): void => {
    settled = true;
    if (pinned && !arrived(pinned, true)) {
      pinned = null;
      schedule();
    }
  };
  const hasScrollEnd = 'onscrollend' in window;
  let quiet = 0;
  const awaitSettle = (): void => {
    if (hasScrollEnd) return;
    window.clearTimeout(quiet);
    quiet = window.setTimeout(settle, 150);
  };
  const pin = (hash: string): void => {
    const section = document.getElementById(decodeURIComponent(hash.slice(1)));
    if (!section || !groups.has(section)) return;
    pinned = section;
    render(section);
    // Already in place: no scroll will follow.
    settled = arrived(section, false);
    if (!settled) awaitSettle();
  };
  // The offset below the sticky header is a scroll-margin on the content (see base.css).
  const readPadding = (): void => {
    paddingTop = parseFloat(getComputedStyle(sections[0]!).scrollMarginTop) || 0;
  };

  document.addEventListener('click', (event) => {
    if (event.defaultPrevented || event.button !== 0) return;
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = (event.target as Element | null)?.closest<HTMLAnchorElement>('a[href*="#"]');
    if (!link || link.origin + link.pathname !== location.origin + location.pathname) return;
    pin(link.hash);
  });
  addEventListener('hashchange', () => pin(location.hash));
  addEventListener(
    'scroll',
    () => {
      if (pinned && !settled) awaitSettle();
      else pinned = null;
      schedule();
    },
    { passive: true },
  );
  if (hasScrollEnd) addEventListener('scrollend', () => pinned && !settled && settle());
  addEventListener('resize', () => {
    readPadding();
    schedule();
  });

  // First measurement when the page is idle: run now (a module script executes
  // before the first paint) these reads would force the whole first layout early,
  // and right after the paint fonts and the parallax layers are still settling.
  afterFirstPaint(() =>
    idle(() => {
      readPadding();
      update();
    }),
  );
};

/**
 * Language switch: a disclosure button and a menu of links (URLs and the current
 * language are filled in at build time). Not a native <select>: browsers close
 * its popup on any page scroll, so it opened and closed at once when clicked
 * while a (smooth/inertial) scroll was still running. This menu lives in the
 * sticky header and ignores scrolling.
 *
 * Choosing a language remembers it (read back by the inline script the i18n
 * build plugin puts in every page's <head>) and opens the same page, at the same
 * section, in that language.
 */
const setupLanguage = (): void => {
  document.querySelectorAll<HTMLElement>('[data-lang-switch]').forEach((root) => {
    const button = root.querySelector<HTMLButtonElement>('button[aria-expanded]');
    const menu = root.querySelector<HTMLElement>('ul');
    if (!button || !menu) return;
    const links = [...menu.querySelectorAll<HTMLAnchorElement>('a[data-lang-link]')];
    const isOpen = (): boolean => button.getAttribute('aria-expanded') === 'true';
    const set = (open: boolean): void => {
      button.setAttribute('aria-expanded', String(open));
      menu.hidden = !open;
    };
    const focusLink = (index: number): void => {
      links[(index + links.length) % links.length]?.focus();
    };
    const currentIndex = (): number => Math.max(0, links.findIndex((link) => link.hasAttribute('aria-current')));

    button.addEventListener('click', () => set(!isOpen()));
    button.addEventListener('keydown', (event) => {
      if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
      event.preventDefault();
      set(true);
      focusLink(event.key === 'ArrowDown' ? currentIndex() : links.length - 1);
    });
    menu.addEventListener('keydown', (event) => {
      const index = links.indexOf(document.activeElement as HTMLAnchorElement);
      const moves: Record<string, number> = { ArrowDown: index + 1, ArrowUp: index - 1, Home: 0, End: links.length - 1 };
      const target = moves[event.key];
      if (target === undefined) return;
      event.preventDefault();
      focusLink(target);
    });
    root.addEventListener('keydown', (event) => {
      if (event.key !== 'Escape' || !isOpen()) return;
      // Close only this menu, not the mobile navigation around it.
      event.stopPropagation();
      set(false);
      button.focus();
    });
    // Outside clicks close it; so does focus moving elsewhere on the page. A null
    // relatedTarget is ignored: Safari does not focus links on click, so focus
    // leaves the button "to nowhere" right before a click on a menu link.
    document.addEventListener('pointerdown', (event) => {
      if (isOpen() && !root.contains(event.target as Node)) set(false);
    });
    root.addEventListener('focusout', (event) => {
      const next = event.relatedTarget as Node | null;
      if (next && !root.contains(next)) set(false);
    });
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') set(false);
    });

    for (const link of links) {
      link.addEventListener('click', (event) => {
        if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        try {
          localStorage.setItem(LANG_STORAGE_KEY, link.dataset.langLink ?? '');
        } catch {
          // Storage unavailable (private mode, blocked): still switch for this visit.
        }
        set(false);
        if (link.hasAttribute('aria-current')) button.focus();
        else location.assign(link.getAttribute('href') + location.hash);
      });
    }
  });
};

/** Paint the filled part of WebKit range tracks (Firefox uses ::-moz-range-progress). */
export const updateRangeFill = (input: HTMLInputElement): void => {
  const min = Number(input.min || 0);
  const max = Number(input.max || 100);
  input.style.setProperty('--fill', `${((Number(input.value) - min) / (max - min)) * 100}%`);
};

/** Run `task` once the next frame has been painted. */
const afterFirstPaint = (task: () => void): void => {
  requestAnimationFrame(() => setTimeout(task));
};

/** Run `task` when the main thread is idle (Safari has no requestIdleCallback). */
const idle = (task: () => void): void => {
  if ('requestIdleCallback' in window) requestIdleCallback(task, { timeout: 1000 });
  else setTimeout(task, 200);
};

/**
 * Runs DeadParallax after the first paint. The page preloads the real, built file
 * (`<link rel="preload" as="script" data-dp-library>`); started by a deferred
 * `<script>` it ran before the first paint, and its first reads (viewport height,
 * computed backgrounds) forced the page's whole first style and layout pass early.
 * The hero background looks the same before and after (see `.hero` in pages.css).
 */
const loadLibrary = (): void => {
  const link = document.querySelector<HTMLLinkElement>('link[data-dp-library]');
  if (!link) return;
  afterFirstPaint(() => {
    const script = document.createElement('script');
    script.src = link.href;
    document.head.append(script);
  });
};

export const setupCommon = (): void => {
  loadLibrary();
  setupAnalytics();
  setupNavigation();
  setupLanguage();
  setupScrollSpy();
  setupCopyButtons();
  document.querySelectorAll<HTMLInputElement>('input[type="range"]').forEach((input) => {
    updateRangeFill(input);
    input.addEventListener('input', () => updateRangeFill(input));
  });
};
