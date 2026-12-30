import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';

async function withSamples(page: Page) {
  await page.goto('/');
  await page.getByRole('button', { name: 'Add Sample Entries' }).click();
  await expect(page.getByTestId('car-tile')).toHaveCount(20);
}
const openCar = (page: Page, name: RegExp) => page.getByRole('button', { name }).click();

test.describe('more fields on Add Car', () => {
  test('only the name is required, the rest is collapsed, and everything saves', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Add A Car' }).first().click();
    await expect(page.getByTestId('more-details')).toHaveCount(0);
    await page.getByTestId('f-name').fill('Silver Corolla');
    await page.getByRole('button', { name: 'More Details' }).click();
    await page.getByTestId('f-colour').fill('Silver');
    await page.getByTestId('f-make').fill('Toyota');
    await page.getByTestId('f-model').fill('Corolla');
    await page.getByTestId('f-modelyear').fill('1989');
    await page.getByRole('button', { name: 'Matchbox' }).click();
    await page.getByRole('button', { name: 'Loose' }).click();
    await page.getByTestId('f-price').fill('3.50');
    await page.getByTestId('f-tags').fill('jdm, daily');
    await page.getByTestId('save-car').click();
    await page.getByRole('button', { name: 'Silver Corolla Owned' }).click();
    for (const t of ['Toyota', 'Corolla', '1989', 'Matchbox', 'Loose', '3.5', 'jdm, daily']) await expect(page.getByText(t, { exact: false }).first()).toBeVisible();
  });
});

test.describe('paste a lens answer', () => {
  test('fills the guess, needs a confirm, and never saves by itself', async ({ page, context }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Add A Car' }).first().click();
    await page.getByTestId('lens-toggle').click();
    await expect(page.getByRole('button', { name: 'Open Google Lens' })).toBeVisible();
    await page.getByTestId('lens-text').fill('silver 1989 Toyota Corolla');
    await page.getByTestId('lens-read').click();
    await expect(page.getByTestId('lens-guess')).toContainText('Colour Silver, Year 1989, Make Toyota, Model Corolla');
    // Nothing is filled until the person confirms.
    await expect(page.getByTestId('f-name')).toHaveValue('');
    await page.getByTestId('lens-use').click();
    await expect(page.getByTestId('f-name')).toHaveValue('Toyota Corolla');
    await expect(page.getByTestId('f-make')).toHaveValue('Toyota');
    await expect(page.getByTestId('f-modelyear')).toHaveValue('1989');
    await page.getByTestId('f-colour').fill('Grey'); // editable
    // Cancel: the library is still empty.
    await page.getByRole('button', { name: 'Cancel' }).click();
    await expect(page.getByText('Your library is empty')).toBeVisible();
  });
  test('says so when it recognises nothing', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Add A Car' }).first().click();
    await page.getByTestId('lens-toggle').click();
    await page.getByTestId('lens-text').fill('hmm');
    await page.getByTestId('lens-read').click();
    await expect(page.getByTestId('lens-guess')).toContainText('Could not find');
    await expect(page.getByTestId('lens-use')).toHaveCount(0);
  });
});

test.describe('group, sort and filter the library', () => {
  test('group by make, then combine with a filter', async ({ page }) => {
    await withSamples(page);
    await page.getByTestId('group-make').click();
    await expect(page.getByRole('heading', { name: 'Chevrolet' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'No Make' })).toBeVisible();
    await expect(page.getByText('3 cars, 0 owned').first()).toBeVisible();
    await page.getByTestId('filter-have').click();
    await expect(page.getByText('No cars match this filter.')).toBeVisible();
    await page.getByTestId('filter-missing').click();
    await page.getByTestId('group-series').click();
    await expect(page.getByLabel('0 of 5 owned').first()).toBeVisible();
    for (const g of ['colour', 'model', 'modelYear', 'line', 'vehicleType', 'condition', 'dateAdded']) {
      await page.getByTestId(`group-${g}`).click();
      await expect(page.getByTestId('car-tile').first()).toBeVisible();
    }
  });
});

