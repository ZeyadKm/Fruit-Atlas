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
