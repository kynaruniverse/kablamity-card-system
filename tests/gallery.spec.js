const { test, expect } = require('@playwright/test');

async function openGallery(page) {
  await page.getByRole('button', { name: 'Deck gallery' }).click();
  await expect(page.locator('.studio-gallery-modal')).toBeVisible();
}

async function cardState(page) {
  return page.evaluate(() => S.cards.map((card) => ({
    name: card.name,
    no: card.no,
    texture: card.texture || '',
    img: !!card.img,
    effect: card.effect || ''
  })));
}

async function selectGalleryCard(page, index) {
  const checkbox = page.locator(`input[data-gallery-select="${index}"]`);
  await expect(checkbox).toBeVisible();
  await checkbox.check();
}

test.describe('gallery management toolbar', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.evaluate(() => localStorage.clear());
    await page.reload();
  });

  test('search, filter, sort, select visible, and clear selection work together', async ({ page }) => {
    await openGallery(page);

    await page.locator('#studio-search').fill('Lucia');
    await expect(page.locator('#studio-gallery-grid .studio-card-item')).toHaveCount(2);
    await page.locator('[data-gallery-bulk="select-all"]').click();
    await expect(page.locator('input[type="checkbox"]:checked')).toHaveCount(2);

    await page.locator('[data-gallery-bulk="clear"]').click();
    await expect(page.locator('input[type="checkbox"]:checked')).toHaveCount(0);

    await page.locator('#studio-search').fill('');
    await page.locator('#studio-sort').selectOption('name');
    const names = await page.locator('.studio-card-item .studio-thumb strong').allTextContents();
    expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b)));
  });

  test('bulk texture applies only to selected cards and preserves artwork separation', async ({ page }) => {
    await openGallery(page);
    await selectGalleryCard(page, 0);
    await selectGalleryCard(page, 1);
    await page.locator('[data-gallery-bulk="texture"]').click();

    const state = await cardState(page);
    expect(state[0].texture).toBe('holo-rainbow');
    expect(state[1].texture).toBe('holo-rainbow');
    expect(state.slice(2).every((card) => card.texture === '')).toBeTruthy();
    expect(state[0].img).toBeFalsy();
  });

  test('bulk duplicate and delete restore the original card count', async ({ page }) => {
    await openGallery(page);
    const originalCount = await page.locator('.studio-card-item').count();

    await selectGalleryCard(page, 0);
    await selectGalleryCard(page, 1);
    await page.locator('[data-gallery-bulk="duplicate"]').click();
    await expect(page.locator('.studio-card-item')).toHaveCount(originalCount + 2);

    await selectGalleryCard(page, 0);
    await selectGalleryCard(page, 1);
    await page.locator('[data-gallery-bulk="delete"]').click();
    await expect(page.locator('.studio-card-item')).toHaveCount(originalCount);
  });

  test('bulk delete refuses to remove the entire set', async ({ page }) => {
    await openGallery(page);
    await page.locator('[data-gallery-bulk="select-all"]').click();
    await page.locator('[data-gallery-bulk="delete"]').click();

    await expect(page.locator('.studio-card-item')).toHaveCount(17);
    await expect(page.locator('[data-studio-status]').first()).toContainText('Keep at least one card');
  });

  test('dragging the first visible card into the middle changes the real set order', async ({ page }) => {
    await openGallery(page);
    const before = await cardState(page);
    const source = page.locator('[data-card-index="0"]');
    const target = page.locator('[data-card-index="3"]');
    await source.dragTo(target);

    const after = await cardState(page);
    expect(after.map((card) => card.name)).toEqual([
      before[1].name,
      before[2].name,
      before[0].name,
      before[3].name,
      ...before.slice(4).map((card) => card.name)
    ]);
  });

  test('dragging a card onto itself does not change order', async ({ page }) => {
    await openGallery(page);
    const before = await cardState(page);
    await page.locator('[data-card-index="2"]').dragTo(page.locator('[data-card-index="2"]'));
    expect(await cardState(page)).toEqual(before);
  });

  test('individual up, down, duplicate, and delete controls keep a valid active card', async ({ page }) => {
    await openGallery(page);
    const originalCount = await page.locator('.studio-card-item').count();

    await page.locator('[data-card-index="2"] [data-gallery-action="up"]').click();
    await expect(page.locator('.studio-card-item')).toHaveCount(originalCount);
    await page.locator('[data-card-index="1"] [data-gallery-action="down"]').click();
    await expect(page.locator('.studio-card-item')).toHaveCount(originalCount);

    await page.locator('[data-card-index="1"] [data-gallery-action="duplicate"]').click();
    await expect(page.locator('.studio-card-item')).toHaveCount(originalCount + 1);
    await page.locator('[data-card-index="1"] [data-gallery-action="delete"]').click();
    await expect(page.locator('.studio-card-item')).toHaveCount(originalCount);

    const activeIndex = await page.evaluate(() => S.sel);
    const total = await page.evaluate(() => S.cards.length);
    expect(activeIndex).toBeGreaterThanOrEqual(0);
    expect(activeIndex).toBeLessThan(total);
  });

  test('gallery changes persist after reload', async ({ page }) => {
    await openGallery(page);
    await selectGalleryCard(page, 0);
    await page.locator('[data-gallery-bulk="texture"]').click();
    await page.locator('[data-card-index="1"]').dragTo(page.locator('[data-card-index="3"]'));

    const expected = await cardState(page);
    await page.reload();
    expect(await cardState(page)).toEqual(expected);
  });

  test('project save creates a portable project file', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.reload();
    await page.getByRole('button', { name: 'More' }).click();
    const downloadPromise = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Export center' }).click();
    await page.getByRole('button', { name: /Project file/ }).click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toMatch(/\.kblset\.json$/);
  });

  test('invalid artwork upload fails safely without replacing the existing card art', async ({ page }) => {
    const before = await cardState(page);
    await page.locator('#f_img').first().setInputFiles({
      name: 'corrupt-artwork.png',
      mimeType: 'image/png',
      buffer: Buffer.from('this is not a valid image file')
    });

    await expect(page.locator('#msg')).toContainText("isn't a readable image");
    const after = await cardState(page);
    expect(after[0].img).toBe(before[0].img);
  });

  test('large card sets remain manageable for bulk selection and texture application', async ({ page }) => {
    await page.evaluate(() => {
      const template = JSON.parse(JSON.stringify(S.cards[0]));
      S.cards = Array.from({ length: 80 }, (_, index) => ({
        ...JSON.parse(JSON.stringify(template)),
        no: String(index + 1).padStart(3, '0'),
        name: `Load Test Card ${index + 1}`
      }));
      S.total = S.cards.length;
      S.sel = 0;
      localStorage.setItem('kbl_v4', JSON.stringify(S));
      renderAll();
    });

    await openGallery(page);
    await expect(page.locator('.studio-card-item')).toHaveCount(80);
    await page.locator('[data-gallery-bulk="select-all"]').click();
    await expect(page.locator('input[type="checkbox"]:checked')).toHaveCount(80);
    await page.locator('[data-gallery-bulk="texture"]').click();

    const texturedCount = await page.evaluate(() => S.cards.filter((card) => card.texture === 'holo-rainbow').length);
    expect(texturedCount).toBe(80);
  });

  test('large portable project files download with all cards and artwork payloads intact', async ({ page }) => {
    await page.evaluate(() => {
      const template = JSON.parse(JSON.stringify(S.cards[0]));
      const imagePayload = 'data:image/jpeg;base64,' + 'A'.repeat(80_000);
      S.cards = Array.from({ length: 45 }, (_, index) => ({
        ...JSON.parse(JSON.stringify(template)),
        no: `L${String(index + 1).padStart(3, '0')}`,
        name: `Large Project Card ${index + 1}`,
        img: imagePayload,
        art: 'Draft'
      }));
      S.total = S.cards.length;
      S.sel = 0;
      localStorage.setItem('kbl_v4', JSON.stringify(S));
      renderAll();
    });

    await page.setViewportSize({ width: 390, height: 844 });
    await page.getByRole('button', { name: 'More' }).click();
    await page.getByRole('button', { name: 'Export center' }).click();
    const downloadPromise = page.waitForEvent('download');
    await page.getByRole('button', { name: /Project file/ }).click();
    const download = await downloadPromise;
    const filePath = await download.path();
    const fs = require('fs');
    const contents = fs.readFileSync(filePath, 'utf8');
    const project = JSON.parse(contents);
    expect(project.cards).toHaveLength(45);
    expect(project.cards.every((card) => card.img && card.img.length > 80_000)).toBeTruthy();
    expect(contents.length).toBeGreaterThan(3_000_000);
  });
});