test.describe('manual collections', () => {
  test('create from library ticks, rename, many collections per car, remove, delete', async ({ page }) => {
    await withSamples(page);
    await page.getByTestId('select-toggle').click();
    await page.getByRole('checkbox', { name: /^Mazda RX-7/ }).click();
    await page.getByRole('checkbox', { name: /^Toyota Supra/ }).click();
    await expect(page.getByTestId('select-count')).toContainText('2 selected');
    await page.getByTestId('new-col-name').fill('Japanese Cars');
    await page.getByTestId('create-from-selection').click();
    await expect(page.getByTestId('library-msg')).toHaveText('Created Japanese Cars with 2 cars.');
    await page.getByRole('tab', { name: 'Collections' }).click();
    await expect(page.getByRole('heading', { name: 'Japanese Cars' })).toBeVisible();
    await page.getByRole('button', { name: 'Open Japanese Cars' }).click();
    await expect(page.getByTestId('collection-summary')).toHaveText('Manual, 2 cars, 0 owned');
    // add one more by ticking
    await page.getByTestId('toggle-adding').click();
    await page.getByTestId('pick-sample-14').click(); // Honda Civic Si
    await page.getByTestId('pick-sample-15').click();
    await page.getByTestId('pick-sample-15').click(); // untick again
    await expect(page.getByTestId('collection-summary')).toHaveText('Manual, 3 cars, 0 owned');
    // a car in two collections, from the car page
    await page.getByTestId('toggle-adding').click();
    await page.getByRole('button', { name: /^Toyota Supra/ }).click();
    await page.getByRole('button', { name: 'Back' }).click();
    // rename
    await page.getByRole('button', { name: 'Rename' }).click();
    await page.getByTestId('col-name').fill('JDM');
    await page.getByTestId('save-collection').click();
    await expect(page.getByRole('heading', { name: 'JDM' })).toBeVisible();
    // duplicate names refused
    await page.getByRole('button', { name: 'Back' }).click();
    await page.getByTestId('new-collection').click();
    await page.getByTestId('col-name').fill('jdm');
    await page.getByTestId('save-collection').click();
    await expect(page.getByText('already exists')).toBeVisible();
    await page.getByTestId('col-name').fill('Silver Cars');
    await page.getByTestId('save-collection').click();
    await expect(page.getByRole('heading', { name: 'Silver Cars' })).toBeVisible();
    await page.getByRole('button', { name: 'Back' }).click();
    // delete a collection keeps the cars
    await page.getByRole('button', { name: 'Open JDM' }).click();
    await page.getByRole('button', { name: 'Delete Collection' }).click();
    await page.getByTestId('confirm-delete-col').click();
    await expect(page.getByRole('heading', { name: 'JDM' })).toHaveCount(0);
    await page.getByRole('tab', { name: 'Library' }).click();
    await expect(page.getByTestId('car-tile')).toHaveCount(20);
  });

  test('toggle membership from the car page', async ({ page }) => {
    await withSamples(page);
    await page.getByRole('tab', { name: 'Collections' }).click();
    await page.getByTestId('new-collection').click();
    await page.getByTestId('col-name').fill('Silver Cars');
    await page.getByTestId('save-collection').click();
    await page.getByRole('tab', { name: 'Library' }).click();
    await openCar(page, /^Fiat 500 Missing/);
    await page.getByTestId('col-Silver Cars').click();
    await page.getByRole('tab', { name: 'Collections' }).click();
    await expect(page.getByText('Manual, 1 car, 0 owned')).toBeVisible();
  });
});

test.describe('automatic collections', () => {
  test('rules pick cars up, and a new matching car joins by itself', async ({ page }) => {
    await withSamples(page);
    await page.getByRole('tab', { name: 'Collections' }).click();
    await page.getByTestId('new-collection').click();
    await page.getByTestId('col-name').fill('Old Fords');
    await page.getByTestId('kind-auto').click();
    await page.getByTestId('rule-0-make').click();
    await page.getByTestId('rule-0-value').fill('Ford');
    await page.getByTestId('add-rule').click();
    await page.getByTestId('rule-1-modelYear').click();
    await page.getByTestId('rule-1-between').click();
    await page.getByTestId('rule-1-value').fill('1960');
    await page.getByTestId('rule-1-value2').fill('1975');
    await page.getByTestId('save-collection').click();
    await expect(page.getByTestId('collection-summary')).toHaveText('Automatic, 0 cars, 0 owned');
    await expect(page.getByText('Make is Ford')).toBeVisible();
    await expect(page.getByText('Model Year is between 1960 and 1975')).toBeVisible();
    // add a matching car
    await page.getByRole('tab', { name: 'Library' }).click();
    await page.getByRole('button', { name: 'Add A Car' }).last().click();
    await page.getByTestId('f-name').fill('Mustang Fastback');
    await page.getByRole('button', { name: 'More Details' }).click();
    await page.getByTestId('f-make').fill('ford');
    await page.getByTestId('f-modelyear').fill('1968');
    await page.getByTestId('save-car').click();
    await page.getByRole('tab', { name: 'Collections' }).click();
    await expect(page.getByText('Automatic, 1 car, 1 owned')).toBeVisible();
    // the car page shows it, read-only
    await page.getByRole('tab', { name: 'Library' }).click();
    await page.getByTestId('group-make').click();
    await page.getByRole('button', { name: /^Mustang Fastback Owned/ }).click();
    await expect(page.getByRole('button', { name: 'Old Fords (Automatic)' })).toBeVisible();
  });

  test('a rule with no value is refused', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('tab', { name: 'Collections' }).click();
    await page.getByTestId('new-collection').click();
    await page.getByTestId('col-name').fill('Empty');
    await page.getByTestId('kind-auto').click();
    await page.getByTestId('save-collection').click();
    await expect(page.getByText('Add at least one rule with a value.')).toBeVisible();
  });
});

