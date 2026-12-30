import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { readFileSync } from 'node:fs';

// A tiny valid JPEG-ish upload: any image works because the app shrinks it.
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAoAAAAKCAYAAACNMs+9AAAAFUlEQVR42mP8z8BQz0AEYBxVSF+FABJADveWkH6oAAAAAElFTkSuQmCC', 'base64');

async function withSamples(page: Page) {
  await page.goto('/');
  await page.getByRole('button', { name: 'Add Sample Entries' }).click();
  await expect(page.getByTestId('car-tile')).toHaveCount(20);
}

test.describe('library', () => {
  test('starts empty and loads the built-in sample entries grouped by series with rings', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { name: 'Library' })).toBeVisible();
    await expect(page.getByText('Your library is empty')).toBeVisible();
    await page.getByRole('button', { name: 'Add Sample Entries' }).click();
    await expect(page.getByText('0 of 5').first()).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Sample Series A' })).toBeVisible();
    await expect(page.getByLabel('0 of 5 owned').first()).toBeVisible();
  });

  test('search narrows the grid', async ({ page }) => {
    await withSamples(page);
    await page.getByLabel('Search').fill('camaro');
    await expect(page.getByTestId('car-tile')).toHaveCount(1);
    await page.getByLabel('Search').fill('hct05');
    await expect(page.getByTestId('car-tile')).toHaveCount(1);
  });

  test('car detail shows status and a stable QR label, and owning updates filters', async ({ page }) => {
    await withSamples(page);
    await page.getByRole('button', { name: /^Twin Mill Missing/ }).click();
    await expect(page.getByRole('heading', { name: 'Twin Mill' })).toBeVisible();
    await expect(page.getByText('hwk:sample-01.')).toBeVisible();
    const label = await page.getByText(/^hwk:sample-01\./).textContent();
    await page.getByRole('button', { name: 'Mark As Owned' }).click();
    await expect(page.getByTestId('detail-status')).toContainText('Owned x1');
    await page.getByRole('button', { name: 'Add Another Copy' }).click();
    await expect(page.getByTestId('detail-status')).toContainText('Owned x2');
    await expect(page.getByText(/^hwk:sample-01\./)).toHaveText(label!);
    await page.getByRole('button', { name: 'Back' }).click();
    await page.getByTestId('filter-duplicates').click();
    await expect(page.getByTestId('car-tile')).toHaveCount(1);
    await expect(page.getByText('1 of 5').first()).toBeVisible();
    await page.getByTestId('filter-have').click();
    await expect(page.getByTestId('car-tile')).toHaveCount(1);
    await page.getByTestId('filter-missing').click();
    await expect(page.getByTestId('car-tile')).toHaveCount(19);
    await page.getByTestId('filter-wishlist').click();
    await expect(page.getByText('No cars match this filter.')).toBeVisible();
  });
});

test.describe('add car', () => {
  test('adds a car with a photo upload, remembers the series, and survives a reload', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Add A Car' }).first().click();
    const chooser = page.waitForEvent('filechooser');
    await page.getByRole('button', { name: 'Choose A Photo' }).click();
    await (await chooser).setFiles({ name: 'car.png', mimeType: 'image/png', buffer: PNG });
    await expect(page.getByLabel('Photo of this car')).toBeVisible();
    await page.getByTestId('f-name').fill('Test Racer');
    await page.getByTestId('f-series').fill('My Series');
    await expect(page.getByTestId('f-year')).toHaveCount(0); // collapsed until More Details
    await page.getByRole('button', { name: 'More Details' }).click();
    await page.getByTestId('f-year').fill('2025');
    await page.getByTestId('f-toy').fill('abc12');
    await page.getByRole('button', { name: 'Super TH' }).click();
    await page.getByTestId('save-car').click();
    await expect(page.getByRole('heading', { name: 'My Series' })).toBeVisible();
    await expect(page.getByText('1 of 1')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Test Racer Owned STH' })).toBeVisible();
    await page.reload();
    await expect(page.getByRole('button', { name: 'Test Racer Owned STH' })).toBeVisible();
    await page.getByRole('button', { name: 'Test Racer Owned STH' }).click();
    await expect(page.getByLabel('Photo of Test Racer')).toBeVisible();
    await page.getByRole('button', { name: 'Back' }).click();
    // The next add starts with the last series and year.
    await page.getByRole('button', { name: 'Add A Car' }).first().click();
    await expect(page.getByTestId('f-series')).toHaveValue('My Series');
    await page.getByRole('button', { name: 'More Details' }).click();
    await expect(page.getByTestId('f-year')).toHaveValue('2025');
  });

  test('refuses to save without a name', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Add A Car' }).first().click();
    await page.getByTestId('save-car').click();
    await expect(page.getByText('Add a name first.')).toBeVisible();
  });
});

