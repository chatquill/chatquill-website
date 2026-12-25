import { test, expect, type Page } from '@playwright/test';

/** Scrolls every lazy picture into view and returns the addresses of those that did not load. */
async function brokenPictures(page: Page): Promise<string[]> {
  for (const img of await page.locator('img').all()) {
    await img.scrollIntoViewIfNeeded();
    await expect.poll(() => img.evaluate((el: HTMLImageElement) => el.complete)).toBe(true);
  }
  return page.locator('img').evaluateAll((els) =>
    (els as HTMLImageElement[]).filter((el) => el.naturalWidth === 0).map((el) => el.src),
  );
}

test.describe('The Cartographer of Mauritius page', () => {
  test('has its own title and none of the blog around it', async ({ page }) => {
    await page.goto('/cartographer');
    await expect(page).toHaveTitle('The Cartographer of Mauritius');
    await expect(page.locator('h1')).toContainText('The Cartographer');
    await expect(page.locator('nav')).toHaveCount(1);
    await expect(page.getByRole('navigation', { name: 'Sections' })).toBeVisible();
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', 'https://chatquill.dev/cartographer');
  });

  test('loads nothing from other sites and has no broken pictures', async ({ page, baseURL }) => {
    const outside: string[] = [];
    page.on('request', (r) => {
      if (/^https?:/.test(r.url()) && !r.url().startsWith(baseURL!)) outside.push(r.url());
    });
    await page.goto('/cartographer');
    expect(await brokenPictures(page)).toEqual([]);
    expect(outside).toEqual([]);
  });

  test('does not scroll sideways on a phone', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 800 });
    await page.goto('/cartographer');
    const tooWide = await page.locator('h1, h2, p, img, video, a, li, footer').evaluateAll((els) =>
      els.filter((el) => el.getBoundingClientRect().right > innerWidth + 1).map((el) => el.outerHTML.slice(0, 80)),
    );
    expect(tooWide).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
  });

  test('loads the teaser only when it is asked for, and plays it with sound', async ({ page }) => {
    const videoRequests: string[] = [];
    page.on('request', (r) => {
      if (r.url().endsWith('.mp4')) videoRequests.push(r.url());
    });
    await page.goto('/cartographer');
    const play = page.getByRole('button', { name: 'Play the teaser' });
    const video = page.locator('#teaser video');
    await play.scrollIntoViewIfNeeded();
    await expect(video).toHaveJSProperty('paused', true);
    expect(videoRequests).toEqual([]);

    await play.focus();
    await page.keyboard.press('Enter');

    await expect(play).toBeHidden();
    await expect(video).toHaveJSProperty('controls', true);
    await expect(video).toHaveJSProperty('paused', false);
    await expect(video).toHaveJSProperty('muted', false);
    expect(videoRequests.length).toBeGreaterThan(0);
    await expect(page.locator('#teaser [role="status"]')).toBeHidden();
  });

  test('says that the teaser is loading, and says so when it cannot be loaded', async ({ page }) => {
    let fail = () => {};
    const held = new Promise<void>((resolve) => { fail = resolve; });
    await page.route('**/*.mp4', async (route) => {
      await held;
      await route.abort();
    });
    await page.goto('/cartographer');
    await page.getByRole('button', { name: 'Play the teaser' }).click();
    const note = page.locator('#teaser [role="status"]');
    await expect(note).toHaveText('Loading the teaser…');
    fail();
    await expect(note).toHaveText('The teaser could not be loaded. Please try again later.');
  });

  test('does not call the teaser broken on a phone, where the large file is skipped', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/cartographer');
    await page.locator('#teaser').scrollIntoViewIfNeeded();
    await page.waitForTimeout(500);
    await expect(page.locator('#teaser [role="status"]')).toHaveText('The teaser. One minute, with music.');
  });

  test('keeps the play button in front of a video that the browser lifts over its neighbours', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/cartographer');
    const play = page.getByRole('button', { name: 'Play the teaser' });
    await expect(play).toBeVisible();
    // Safari gives the video a layer of its own; no z-index is needed for that, a transform does the same here
    await page.locator('#teaser video').evaluate((video: HTMLVideoElement) => { video.style.transform = 'translateZ(0)'; });
    await play.click({ trial: true, timeout: 5000 });
  });

  test('moves nothing by itself with reduced motion', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/cartographer');
    expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
    expect(await page.evaluate(() => getComputedStyle(document.documentElement).scrollBehavior)).toBe('auto');
    await expect(page.locator('#teaser video')).toHaveJSProperty('paused', true);
  });

  test('shows no follow link while none is set', async ({ page }) => {
    await page.goto('/cartographer');
    await expect(page.getByRole('heading', { name: 'The game is in the making.' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Follow the game' })).toHaveCount(0);
  });

  test('leads to the map from the first screen', async ({ page }) => {
    await page.goto('/cartographer');
    await page.getByRole('link', { name: 'Try the map' }).click();
    await expect(page.getByRole('button', { name: 'Walk for me' })).toBeInViewport();
    // The whole sheet is in view, with the walker on it, not only blank paper
    await expect(page.locator('#map canvas')).toBeInViewport({ ratio: 0.98 });
  });

  for (const width of [375, 1440]) {
    test(`leads to every section from the bar at ${width} pixels, and marks it`, async ({ page }) => {
      await page.setViewportSize({ width, height: 800 });
      await page.goto('/cartographer');
      const links = page.getByRole('navigation', { name: 'Sections' }).getByRole('link');
      const targets = await links.evaluateAll((els) => (els as HTMLAnchorElement[]).map((el) => el.hash));
      expect(targets.length).toBeGreaterThan(0);
      for (const [i, target] of targets.entries()) {
        await links.nth(i).click();
        await expect(links.nth(i)).toHaveAttribute('aria-current', 'true');
        // Its top stands right under the bar, never behind it
        await expect.poll(() => page.locator(target).evaluate((el) => Math.round(el.getBoundingClientRect().top))).toBeGreaterThanOrEqual(45);
        await expect(links.nth(i)).toBeInViewport();
      }
    });
  }

  test('lets a visitor discover the map by click, by key and by itself', async ({ page }) => {
    // High enough to show the sheet uncut, so that a place on it is a place on the map
    await page.setViewportSize({ width: 1280, height: 1000 });
    await page.goto('/cartographer');
    const map = page.locator('#map canvas');
    const note = page.locator('#map [role="status"]');
    await map.scrollIntoViewIfNeeded();
    await expect(page.getByRole('button', { name: 'Walk for me' })).toBeVisible();
    await expect(note).toHaveText('Click or tap the paper, and you walk there.');

    await map.focus();
    for (let i = 0; i < 8; i++) {
      await page.keyboard.press('ArrowLeft');
      await page.waitForTimeout(300);
    }
    await expect(note).toHaveText('The Ebony Forest is on your map: 2 of 8 regions.');

    await page.getByRole('button', { name: 'Start again' }).click();
    await expect(note).toHaveText('Click or tap the paper, and you walk there.');
    const box = (await map.boundingBox())!;
    await map.click({ position: { x: box.width * 0.592, y: box.height * 0.72 } });
    await expect(note).toHaveText('The Ebony Forest is on your map: 2 of 8 regions.');
  });

  test('draws the whole map at once with reduced motion', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/cartographer');
    await page.locator('#map canvas').scrollIntoViewIfNeeded();
    await page.getByRole('button', { name: 'Walk for me' }).click();
    await expect(page.locator('#map [role="status"]')).toHaveText('All of Grand Port is on your map.');
  });

  test('says so when the map cannot be loaded', async ({ page }) => {
    await page.route('**/map-grand-port.json', (route) => route.abort());
    await page.goto('/cartographer');
    await page.locator('#map canvas').scrollIntoViewIfNeeded();
    await expect(page.locator('#map [role="status"]')).toHaveText('The map could not be loaded. Please try again later.');
    await expect(page.getByRole('button', { name: 'Walk for me' })).toBeHidden();
  });
});
