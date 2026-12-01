import './styles/site.css';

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
  button.textContent = ok ? 'Copied' : 'Press Ctrl+C';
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
    toggle.textContent = open ? 'Close' : 'Menu';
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

/** Paint the filled part of WebKit range tracks (Firefox uses ::-moz-range-progress). */
export const updateRangeFill = (input: HTMLInputElement): void => {
  const min = Number(input.min || 0);
  const max = Number(input.max || 100);
  input.style.setProperty('--fill', `${((Number(input.value) - min) / (max - min)) * 100}%`);
};

export const setupCommon = (): void => {
  setupNavigation();
  setupCopyButtons();
  document.querySelectorAll<HTMLInputElement>('input[type="range"]').forEach((input) => {
    updateRangeFill(input);
    input.addEventListener('input', () => updateRangeFill(input));
  });
};
