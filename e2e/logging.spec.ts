import { expect, test } from '@playwright/test';
import { dismissCelebrations, onboard } from './helpers';

test('pick several fruits and log them in one go', async ({ page }) => {
  await onboard(page, ['Banana', 'Apple', 'Orange']);
  await page.getByRole('button', { name: 'Log a fruit' }).click();
  await page.getByRole('button', { name: 'Pick several' }).click();
  const fruits = page.getByRole('list', { name: 'Fruits' });
  await fruits.getByRole('button', { name: 'Banana' }).click();
  await fruits.getByRole('button', { name: 'Apple' }).click();
  await fruits.getByRole('button', { name: 'Orange' }).click();
  await page.getByRole('button', { name: 'Add 3 fruits' }).click();
  // Three new servings reach level 2: the level-up plays first, then the log toast follows.
  await expect(page.getByRole('alertdialog', { name: /Level up! You reached level 2/ })).toBeVisible();
  await dismissCelebrations(page);
  await expect(page.getByText(/^3 fruits logged · \+\d+ XP$/)).toBeVisible();
  await expect(page.getByRole('button', { name: /^Edit / })).toHaveCount(3);
});

test('undo right after logging removes the entry', async ({ page }) => {
  await onboard(page, ['Kiwi']);
  await page.getByRole('button', { name: 'Log Kiwi' }).click();
  await page.getByRole('button', { name: 'Add Kiwi' }).click();
  await expect(page.getByRole('button', { name: /Edit Kiwi/ })).toBeVisible();
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(page.getByText('Log undone')).toBeVisible();
  await expect(page.getByText('Nothing logged yet today')).toBeVisible();
});

test('a discovery logged by mistake can be undone from the reveal', async ({ page }) => {
  await onboard(page);
  await page.getByRole('button', { name: 'Log a fruit' }).click();
  await page.getByLabel('Search fruits').fill('durian');
  await page.getByRole('button', { name: /^Durian/ }).click();
  await page.getByRole('button', { name: 'Add Durian' }).click();
  await expect(page.getByRole('alertdialog', { name: /New discovery: Durian/ })).toBeVisible();
  await page.getByRole('button', { name: 'Logged by mistake? Undo' }).click();
  await expect(page.getByRole('alertdialog')).toHaveCount(0);
  await dismissCelebrations(page);
  await expect(page.getByText('Nothing logged yet today')).toBeVisible();
  await expect(page.getByRole('link', { name: /Your Atlas/ })).toContainText('0');
});

test('every form and day chip can be reached on a phone screen', async ({ page }) => {
  await onboard(page, ['Pear']);
  await page.getByRole('button', { name: 'Log Pear' }).click();
  for (const name of ['Form', 'When']) {
    const row = page.getByRole('radiogroup', { name });
    // The row scrolls inside the sheet instead of spilling past the screen edge.
    const fits = await row.evaluate((el) => el.getBoundingClientRect().right <= window.innerWidth + 1);
    expect(fits).toBe(true);
  }
  const cooked = page.getByRole('radio', { name: 'Cooked' });
  await cooked.scrollIntoViewIfNeeded();
  await cooked.click();
  await expect(cooked).toHaveAttribute('aria-checked', 'true');
  const steppers = await page.getByRole('button', { name: /servings$/ }).evaluateAll((els) => els.map((e) => e.getBoundingClientRect().width));
  for (const w of steppers) expect(w).toBeGreaterThanOrEqual(44);
});

test('a toast never blocks the next Quick log tap', async ({ page }) => {
  await onboard(page, ['Banana', 'Apple']);
  await page.getByRole('button', { name: 'Log Banana' }).click();
  await page.getByRole('button', { name: 'Add Banana' }).click();
  await expect(page.getByText(/^Banana logged/)).toBeVisible();
  // Tap straight through wherever the toast sits: the tile underneath still opens the sheet.
  await page.getByRole('button', { name: 'Log Apple' }).click({ force: true });
  await expect(page.getByRole('button', { name: 'Add Apple' })).toBeVisible();
});

test('picking a fruit moves focus to it, and Tab stays inside the sheet', async ({ page }) => {
  await onboard(page, ['Pear']);
  await page.getByRole('button', { name: 'Log a fruit' }).click();
  await page.getByRole('list', { name: 'Fruits' }).getByRole('button').first().click();
  await expect(page.locator(':focus')).toHaveRole('heading');
  for (let i = 0; i < 25; i++) await page.keyboard.press('Tab');
  const inSheet = await page.evaluate(() => !!document.activeElement?.closest('[role="dialog"]'));
  expect(inSheet).toBe(true);
});
