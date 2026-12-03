import { expect, test } from '@playwright/test';
import { expectedImageOffset, readTransform, scrollToY } from './helpers.ts';

test.describe('image targets', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/tests/e2e/fixtures/images.html');
    await expect.poll(() => readTransform(page.locator('#v'))).not.toBeNull();
  });

  test('vertical image moves on the Y axis with the configured scale', async ({ page }) => {
    const v = page.locator('#v');
    const t = (await readTransform(v))!;
    expect(t.s).toBe(1.5);
    expect(t.x).toBe(0);
    // Within ±(scale − 1) · height / 2 so the edges are never revealed.
    expect(Math.abs(t.y)).toBeLessThanOrEqual((0.5 * 300) / 2 + 0.01);
  });

  test('offset matches the documented geometry exactly', async ({ page }) => {
    for (const y of [0, 150, 400]) {
      await scrollToY(page, y);
      const v = page.locator('#v');
      await expect.poll(async () => Math.abs((await readTransform(v))!.y - (await expectedImageOffset(v, 1.5, false)))).toBeLessThan(0.6);
      const h = page.locator('#h');
      await expect.poll(async () => Math.abs((await readTransform(h))!.x - (await expectedImageOffset(h, 1.4, true)))).toBeLessThan(0.6);
    }
  });

  test('image travels up relative to its container while the page scrolls down', async ({ page }) => {
    const v = page.locator('#v');
    const before = (await readTransform(v))!.y;
    await scrollToY(page, 200);
    await expect.poll(async () => (await readTransform(v))!.y).toBeLessThan(before);
  });

  test('horizontal image moves on the X axis only, driven by vertical scroll', async ({ page }) => {
    const h = page.locator('#h');
    const before = (await readTransform(h))!;
    expect(before.y).toBe(0);
    expect(before.s).toBe(1.4);
    await scrollToY(page, 300);
    await expect.poll(async () => (await readTransform(h))!.x).toBeGreaterThan(before.x);
    expect((await readTransform(h))!.y).toBe(0);
    // No horizontal page scrolling is introduced.
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  });

  for (const [id, title] of [
    ['invalid', 'invalid attributes fall back to the defaults'],
    ['missing', 'missing attributes use the defaults'],
  ] as const) {
    test(title, async ({ page }) => {
      const el = page.locator(`#${id}`);
      await el.scrollIntoViewIfNeeded();
      await expect.poll(() => readTransform(el)).not.toBeNull();
      // Vertical (x stays 0), scale 1.4, delay 0 (exactly on target, see geometry test).
      const t = (await readTransform(el))!;
      expect(t.s).toBe(1.4);
      expect(t.x).toBe(0);
      await expect.poll(async () => Math.abs((await readTransform(el))!.y - (await expectedImageOffset(el, 1.4, false)))).toBeLessThan(0.6);
    });
  }

  test('every element on the page is initialised independently', async ({ page }) => {
    await scrollToY(page, 600);
    const v = (await readTransform(page.locator('#v')))!;
    const h = (await readTransform(page.locator('#h')))!;
    expect(v.s).toBe(1.5);
    expect(h.s).toBe(1.4);
    expect(v.y).not.toBe(0);
    expect(h.x).not.toBe(0);
  });

  test('the layout of the page is not changed', async ({ page }) => {
    const box = await page.locator('#box-v').boundingBox();
    expect(box?.height).toBe(300);
    const img = await page.locator('#v').evaluate((el: HTMLElement) => [el.offsetWidth, el.offsetHeight]);
    expect(img[1]).toBe(300);
  });

  test('resizing the viewport recomputes the offsets', async ({ page }) => {
    await scrollToY(page, 300);
    const size = page.viewportSize()!;
    await page.setViewportSize({ width: Math.round(size.width * 0.6), height: size.height });
    const h = page.locator('#h');
    await expect
      .poll(async () => Math.abs((await readTransform(h))!.x - (await expectedImageOffset(h, 1.4, true))))
      .toBeLessThan(0.6);
  });

  test('attribute changes are applied live', async ({ page }) => {
    const v = page.locator('#v');
    await v.evaluate((el) => el.setAttribute('data-dp-scale', '2'));
    await expect.poll(async () => (await readTransform(v))!.s).toBe(2);
    await v.evaluate((el) => el.setAttribute('data-dp-orientation', 'horizontal'));
    await expect.poll(async () => (await readTransform(v))!.y).toBe(0);
    await scrollToY(page, 100);
    await expect.poll(async () => (await readTransform(v))!.x).not.toBe(0);
  });
});
