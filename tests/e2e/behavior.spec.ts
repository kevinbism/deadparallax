import { expect, test } from '@playwright/test';
import { counters, instrument, layerOf, readTransform, scrollToY, sleep } from './helpers.ts';

test.describe('initialisation', () => {
  test('a page without .deadparallax elements gets no listeners, observers or frames', async ({ page }) => {
    await instrument(page);
    await page.goto('/tests/e2e/fixtures/empty.html');
    await page.waitForLoadState('load');
    await page.evaluate(() => window.scrollTo(0, 500));
    await sleep(page, 300);
    expect(await counters(page)).toEqual({ raf: 0, listeners: 0, observers: 0 });
  });

  test('nothing is added to the global scope', async ({ page }) => {
    await page.addInitScript(() => {
      (window as unknown as { __keys: string[] }).__keys = Object.getOwnPropertyNames(window);
    });
    await page.goto('/tests/e2e/fixtures/images.html');
    await expect.poll(() => readTransform(page.locator('#v'))).not.toBeNull();
    const added = await page.evaluate(() => {
      const before = new Set((window as unknown as { __keys: string[] }).__keys);
      return Object.getOwnPropertyNames(window).filter((key) => !before.has(key) && key !== '__keys');
    });
    expect(added).toEqual([]);
  });

  for (const fixture of ['head', 'end'] as const) {
    test(`works when loaded ${fixture === 'head' ? 'blocking in <head>' : 'at the end of <body>'}`, async ({ page }) => {
      await page.goto(`/tests/e2e/fixtures/${fixture}.html`);
      await expect.poll(() => readTransform(page.locator('#a'))).not.toBeNull();
      await expect.poll(() => readTransform(layerOf(page, '#b'))).not.toBeNull();
    });
  }

  test('works with many mixed elements at once', async ({ page }) => {
    await page.goto('/tests/e2e/fixtures/many.html');
    await expect(page.locator('.deadparallax')).toHaveCount(30);
    // Every element gets its own transform once it comes near the viewport.
    // Runs in a single page call: 30 × (scroll + poll) round trips are too slow in WebKit.
    const missing = await page.evaluate(async () => {
      const failed: string[] = [];
      for (const el of document.querySelectorAll<HTMLElement>('.deadparallax')) {
        const moving = el.tagName === 'IMG' ? el : el.querySelector<HTMLElement>('[data-deadparallax-layer] > div');
        el.scrollIntoView({ block: 'center', behavior: 'instant' });
        const deadline = performance.now() + 3000;
        while (!moving?.style.transform && performance.now() < deadline) {
          await new Promise((resolve) => setTimeout(resolve, 20));
        }
        if (!moving?.style.transform.includes('scale')) failed.push(el.id);
      }
      return failed;
    });
    expect(missing).toEqual([]);
  });
});

