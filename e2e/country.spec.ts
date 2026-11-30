import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

test('onboarding asks where you are from, sets seasons, and Me can change it', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Let’s start' }).click();
  await page.getByLabel('Nickname').fill('Ana');
  await page.getByRole('button', { name: 'Continue' }).click();

  await expect(page.getByRole('heading', { name: 'Where are you from?' })).toBeVisible();
  // Pre-filled from the browser language (the test device is en-US).
  await expect(page.getByText('United States')).toBeVisible();
  await expect(page.getByText('Northern hemisphere seasons')).toBeVisible();
  // Let the step's fade-in finish so contrast is measured on final colours (as in a11y.spec.ts).
  await page.waitForTimeout(700);
  const axe = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
  expect(axe.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical').map((v) => v.id)).toEqual([]);

  await page.getByRole('button', { name: 'Change' }).click();
  await page.getByLabel('Search countries').fill('austral');
  await page.getByRole('button', { name: 'Australia' }).click();
  await expect(page.getByText('Southern hemisphere seasons')).toBeVisible();
  await page.getByRole('button', { name: 'Continue' }).click();
  await page.getByRole('button', { name: 'None yet, continue' }).click();
  await page.getByRole('button', { name: 'Start collecting' }).click();

  await page.getByRole('link', { name: 'Me', exact: true }).click();
  await expect(page.getByRole('button', { name: /Where you’re from.*Australia/ })).toBeVisible();
  await expect(page.getByRole('radiogroup', { name: 'Hemisphere' }).getByRole('radio', { name: 'Southern' })).toHaveAttribute('aria-checked', 'true');

  // Countries near the equator let you confirm the hemisphere.
  await page.getByRole('button', { name: /Where you’re from/ }).click();
  await page.getByRole('button', { name: 'Change' }).click();
  await page.getByLabel('Search countries').fill('brazil');
  await page.getByRole('button', { name: 'Brazil' }).click();
  await expect(page.getByText('Brazil sits near the equator')).toBeVisible();
});
