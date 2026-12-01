import type { Page } from '@playwright/test';

export async function onboard(page: Page, fruits: string[] = []) {
  await page.goto('/');
  await page.waitForURL('**/onboarding');
  await page.getByRole('button', { name: 'Let’s start' }).click();
  await page.getByLabel('Nickname').fill('Tester');
  await page.getByRole('button', { name: 'Continue' }).click();
  await page.getByRole('button', { name: 'Continue' }).click();
  for (const f of fruits) await page.getByRole('button', { name: f, exact: true }).click();
  await page.getByRole('button', { name: fruits.length ? /^Collect \d+ fruits?$/ : 'None yet, continue' }).click();
  await page.getByRole('button', { name: 'Start collecting' }).click();
  await page.waitForURL((u) => u.pathname === '/');
}

/** Counts every click the user makes, so the tap budget can be asserted. */
export async function countTaps(page: Page) {
  await page.evaluate(() => {
    (window as unknown as { __taps: number }).__taps = 0;
    document.addEventListener('click', () => (window as unknown as { __taps: number }).__taps++, true);
  });
  return () => page.evaluate(() => (window as unknown as { __taps: number }).__taps);
}


/** Tap through any queued full-screen celebrations. */
export async function dismissCelebrations(page: Page) {
  const layer = page.getByRole('alertdialog');
  for (let i = 0; i < 10 && (await layer.isVisible().catch(() => false)); i++) {
    // The dialog may be fading out (or auto-advance) between the check and the click.
    await layer.first().click({ timeout: 2000 }).catch(() => {});
    await page.waitForTimeout(400);
  }
}
