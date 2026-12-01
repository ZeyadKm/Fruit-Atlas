import { expect, test } from '@playwright/test';
import { dismissCelebrations, onboard } from './helpers';

test('logging earns XP, and variety earns a bonus', async ({ page }) => {
  await onboard(page, ['Banana', 'Apple', 'Orange']);
  await expect(page.getByRole('button', { name: /Level 1 · Seedling/ })).toBeVisible();
  await page.getByRole('button', { name: 'Log Banana' }).click();
  await page.getByRole('button', { name: 'Add Banana' }).click();
  await expect(page.getByText('Banana logged · +10 XP')).toBeVisible();
  await page.getByRole('button', { name: 'Log Apple' }).click();
  await page.getByRole('button', { name: 'Add Apple' }).click();
  await page.getByRole('button', { name: 'Log Orange' }).click();
  await page.getByRole('button', { name: 'Add Orange' }).click();
  await expect(page.getByText('+10 for the serving · +15 variety bonus')).toBeVisible();

  await page.getByRole('button', { name: /\(How XP works\)$/ }).click();
  await expect(page.getByRole('heading', { name: 'How XP works' })).toBeVisible();
  await expect(page.getByText('Variety earns the most.')).toBeVisible();
});

test('a rare discovery levels you up and unlocks First Bite', async ({ page }) => {
  await onboard(page);
  await page.getByRole('button', { name: 'Log a fruit' }).click();
  await page.getByLabel('Search fruits').fill('dragon fruit');
  await page.getByRole('button', { name: /^Dragon Fruit/ }).click();
  await page.getByRole('button', { name: 'Add Dragon Fruit' }).click();
  const discovery = page.getByRole('alertdialog', { name: /New discovery: Dragon Fruit/ });
  await expect(discovery).toBeVisible();
  // A level reached by a discovery rides on the reveal instead of taking its own screen.
  await expect(discovery).toContainText(/Level \d+ reached/);
  await discovery.click();
  await expect(page.getByRole('alertdialog')).toHaveCount(0);
  // The log toast follows, with the badge as its note and an Undo.
  const status = page.getByRole('status', { name: 'Notifications' });
  await expect(status).toContainText('Dragon Fruit logged');
  await expect(status).toContainText(/Badge: First Bite|new badges/);
  await expect(status.getByRole('button', { name: 'Undo' })).toBeVisible();

  await page.getByRole('link', { name: 'Badges', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Badges', level: 1 })).toBeVisible();
  await page.getByRole('button', { name: /^First Bite/ }).click();
  await expect(page.getByText(/Earned today · \+25 XP/)).toBeVisible();
});

test('deleting the log that earned a badge asks first, and keeping it changes nothing', async ({ page }) => {
  await onboard(page);
  await page.getByRole('button', { name: 'Log a fruit' }).click();
  await page.getByRole('list', { name: 'Fruits' }).getByRole('button').first().click();
  await page.getByRole('button', { name: /^Add / }).click();
  await dismissCelebrations(page);
  await page.getByRole('button', { name: /^Edit / }).click();
  await page.getByRole('button', { name: 'Delete' }).click();
  await expect(page.getByRole('heading', { name: 'Remove a badge?' })).toBeVisible();
  await expect(page.getByRole('dialog', { name: 'Remove a badge?' })).toContainText('First Bite');
  await page.getByRole('button', { name: 'Keep it as it was' }).click();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('button', { name: /^Edit / })).toHaveCount(1);
});

test('daily goal, streak and vacation mode', async ({ page }) => {
  await onboard(page, ['Kiwi']);
  await page.getByRole('button', { name: '1 serving a day' }).click();
  await page.getByRole('button', { name: 'Log Kiwi' }).click();
  await page.getByRole('button', { name: 'Add Kiwi' }).click();
  await expect(page.getByRole('status', { name: 'Notifications' })).toContainText('Daily goal reached: 1 of 1');
  await expect(page.getByRole('group', { name: /1 of 1 servings today, goal reached/ })).toBeVisible();
  await expect(page.getByRole('button', { name: /^1-day streak/ })).toBeVisible();

  await page.getByRole('link', { name: 'Me', exact: true }).click();
  await page.getByRole('button', { name: '7 days' }).click();
  await expect(page.getByRole('button', { name: 'End vacation' })).toBeVisible();
  await page.getByRole('link', { name: 'Today', exact: true }).click();
  await expect(page.getByRole('button', { name: /on vacation/ })).toBeVisible();
});

test('progress shows done vs to-discover, the rainbow, regions, calendar and ideas', async ({ page }) => {
  await onboard(page, ['Banana', 'Strawberry']);
  await page.getByRole('button', { name: 'Log Strawberry' }).click();
  await page.getByRole('button', { name: 'Add Strawberry' }).click();
  await expect(page.getByText(/^Strawberry logged/)).toBeVisible();
  await page.goto('/progress');
  await expect(page.getByText('2 discovered')).toBeVisible();
  await expect(page.getByRole('img', { name: /Colours eaten this week: Red/ })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Around the world' })).toBeVisible();
  await expect(page.getByRole('button', { name: /\(Today: 1 servings\)/ })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Try next' })).toBeVisible();
  await page.getByRole('button', { name: /Green/ }).first().click();
  await expect(page.getByText('Green fruits in season now')).toBeVisible();
});

test('a weekly recap appears on the first open of a new week', async ({ page }) => {
  // Monday 30 Nov 2026; Saturday 28 Nov belongs to the previous week.
  await page.clock.setFixedTime(new Date(2026, 10, 30, 10, 0));
  await onboard(page, ['Mango']);
  await page.getByRole('button', { name: 'Log Mango' }).click();
  await page.getByRole('radio', { name: 'Sat' }).click();
  await page.getByRole('button', { name: 'Add Mango' }).click();
  await expect(page.getByRole('heading', { name: 'Your week, 23–29 Nov' })).toBeVisible();
  await page.getByRole('button', { name: 'See recap' }).click();
  await expect(page.getByRole('dialog', { name: 'Your week' })).toContainText('different fruits');
  await page.getByRole('button', { name: 'Done' }).click();
  await expect(page.getByRole('heading', { name: /23–29 Nov/ })).toHaveCount(0);
  await page.getByRole('link', { name: 'Me', exact: true }).click();
  await page.getByRole('button', { name: /^Weekly recaps/ }).click();
  await expect(page.getByRole('heading', { name: '23–29 Nov' })).toBeVisible();
});