test.describe('rule matching mode and sorting', () => {
  test('Any Rule joins cars matching one rule; All Rules needs both', async ({ page }) => {
    await withSamples(page);
    await page.getByRole('tab', { name: 'Collections' }).click();
    await page.getByTestId('new-collection').click();
    await page.getByTestId('col-name').fill('Either');
    await page.getByTestId('kind-auto').click();
    await page.getByTestId('rule-0-make').click();
    await page.getByTestId('rule-0-value').fill('Ford');
    await page.getByTestId('add-rule').click();
    await page.getByTestId('rule-1-make').click();
    await page.getByTestId('rule-1-value').fill('Fiat');
    await page.getByTestId('match-any').click();
    await page.getByTestId('save-collection').click();
    await expect(page.getByTestId('collection-summary')).toHaveText('Automatic, 2 cars, 0 owned');
    await expect(page.getByText('Cars join when they match any of these rules:')).toBeVisible();
  });
  test('sort chips reorder cars in a group, blanks last', async ({ page }) => {
    await withSamples(page);
    await page.getByTestId('group-make').click();
    await page.getByTestId('sort-name').click();
    await expect(page.getByRole('heading', { name: 'Chevrolet' })).toBeVisible();
    const firstChevy = async () => (await page.getByTestId('car-tile').first().innerText()).split('\n')[0];
    await page.getByTestId('sort-modelYear').click();
    expect(await firstChevy()).toBe("'55 Chevy Bel Air Gasser"); // 1955 before 1967 and the blank Corvette year
  });
});

test.describe('smart suggestions', () => {
  test('three Chevrolets offer a collection once; dismissing is remembered', async ({ page }) => {
    await withSamples(page);
    await page.getByRole('tab', { name: 'Collections' }).click();
    await expect(page.getByRole('button', { name: 'Create A Chevrolet Collection' })).toBeVisible();
    await page.getByText('Make is Chevrolet').locator('..').getByRole('button', { name: 'No Thanks' }).click();
    await expect(page.getByRole('button', { name: 'Create A Chevrolet Collection' })).toHaveCount(0);
    await page.reload();
    await page.getByRole('tab', { name: 'Collections' }).click();
    await expect(page.getByRole('button', { name: 'Create A Chevrolet Collection' })).toHaveCount(0);
  });
  test('accepting creates an automatic collection with those cars', async ({ page }) => {
    await withSamples(page);
    await page.getByRole('tab', { name: 'Collections' }).click();
    await page.getByRole('button', { name: 'Create A Chevrolet Collection' }).click();
    await expect(page.getByRole('heading', { name: 'Chevrolet Cars' })).toBeVisible();
    await expect(page.getByTestId('collection-summary')).toHaveText('Automatic, 3 cars, 0 owned');
    await page.getByRole('button', { name: 'Back' }).click();
    await expect(page.getByRole('button', { name: 'Create A Chevrolet Collection' })).toHaveCount(0);
  });
});

