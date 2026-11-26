import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { dismissCelebrations, onboard } from './helpers';

test('export a backup, erase the device, and restore it during onboarding', async ({ page }) => {
  await onboard(page, ['Banana', 'Kiwi']);
  await page.getByRole('button', { name: 'Log Kiwi' }).click();
  await page.getByRole('button', { name: 'Add Kiwi' }).click();
  await dismissCelebrations(page);
  await page.getByRole('link', { name: 'Me', exact: true }).click();

  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: /^Export a backup/ }).click()]);
  expect(download.suggestedFilename()).toMatch(/^fruits-atlas-\d{4}-\d{2}-\d{2}\.json$/);
  const path = await download.path();
  const backup = JSON.parse(readFileSync(path, 'utf8'));
  expect(backup.app).toBe('fruits-atlas');
  expect(backup.logs.length).toBe(3);

  await page.getByRole('button', { name: /^Start over/ }).click();
  await expect(page.getByRole('button', { name: 'Erase everything' })).toBeDisabled();
  await page.getByLabel('Type RESET to confirm').fill('reset');
  await page.getByRole('button', { name: 'Erase everything' }).click();
  await page.waitForURL('**/onboarding');

  await page.getByLabel('Backup file to restore').setInputFiles(path);
  await expect(page.getByText('Welcome back, Tester!')).toBeVisible();
  await expect(page.getByRole('button', { name: /Edit Kiwi/ })).toBeVisible();
  await expect(page.getByRole('link', { name: /Your Atlas/ })).toContainText('2');
});

test('importing merges with what is already here and shows a preview first', async ({ page }) => {
  await onboard(page, ['Apple']);
  await page.getByRole('link', { name: 'Me', exact: true }).click();
  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: /^Export a backup/ }).click()]);
  const path = await download.path();
  await page.getByLabel('Backup file').setInputFiles(path);
  await expect(page.getByRole('heading', { name: 'Restore this backup?' })).toBeVisible();
  await expect(page.getByText('Belongs to Tester · Level 1')).toBeVisible();
  await expect(page.getByText('0 entries aren’t on this device yet')).toBeVisible();
  await page.getByRole('button', { name: 'Merge with this device' }).click();
  await expect(page.getByText('Backup restored')).toBeVisible();
});

test('a file that is not a backup is rejected without changing anything', async ({ page }) => {
  await onboard(page);
  await page.getByRole('link', { name: 'Me', exact: true }).click();
  await page.getByLabel('Backup file').setInputFiles({ name: 'notes.json', mimeType: 'application/json', buffer: Buffer.from('{"hello":"world"}') });
  await expect(page.getByText('Couldn’t import')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Restore this backup?' })).toHaveCount(0);
});

test('reduced motion and sound settings are respected and saved', async ({ page }) => {
  await onboard(page);
  await page.getByRole('link', { name: 'Me', exact: true }).click();
  await page.getByRole('radiogroup', { name: 'Reduce motion' }).getByRole('radio', { name: 'On' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-motion', 'reduced');
  await page.getByText('Sound effects').click();
  await expect(page.getByRole('switch', { name: 'Sound effects' })).toBeChecked();
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-motion', 'reduced');
  await expect(page.getByRole('switch', { name: 'Sound effects' })).toBeChecked();
});
