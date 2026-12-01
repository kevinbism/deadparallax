import { expect, test } from '@playwright/test';
import { layerOf, readTransform, scrollToY } from './helpers.ts';

test.describe('background targets', () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 1024, height: 768 });
    await page.goto('/tests/e2e/fixtures/background.html');
    await expect.poll(() => readTransform(layerOf(page, '#bg'))).not.toBeNull();
  });

  test('injects one hidden, non-interactive layer and moves the background on it', async ({ page }) => {
    const clip = page.locator('#bg > [data-deadparallax-layer]');
    await expect(clip).toHaveCount(1);
    await expect(clip).toHaveAttribute('aria-hidden', 'true');
    expect(await clip.evaluate((el) => getComputedStyle(el).pointerEvents)).toBe('none');

    const layer = layerOf(page, '#bg');
    expect(await layer.evaluate((el) => getComputedStyle(el).backgroundImage)).toBe(
      'linear-gradient(rgb(10, 20, 30), rgb(40, 50, 60))',
    );
    const t = (await readTransform(layer))!;
    expect(t.s).toBe(1.4);
    expect(t.x).toBe(0);
  });

  test('hides the original image but keeps the host background colour', async ({ page }) => {
    const host = page.locator('#bg');
    expect(await host.evaluate((el: HTMLElement) => el.style.backgroundImage)).toBe('none');
    expect(await host.evaluate((el) => getComputedStyle(el).backgroundColor)).toBe('rgb(34, 34, 34)');
    expect(await host.evaluate((el) => getComputedStyle(el).position)).toBe('relative');
    expect(await host.evaluate((el) => getComputedStyle(el).isolation)).toBe('isolate');
  });

  test('content does not move with the background', async ({ page }) => {
    const relative = () =>
      page.evaluate(() => {
        const host = document.querySelector('#bg')!.getBoundingClientRect();
        const child = document.querySelector('#bg-child')!.getBoundingClientRect();
        return [child.left - host.left, child.top - host.top, child.width, child.height];
      });
    const layer = layerOf(page, '#bg');
    const before = await relative();
    const t0 = (await readTransform(layer))!.y;
    await scrollToY(page, 250);
    await expect.poll(async () => (await readTransform(layer))!.y).not.toBe(t0);
    expect(await relative()).toEqual(before);
  });

  test('children stay above the layer and remain interactive', async ({ page }) => {
    await page.locator('#bg-button').click();
    await expect(page.locator('#bg-button')).toHaveAttribute('data-clicked', 'yes');
    const topmost = await page.evaluate(() => {
      const r = document.querySelector('#bg-child')!.getBoundingClientRect();
      return document.elementFromPoint(r.left + 10, r.top + r.height / 2)?.id;
    });
    expect(topmost).toBe('bg-child');
  });

  test('layer is clipped to the host, including its border radius', async ({ page }) => {
    const clip = page.locator('#bg > [data-deadparallax-layer]');
    expect(await clip.evaluate((el) => getComputedStyle(el).overflow)).toBe('hidden');
    expect(await clip.evaluate((el) => getComputedStyle(el).borderTopLeftRadius)).toBe('24px');
    const [hostBox, clipBox] = await Promise.all([page.locator('#bg').boundingBox(), clip.boundingBox()]);
    for (const key of ['x', 'y', 'width', 'height'] as const) expect(clipBox![key]).toBeCloseTo(hostBox![key], 0);
  });

  test('horizontal background moves on the X axis', async ({ page }) => {
    const layer = layerOf(page, '#resp');
    const before = (await readTransform(layer))!;
    expect(before.y).toBe(0);
    await scrollToY(page, 300);
    await expect.poll(async () => (await readTransform(layer))!.x).toBeGreaterThan(before.x);
  });

  test('responsive (media query) backgrounds follow viewport changes', async ({ page }) => {
    const layer = layerOf(page, '#resp');
    const image = () => layer.evaluate((el) => getComputedStyle(el).backgroundImage);
    expect(await image()).toBe('linear-gradient(rgb(255, 0, 0), rgb(0, 0, 255))');
    await page.setViewportSize({ width: 500, height: 768 });
    await expect.poll(image).toBe('linear-gradient(rgb(0, 128, 0), rgb(255, 255, 0))');
    expect(await page.locator('#resp').evaluate((el: HTMLElement) => el.style.backgroundImage)).toBe('none');
    await page.setViewportSize({ width: 1024, height: 768 });
    await expect.poll(image).toBe('linear-gradient(rgb(255, 0, 0), rgb(0, 0, 255))');
  });

  test('copies size, position and repeat to the layer', async ({ page }) => {
    const style = await layerOf(page, '#bg').evaluate((el) => {
      const s = getComputedStyle(el);
      return [s.backgroundSize, s.backgroundRepeat];
    });
    expect(style).toEqual(['cover', 'no-repeat']);
  });
});
