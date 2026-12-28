import { expect, type Page, test } from '@playwright/test';

async function emptyWatchlist(page: Page): Promise<void> {
  await page.goto('/watchlist');
  const removeButtons = page.getByRole('button', { name: /^Remove/ });
  for (let left = await removeButtons.count(); left > 0; left--) {
    await removeButtons.first().click();
    await expect(removeButtons).toHaveCount(left - 1);
  }
}

test.beforeEach(({ page }) => emptyWatchlist(page));

test('an empty watchlist points to the watchlist page', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByText('Your watchlist is empty.')).toBeVisible();
});

test('adding every stock gives an ordered brief', async ({ page }, testInfo) => {
  const addButtons = page.getByRole('button', { name: /^Add/ });
  await expect(addButtons).toHaveCount(8);
  for (let left = 8; left > 0; left--) {
    await addButtons.first().click();
    await expect(addButtons).toHaveCount(left - 1);
  }

  await page.getByRole('link', { name: 'Brief', exact: true }).click();
  await expect(page.getByText('Data as of 17 Dec 2026')).toBeVisible();
  await expect(page.getByRole('heading', { level: 2 })).toHaveText([
    'DELTAPOWER',
    'FALCONIT',
    'ALPHAENG',
    'BHARATCHEM',
    'CORALBANK',
    'GANGAPHARMA',
    'HORIZONAUTO',
    'EVERGREENFMCG',
  ]);
  await expect(
    page.getByText('ALPHAENG closed at ₹1,412.71, up 3.20%, on 2.6 times its 20-day average volume.'),
  ).toBeVisible();
  await expect(page.getByText('Not enough history')).toHaveCount(1);

  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBe(0);
  await page.screenshot({ path: `test-results/brief-${testInfo.project.name}.png`, fullPage: true });
});

test('the date picker shows an earlier brief', async ({ page }) => {
  await page.getByRole('button', { name: 'Add GANGAPHARMA' }).click();
  await expect(page.getByRole('button', { name: 'Remove GANGAPHARMA' })).toBeVisible();

  await page.goto('/');
  await page.getByLabel('Brief date').fill('2026-12-04');
  await page.getByRole('button', { name: 'Show' }).click();
  await expect(page.getByText('Data as of 4 Dec 2026')).toBeVisible();
  await expect(page.getByText('GANGAPHARMA did not trade on this date.')).toBeVisible();
});

test('a date without data explains itself', async ({ page }) => {
  await page.goto('/?date=2026-12-13');
  await expect(page.getByRole('alert').first()).toContainText('No price data for 2026-12-13');
});
