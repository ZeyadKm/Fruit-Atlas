import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { dismissCelebrations, onboard } from './helpers';

async function audit(page: Page, label: string) {
  // Let entrance animations settle so contrast is measured on final colours.
  await page.waitForTimeout(700);
  const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
  const serious = results.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
  const summary = serious.map((v) => `${v.id}: ${v.help} → ${v.nodes.slice(0, 3).map((n) => n.target.join(' ')).join(' | ')}`);
  expect(summary, `${label} has serious accessibility violations`).toEqual([]);
}

for (const theme of ['light', 'dark'] as const) {
  test(`core screens have no serious accessibility violations (${theme})`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: theme });
    await page.goto('/');
    await page.waitForURL('**/onboarding');
    await audit(page, 'Onboarding welcome');
    await onboard(page, ['Banana', 'Apple', 'Mango']);
    if (theme === 'dark') {
      // Light is the default whatever the phone says; dark is chosen in Me.
      await page.getByRole('link', { name: 'Me', exact: true }).click();
      await page.getByRole('radio', { name: 'Dark' }).click();
      await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
      await page.getByRole('link', { name: 'Today', exact: true }).click();
    }
    await audit(page, 'Today');

    await page.getByRole('button', { name: 'Log Banana' }).click();
    await audit(page, 'Log sheet');
    await page.getByRole('button', { name: 'Add Banana' }).click();
    await dismissCelebrations(page);

    await page.getByRole('link', { name: 'Atlas', exact: true }).click();
    await audit(page, 'Atlas');
    await page.getByRole('button', { name: /^Filter/ }).click();
    await audit(page, 'Atlas filters');
    await page.keyboard.press('Escape');

    await page.goto('/atlas/mango');
    await audit(page, 'Fruit detail');
    await page.goto('/atlas/durian');
    await audit(page, 'Undiscovered fruit detail');

    for (const [link, label] of [
      ['Badges', 'Badges'],
      ['Me', 'Me'],
    ] as const) {
      await page.getByRole('link', { name: link, exact: true }).click();
      await audit(page, label);
    }
    await page.getByRole('link', { name: /^Your progress/ }).click();
    await audit(page, 'Progress');
    await page.goto('/history');
    await audit(page, 'History');
  });
}