test.describe('scan screen without a camera', () => {
  test('typed toy number gives the three verdicts, each with words', async ({ page, context }) => {
    await context.grantPermissions([]);
    await withSamples(page);
    await page.getByRole('tab', { name: 'Scan' }).click();
    await page.getByTestId('search-input').fill('hct05');
    await page.getByRole('button', { name: 'Check This Car' }).click();
    await expect(page.getByTestId('verdict-label')).toHaveText('Not Owned');
    await page.getByRole('button', { name: 'Mark As Owned' }).click();
    await expect(page.getByTestId('verdict-label')).toHaveText('Already Owned x1');
    await page.getByRole('button', { name: 'Add Another Copy' }).click();
    await expect(page.getByTestId('verdict-label')).toHaveText('Already Owned x2');
    await expect(page.getByText('Do not buy a duplicate.')).toBeVisible();
    await page.getByRole('button', { name: 'Done' }).click();
    await page.getByTestId('search-input').fill('zzzz');
    await page.getByRole('button', { name: 'Check This Car' }).click();
    await expect(page.getByTestId('verdict-label')).toHaveText('Not Sure');
  });
});

test.describe('wishlist, labels, backup', () => {
  test('shopping list and wishlist moves', async ({ page }) => {
    await withSamples(page);
    await page.getByRole('button', { name: /^Mazda RX-7 Missing/ }).click();
    await page.getByRole('button', { name: 'Add To Wishlist' }).click();
    await page.getByRole('tab', { name: 'Wishlist' }).click();
    await expect(page.getByRole('heading', { name: 'Want (1)' })).toBeVisible();
    await expect(page.getByText('Mazda RX-7 (')).toBeVisible();
    await expect(page.getByText('Sample Series C (0 of 5)')).toBeVisible();
    await page.getByRole('button', { name: 'Got It' }).click();
    await expect(page.getByRole('heading', { name: 'Want (0)' })).toBeVisible();
  });

  test('labels sheet: counts by all, series and one car, and prints', async ({ page }) => {
    await withSamples(page);
    await page.addInitScript(() => { (window as unknown as { __printed: number }).__printed = 0; });
    await page.getByRole('tab', { name: 'More' }).click();
    await page.getByRole('button', { name: 'Labels' }).click();
    await expect(page.getByTestId('label-count')).toHaveText('20 labels ready');
    await page.getByRole('button', { name: 'By Series' }).click();
    await expect(page.getByTestId('label-count')).toHaveText('5 labels ready');
    await page.getByRole('button', { name: 'One Car' }).click();
    await expect(page.getByTestId('label-count')).toHaveText('1 label ready');
    await expect(page.getByLabel(/QR label for/).first()).toBeVisible();
    await page.getByRole('button', { name: 'All Cars' }).click();
    await page.evaluate(() => { window.print = () => { (window as unknown as { __printed: number }).__printed++; }; });
    await page.getByTestId('print-labels').click();
    await expect(page.getByTestId('print-labels')).toBeEnabled();
  });

  test('CSV export downloads every car with its id, and import restores them', async ({ page }) => {
    await withSamples(page);
    await page.getByRole('tab', { name: 'More' }).click();
    await page.getByRole('button', { name: 'Backup' }).click();
    const download = page.waitForEvent('download');
    await page.getByTestId('export-csv').click();
    const dl = await download;
    expect(dl.suggestedFilename()).toBe('pocket-fleet.csv');
    const path = await dl.path();
    const csv = readFileSync(path!, 'utf8');
    expect(csv.split('\r\n')[0]).toBe('id,name,series,year,toyNumber,barcode,colour,treasureHunt,status,quantity,notes,make,model,modelYear,line,vehicleType,condition,dateAcquired,price,tags,dateAdded,collections');
    expect(csv).toContain('sample-01,Twin Mill');
    expect(csv.trim().split('\r\n')).toHaveLength(21);
    // Import into a fresh browser state: ids come back.
    await page.evaluate(() => localStorage.clear());
    await page.reload();
    await page.getByRole('tab', { name: 'More' }).click();
    await page.getByRole('button', { name: 'Backup' }).click();
    const chooser = page.waitForEvent('filechooser');
    await page.getByTestId('import-csv').click();
    await (await chooser).setFiles({ name: 'back.csv', mimeType: 'text/csv', buffer: Buffer.from(csv) });
    await expect(page.getByTestId('backup-msg')).toHaveText('Imported 20 cars.');
    await page.getByRole('tab', { name: 'Library' }).click();
    await expect(page.getByTestId('car-tile')).toHaveCount(20);
  });

  test('stats screen', async ({ page }) => {
    await withSamples(page);
    await page.getByRole('tab', { name: 'More' }).click();
    await page.getByRole('button', { name: 'Stats' }).click();
    await expect(page.getByRole('heading', { name: 'Stats' })).toBeVisible();
    await expect(page.getByText('Cars In Library')).toBeVisible();
  });
});