test.describe('scheduling', () => {
  test('stops requesting animation frames once everything has settled', async ({ page }) => {
    await instrument(page);
    await page.goto('/tests/e2e/fixtures/delay.html');
    await expect.poll(() => readTransform(page.locator('#smooth'))).not.toBeNull();

    const start = (await counters(page)).raf;
    for (let y = 20; y <= 300; y += 20) {
      await page.evaluate((top) => window.scrollTo(0, top), y);
      await sleep(page, 16);
    }
    await sleep(page, 200);
    const during = (await counters(page)).raf;
    expect(during).toBeGreaterThan(start);

    // delay = 0.6 s → everything is settled well within 1 s.
    await sleep(page, 1000);
    const settled = (await counters(page)).raf;
    await sleep(page, 600);
    expect((await counters(page)).raf).toBe(settled);
  });

  test('delay smooths the motion and lands on the target', async ({ page }) => {
    await page.goto('/tests/e2e/fixtures/delay.html');
    const img = page.locator('#smooth');
    await expect.poll(() => readTransform(img)).not.toBeNull();
    const start = (await readTransform(img))!.y;

    // Sample the position every 20 ms while it catches up with a single scroll jump.
    const samples = await page.evaluate(async () => {
      const el = document.querySelector<HTMLElement>('#smooth')!;
      const read = () => Number(/translate3d\([^,]+,\s*(-?[\d.]+)px/.exec(el.style.transform)?.[1] ?? NaN);
      window.scrollTo(0, 250);
      const values: number[] = [];
      for (let i = 0; i < 60; i++) {
        await new Promise((resolve) => setTimeout(resolve, 20));
        values.push(read());
      }
      return values;
    });
    const end = samples[samples.length - 1]!;
    // Vertical images move against the scroll: scrolling down lowers translateY.
    expect(end).toBeLessThan(start);
    // The element glides: several distinct intermediate positions, never overshooting.
    const intermediate = new Set(samples.filter((v) => v < start && v > end));
    expect(intermediate.size).toBeGreaterThanOrEqual(3);
    expect(Math.min(...samples)).toBeGreaterThanOrEqual(end);
    // Once settled, more waiting changes nothing.
    await sleep(page, 300);
    expect((await readTransform(img))!.y).toBe(end);
  });

  test('elements outside the viewport are not updated and carry no will-change', async ({ page }) => {
    await page.goto('/tests/e2e/fixtures/images.html');
    const far = page.locator('#far');
    await expect.poll(() => readTransform(page.locator('#v'))).not.toBeNull();
    await scrollToY(page, 200);
    expect(await far.evaluate((el: HTMLElement) => el.style.willChange)).toBe('');
    expect(await readTransform(far)).toBeNull();

    await far.scrollIntoViewIfNeeded();
    await expect.poll(() => far.evaluate((el: HTMLElement) => el.style.willChange)).toBe('transform');
    await expect.poll(() => readTransform(far)).not.toBeNull();

    // Leaving the viewport removes the hint again.
    await scrollToY(page, 0);
    await expect.poll(() => far.evaluate((el: HTMLElement) => el.style.willChange)).toBe('');
  });

  test('scrolling inside nested scroll containers is picked up', async ({ page }) => {
    await page.goto('/tests/e2e/fixtures/nested.html');
    const img = page.locator('#n');
    await expect.poll(() => readTransform(img)).not.toBeNull();
    const before = (await readTransform(img))!.y;
    await page.locator('#scroller').evaluate((el) => el.scrollTo(0, 300));
    await expect.poll(async () => (await readTransform(img))!.y).toBeLessThan(before);
  });
});

test.describe('reduced motion', () => {
  test('no transforms are applied when the user prefers reduced motion', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/tests/e2e/fixtures/images.html');
    await page.waitForLoadState('load');
    await scrollToY(page, 300);
    await sleep(page, 100);
    expect(await readTransform(page.locator('#v'))).toBeNull();
    expect(await readTransform(page.locator('#h'))).toBeNull();
    expect(await page.locator('#v').evaluate((el: HTMLElement) => el.style.willChange)).toBe('');
  });

  test('background layers stay static at natural size', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/tests/e2e/fixtures/background.html');
    await page.waitForLoadState('load');
    await scrollToY(page, 200);
    const layer = layerOf(page, '#bg');
    await expect(layer).toHaveCount(1);
    expect(await readTransform(layer)).toBeNull();
    // The background is still visible (on the layer).
    expect(await layer.evaluate((el) => getComputedStyle(el).backgroundImage)).toContain('linear-gradient');
  });

  test('reacts live when the preference changes', async ({ page }) => {
    await page.goto('/tests/e2e/fixtures/images.html');
    const v = page.locator('#v');
    await expect.poll(() => readTransform(v)).not.toBeNull();
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await expect.poll(() => readTransform(v)).toBeNull();
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await expect.poll(() => readTransform(v)).not.toBeNull();
  });
});
