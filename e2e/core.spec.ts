import { expect, test } from '@playwright/test';
import { countTaps, onboard } from './helpers';

test('onboarding backfills the Atlas and lands on Today', async ({ page }) => {
  await onboard(page, ['Banana', 'Apple', 'Mango']);
  await expect(page.getByRole('heading', { name: 'Tester' })).toBeVisible();
  await expect(page.getByRole('link', { name: /Your Atlas/ })).toContainText('3');
  await expect(page.getByRole('button', { name: 'Log Banana' })).toBeVisible();
});

test('skip setup still gets the user to Today', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Skip setup' }).click();
  await page.getByRole('button', { name: 'Start collecting' }).click();
  await expect(page.getByRole('heading', { name: 'Fruit Friend' })).toBeVisible();
});

test('logging takes 2 taps from a quick-pick and 3 from the Log button', async ({ page }) => {
  await onboard(page, ['Banana']);
  const taps = await countTaps(page);

  await page.getByRole('button', { name: 'Log Banana' }).click();
  await page.getByRole('button', { name: 'Add Banana' }).click();
  await expect(page.getByRole('button', { name: 'Edit Banana' })).toBeVisible();
  expect(await taps()).toBe(2);

  await page.getByRole('button', { name: 'Log a fruit' }).click();
  await page.getByRole('list', { name: 'Fruits' }).getByRole('button').nth(1).click();
  await page.getByRole('button', { name: /^Add / }).click();
  expect(await taps()).toBe(5);
  await expect(page.getByRole('button', { name: /^Edit / })).toHaveCount(2);
});

test('a first-ever fruit is announced as a new discovery', async ({ page }) => {
  await onboard(page);
  await page.getByRole('button', { name: 'Log a fruit' }).click();
  await page.getByLabel('Search fruits').fill('litchi');
  await page.getByRole('button', { name: /^Lychee/ }).click();
  await expect(page.getByText('New to your Atlas')).toBeVisible();
  await page.getByRole('button', { name: 'Add Lychee' }).click();
  const reveal = page.getByRole('alertdialog', { name: /New discovery: Lychee, number 1/ });
  await expect(reveal).toBeVisible();
  await reveal.click();
  await expect(reveal).toBeHidden();
  await expect(page.getByRole('link', { name: /Your Atlas/ })).toContainText('1');
});

test('servings, form and backdating are saved', async ({ page }) => {
  await onboard(page, ['Kiwi']);
  await page.getByRole('button', { name: 'Log Kiwi' }).click();
  await page.getByRole('button', { name: 'Fewer servings' }).click();
  await page.getByRole('radio', { name: 'Smoothie' }).click();
  await page.getByRole('radio', { name: 'Yesterday' }).click();
  await page.getByRole('button', { name: 'Add Kiwi' }).click();
  await expect(page.getByText('Nothing logged yet today')).toBeVisible();
  await page.getByRole('link', { name: 'Me', exact: true }).click();
  await page.getByRole('link', { name: /^History/ }).click();
  const day = page.getByRole('region', { name: 'Yesterday' });
  await expect(day).toContainText('Kiwi');
  await expect(day).toContainText('½ · smoothie');
});

test('edit, delete and undo', async ({ page }) => {
  await onboard(page, ['Apple']);
  await page.getByRole('button', { name: 'Log Apple' }).click();
  await page.getByRole('button', { name: 'Add Apple' }).click();
  await page.getByRole('button', { name: 'Edit Apple' }).click();
  await page.getByRole('button', { name: 'More servings' }).click();
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByRole('button', { name: 'Edit Apple' })).toContainText('1½ servings');

  await page.getByRole('button', { name: 'Edit Apple' }).click();
  await page.getByRole('button', { name: 'Delete' }).click();
  await expect(page.getByText('Nothing logged yet today')).toBeVisible();
  await page.getByRole('status', { name: 'Notifications' }).locator('div', { hasText: 'Apple removed' }).getByRole('button', { name: 'Undo' }).click();
  await expect(page.getByRole('button', { name: 'Edit Apple' })).toBeVisible();
});

test('data survives a reload and the app works offline', async ({ page, context }) => {
  await onboard(page, ['Banana']);
  await page.getByRole('button', { name: 'Log Banana' }).click();
  await page.getByRole('button', { name: 'Add Banana' }).click();
  // Wait until the log is saved (its row appears) before reloading.
  await expect(page.getByRole('button', { name: /Edit Banana/ })).toBeVisible();
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.reload();
  await expect(page.getByRole('button', { name: 'Edit Banana' })).toBeVisible();
  // The service worker must control the page before we can go offline.
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null);

  await context.setOffline(true);
  await page.reload();
  await expect(page.getByRole('button', { name: 'Edit Banana' })).toBeVisible();
  await page.getByRole('link', { name: 'Atlas', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Your Atlas' })).toBeVisible();
  await context.setOffline(false);
});

test('theme choice persists across reloads', async ({ page }) => {
  await onboard(page);
  await page.getByRole('link', { name: 'Me' }).click();
  await page.getByRole('radio', { name: 'Dark' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
});

test('Atlas separates collected cards from ones still to discover', async ({ page }) => {
  await onboard(page, ['Banana', 'Apple']);
  await page.getByRole('link', { name: 'Atlas', exact: true }).click();
  await page.getByRole('tab', { name: 'Collected' }).click();
  await expect(page.getByRole('button', { name: /, discovered\)$/ })).toHaveCount(2);
  await page.getByRole('tab', { name: 'To discover' }).click();
  await expect(page.getByRole('button', { name: /\(not discovered yet\)/ }).first()).toBeVisible();
  await expect(page.getByRole('button', { name: /, discovered\)$/ })).toHaveCount(0);
});

test('the app is light by default, even on a phone set to dark mode', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await onboard(page);
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await page.getByRole('link', { name: 'Me', exact: true }).click();
  await expect(page.getByRole('radio', { name: 'Light' })).toHaveAttribute('aria-checked', 'true');
});