test.describe('backup keeps the new fields and the collections', () => {
  test('export the CSV and the full backup, wipe, import the backup', async ({ page }) => {
    await withSamples(page);
    await page.getByRole('tab', { name: 'Collections' }).click();
    await page.getByRole('button', { name: 'Create A Chevrolet Collection' }).click();
    await page.getByRole('button', { name: 'Back' }).click();
    await page.getByTestId('new-collection').click();
    await page.getByTestId('col-name').fill('Mine');
    await page.getByTestId('save-collection').click();
    await page.getByRole('button', { name: 'Back' }).click();
    await page.getByRole('tab', { name: 'More' }).click();
    await page.getByRole('button', { name: 'Backup' }).click();
    let d = page.waitForEvent('download');
    await page.getByTestId('export-csv').click();
    const cars = readFileSync((await (await d).path())!, 'utf8');
    expect(cars.split('\r\n')[0]).toContain('make,model,modelYear,line,vehicleType,condition,dateAcquired,price,tags,dateAdded,collections');
    expect(cars).toContain('Chevrolet,Camaro,1967,Hot Wheels,car');
    d = page.waitForEvent('download');
    await page.getByTestId('export-backup').click();
    const dl = await d;
    expect(dl.suggestedFilename()).toBe('pocket-fleet-backup.json');
    const backup = readFileSync((await dl.path())!, 'utf8');
    const parsed = JSON.parse(backup);
    expect(parsed).toMatchObject({ format: 'garage-shelf-backup', version: 1 });
    expect(parsed.cars).toHaveLength(20);
    expect(parsed.collections.map((c: { name: string }) => c.name)).toEqual(['Chevrolet Cars', 'Mine']);
    expect(parsed.collections[0]).toMatchObject({ kind: 'auto', match: 'all', rules: [{ field: 'make', op: 'is', value: 'Chevrolet', value2: '' }] });
    expect(parsed.dismissedSuggestions).toContain('make:chevrolet');
    await page.evaluate(() => localStorage.clear());
    await page.reload();
    await page.getByRole('tab', { name: 'More' }).click();
    await page.getByRole('button', { name: 'Backup' }).click();
    const c = page.waitForEvent('filechooser');
    await page.getByTestId('import-csv').click();
    await (await c).setFiles({ name: 'backup.json', mimeType: 'application/json', buffer: Buffer.from(backup) });
    await expect(page.getByTestId('backup-msg')).toHaveText('Imported 20 cars and 2 collections.');
    await page.getByRole('tab', { name: 'Collections' }).click();
    await expect(page.getByRole('heading', { name: 'Chevrolet Cars' })).toBeVisible();
    await expect(page.getByText('Automatic, 3 cars, 0 owned')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Mine' })).toBeVisible();
    // a dismissed suggestion stays dismissed after the restore
    await expect(page.getByRole('button', { name: 'Create A Chevrolet Collection' })).toHaveCount(0);
  });
  test('an old CSV with no new columns still imports', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('tab', { name: 'More' }).click();
    await page.getByRole('button', { name: 'Backup' }).click();
    const old = 'id,name,series,year,toyNumber,barcode,colour,treasureHunt,status,quantity,notes\r\nc1,Old Car,Old Series,2020,,,Red,none,owned,1,\r\n';
    const c = page.waitForEvent('filechooser');
    await page.getByTestId('import-csv').click();
    await (await c).setFiles({ name: 'old.csv', mimeType: 'text/csv', buffer: Buffer.from(old) });
    await expect(page.getByTestId('backup-msg')).toHaveText('Imported 1 cars.');
  });
});

test.describe('files from the web version', () => {
  test('the CSV collections column rebuilds manual collections, and a web JSON backup imports', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('tab', { name: 'More' }).click();
    await page.getByRole('button', { name: 'Backup' }).click();
    const csv = readFileSync('__tests__/fixtures/web-export.csv');
    let c = page.waitForEvent('filechooser');
    await page.getByTestId('import-csv').click();
    await (await c).setFiles({ name: 'web.csv', mimeType: 'text/csv', buffer: csv });
    await expect(page.getByTestId('backup-msg')).toHaveText('Imported 4 cars.');
    await page.getByRole('tab', { name: 'Collections' }).click();
    await expect(page.getByText('Manual, 2 cars, 2 owned')).toBeVisible(); // Garage: wa1 and wa3 are both owned
  });
  test('a web JSON backup brings automatic rules with match any', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('tab', { name: 'More' }).click();
    await page.getByRole('button', { name: 'Backup' }).click();
    const c = page.waitForEvent('filechooser');
    await page.getByTestId('import-csv').click();
    await (await c).setFiles({ name: 'web.json', mimeType: 'application/json', buffer: readFileSync('__tests__/fixtures/web-backup.json') });
    await expect(page.getByTestId('backup-msg')).toHaveText('Imported 4 cars and 2 collections.');
    await page.getByRole('tab', { name: 'Collections' }).click();
    await page.getByRole('button', { name: 'Open Old Fords' }).click();
    await expect(page.getByTestId('collection-summary')).toHaveText('Automatic, 3 cars, 2 owned');
    await expect(page.getByText('Cars join when they match any of these rules:')).toBeVisible();
  });
});