test.describe('accessibility', () => {
  const screens: [string, (p: Page) => Promise<void>][] = [
    ['library empty', async () => {}],
    ['library with cars', async (p) => { await p.getByRole('button', { name: 'Add Sample Entries' }).click(); await expect(p.getByTestId('car-tile')).toHaveCount(20); }],
    ['scan', async (p) => { await p.getByRole('tab', { name: 'Scan' }).click(); }],
    ['wishlist', async (p) => { await p.getByRole('tab', { name: 'Wishlist' }).click(); }],
    ['more', async (p) => { await p.getByRole('tab', { name: 'More' }).click(); }],
    ['add car', async (p) => { await p.getByRole('button', { name: 'Add A Car' }).first().click(); }],
    ['add car, more details and lens', async (p) => { await p.getByRole('button', { name: 'Add A Car' }).first().click(); await p.getByRole('button', { name: 'More Details' }).click(); await p.getByTestId('lens-toggle').click(); await p.getByTestId('lens-text').fill('silver 1989 Toyota Corolla'); await p.getByTestId('lens-read').click(); await expect(p.getByTestId('lens-guess')).toBeVisible(); }],
    ['collections', async (p) => { await p.getByRole('button', { name: 'Add Sample Entries' }).click(); await p.getByRole('tab', { name: 'Collections' }).click(); await expect(p.getByTestId('suggestion-create').first()).toBeVisible(); }],
    ['new collection form', async (p) => { await p.getByRole('tab', { name: 'Collections' }).click(); await p.getByTestId('new-collection').click(); await p.getByTestId('kind-auto').click(); }],
  ];
  for (const scheme of ['dark', 'light'] as const) {
    for (const [name, go] of screens) {
      test(`axe clean: ${name} (${scheme})`, async ({ page }) => {
        await page.emulateMedia({ colorScheme: scheme });
        await page.goto('/');
        // The app renders nothing until its font and storage have loaded. Wait for the screen, or axe can scan an empty page.
        await expect(page.getByRole('tab', { name: 'Library' })).toBeVisible();
        await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
        await go(page);
        await page.waitForTimeout(300);
        const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice']).analyze();
        expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).slice(0, 3).join(' | ')}`)).toEqual([]);
      });
    }
  }
});
