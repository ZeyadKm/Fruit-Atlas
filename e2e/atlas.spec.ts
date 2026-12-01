import { expect, test } from '@playwright/test';
import { dismissCelebrations, onboard } from './helpers';


test('filter the Atlas by family, see per-category progress, and keep it after reload', async ({ page }) => {
  await onboard(page, ['Orange', 'Lemon', 'Banana']);
  await page.getByRole('link', { name: 'Atlas', exact: true }).click();
  await page.getByRole('button', { name: /^Filter/ }).click();
  const citrus = page.getByRole('button', { name: /^Citrus 2\/\d+ discovered/ });
  await expect(citrus).toBeVisible();
  await citrus.click();
  await page.getByRole('button', { name: /^Show \d+ fruits?$/ }).click();
  await expect(page.getByRole('button', { name: 'Remove filter Citrus' })).toBeVisible();
  await expect(page.getByRole('button', { name: /^Banana/ })).toHaveCount(0);
  await expect(page.getByRole('button', { name: /^Orange \(common, discovered\)/ })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('button', { name: 'Remove filter Citrus' })).toBeVisible();
  await page.getByRole('button', { name: 'Remove filter Citrus' }).click();
  await expect(page.getByRole('button', { name: /^Banana/ })).toBeVisible();
});

test('every fruit page shows its name, fun facts and nutrition, discovered or not', async ({ page }) => {
  await onboard(page, ['Mango']);
  await page.goto('/atlas/mango');
  await expect(page.getByRole('heading', { name: 'Mango', level: 1 })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Fun facts' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Nutrition' })).toBeVisible();
  await expect(page.getByText('per 100 g, raw')).toBeVisible();
  await expect(page.getByRole('rowheader', { name: 'Vitamin C' })).toBeVisible();

  await page.goto('/atlas/durian');
  await expect(page.getByRole('heading', { name: 'Durian', level: 1 })).toBeVisible();
  await expect(page.getByText('Not discovered yet')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Fun facts' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Nutrition' })).toBeVisible();
  await page.getByRole('button', { name: 'Try Next list', pressed: false }).click();
  await expect(page.getByRole('button', { name: 'Try Next list', pressed: true })).toBeVisible();
});

test('searching the Atlas reveals a name but keeps the silhouette', async ({ page }) => {
  await onboard(page);
  await page.getByRole('link', { name: 'Atlas', exact: true }).click();
  await page.getByLabel('Search the Atlas').fill('durian');
  await page.getByRole('button', { name: /^Durian \(not discovered yet\)/ }).click();
  await expect(page.getByRole('heading', { name: 'Durian', level: 1 })).toBeVisible();
  await expect(page.getByText('Not discovered yet')).toBeVisible();
});

test('avoided fruits leave the completion total', async ({ page }) => {
  await onboard(page);
  await page.getByRole('link', { name: 'Atlas', exact: true }).click();
  const total = await page.getByText(/of \d+ discovered \(/).textContent();
  const before = Number(total!.match(/of (\d+)/)![1]);
  await page.goto('/atlas/kiwi');
  await page.getByRole('button', { name: /Hide from suggestions/ }).click();
  await expect(page.getByText('Hidden by you')).toBeVisible();
  await page.getByRole('link', { name: 'Atlas', exact: true }).click();
  await expect(page.getByText(new RegExp(`of ${before - 1} discovered`))).toBeVisible();
  await page.getByRole('link', { name: 'Me' }).click();
  await expect(page.getByRole('button', { name: /Fruits I avoid/ })).toContainText('1 hidden');
});

test('custom fruits can be logged but do not count toward completion', async ({ page }) => {
  await onboard(page);
  await page.getByRole('button', { name: 'Log a fruit' }).click();
  await page.getByLabel('Search fruits').fill('Grandma plum');
  await page.getByRole('radio', { name: 'Purple' }).or(page.getByRole('radio', { name: 'Blue & purple' })).click();
  await page.getByRole('button', { name: 'Add “Grandma plum”' }).click();
  await expect(page.getByText('Your own fruit')).toBeVisible();
  await page.getByRole('button', { name: /^Add Grandma plum/ }).click();
  await expect(page.getByRole('alertdialog')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Edit Grandma plum' })).toBeVisible();
  await expect(page.getByRole('link', { name: /Your Atlas/ })).toContainText('0');
  await page.getByRole('link', { name: 'Atlas', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Your own fruits' })).toBeVisible();
});

test('a rating and note show up on the fruit page', async ({ page }) => {
  await onboard(page, ['Apple']);
  await page.getByRole('button', { name: 'Log Apple' }).click();
  await page.getByRole('button', { name: '+ Rate it or add a note' }).click();
  await page.getByRole('radio', { name: '4 stars' }).click();
  await page.getByLabel('Note').fill('Crisp Honeycrisp from the market');
  await page.getByRole('button', { name: 'Add Apple' }).click();
  await expect(page.getByText('Apple logged')).toBeVisible();
  await dismissCelebrations(page);
  await page.goto('/atlas/apple');
  await expect(page.getByLabel('You and Apple')).toContainText('4.0');
  await expect(page.getByText('“Crisp Honeycrisp from the market”')).toBeVisible();
});
