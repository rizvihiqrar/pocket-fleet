// Takes the README screenshots from the web export. Usage: node scripts/screenshots.mjs [outDir] [port]
import { chromium } from '@playwright/test';
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';

const out = process.argv[2] || 'docs/assets';
const port = process.argv[3] || '4181';
mkdirSync(out, { recursive: true });
const server = spawn('node', ['scripts/serve.mjs', port], { stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 800));
const base = `http://localhost:${port}`;
const browser = await chromium.launch();
const shot = async (page, name) => { await page.waitForTimeout(400); await page.screenshot({ path: `${out}/${name}.png` }); console.log('saved', name); };

async function session(scheme) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, colorScheme: scheme });
  const page = await ctx.newPage();
  await page.goto(base);
  await page.getByRole('button', { name: 'Add Sample Entries' }).click();
  // Own some cars so the rings and filters have something to show.
  for (const [n, extra] of [['Twin Mill', 1], ['Bone Shaker', 0], ['Rodger Dodger', 0], ['Rip Rod', 0], ['Volkswagen Beetle', 0], ['Dodge Charger', 2]]) {
    await page.getByRole('button', { name: new RegExp(`^${n} Missing`) }).click();
    await page.getByRole('button', { name: 'Mark As Owned' }).click();
    for (let i = 0; i < extra; i++) await page.getByRole('button', { name: 'Add Another Copy' }).click();
    await page.getByRole('button', { name: 'Back' }).click();
  }
  return page;
}

for (const scheme of ['dark', 'light']) {
  const page = await session(scheme);
  await shot(page, `library-${scheme}`);
  await page.getByRole('button', { name: /^Twin Mill Owned/ }).click();
  await shot(page, `detail-${scheme}`);
  await page.getByRole('button', { name: 'Back' }).click();
  if (scheme === 'dark') {
    await page.getByRole('tab', { name: 'Scan' }).click();
    for (const [q, name] of [['hct12', 'scan-owned'], ['hct27', 'scan-not-owned'], ['zzzz', 'scan-not-sure']]) {
      await page.getByTestId('search-input').fill(q);
      await page.getByRole('button', { name: 'Check This Car' }).click();
      await shot(page, name);
      await page.getByRole('button', { name: 'Done' }).click();
    }
    await page.getByRole('tab', { name: 'More' }).click();
    await page.getByRole('button', { name: 'Labels' }).click();
    await page.getByRole('button', { name: 'By Series' }).click();
    await shot(page, 'labels');
    await page.getByRole('tab', { name: 'Wishlist' }).click();
    await shot(page, 'wishlist');

    // Group the library by make.
    await page.getByRole('tab', { name: 'Library' }).click();
    await page.getByTestId('group-make').click();
    await shot(page, 'library-by-make');

    // A manual collection made by ticking cars.
    await page.getByTestId('group-series').click();
    await page.getByTestId('select-toggle').click();
    for (const n of ['Mazda RX-7', 'Toyota Supra', 'Honda Civic Si']) await page.getByRole('checkbox', { name: new RegExp(`^${n}`) }).click();
    await page.getByTestId('new-col-name').fill('Japanese Cars');
    await shot(page, 'library-select');
    await page.getByTestId('create-from-selection').click();
    await page.getByRole('tab', { name: 'Collections' }).click();
    await shot(page, 'collections');
    await page.getByRole('button', { name: 'Open Japanese Cars' }).click();
    await shot(page, 'collection-manual');
    await page.getByRole('button', { name: 'Back' }).click();

    // An automatic collection from a suggestion, and the rule form.
    await page.getByRole('button', { name: 'Create A Chevrolet Collection' }).click();
    await shot(page, 'collection-auto');
    await page.getByRole('button', { name: 'Back' }).click();
    await page.getByTestId('new-collection').click();
    await page.getByTestId('col-name').fill('1980s Silver Cars');
    await page.getByTestId('kind-auto').click();
    await page.getByTestId('rule-0-value').fill('Silver');
    await page.getByTestId('add-rule').click();
    await page.getByTestId('rule-1-modelYear').click();
    await page.getByTestId('rule-1-between').click();
    await page.getByTestId('rule-1-value').fill('1980');
    await page.getByTestId('rule-1-value2').fill('1989');
    await shot(page, 'collection-rules');

    // Paste A Lens Answer.
    await page.getByRole('button', { name: 'Cancel' }).click();
    await page.getByRole('tab', { name: 'Library' }).click();
    await page.getByRole('button', { name: 'Add A Car' }).last().click();
    await page.getByTestId('lens-toggle').click();
    await page.getByTestId('lens-text').fill('silver 1989 Toyota Corolla');
    await page.getByTestId('lens-read').click();
    await shot(page, 'lens-guess');
    await page.getByTestId('lens-use').click();
    await shot(page, 'add-more-details');
  }
  await page.context().close();
}
await browser.close();
server.kill();
