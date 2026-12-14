import type { Locator, Page } from '@playwright/test';
import { test, expect } from '../support/fixtures';
import { uniqueTitle } from '../support/builders';
import { controls, shownStatus } from '../support/view';

test.beforeEach(async ({ library }) => {
  await library.reset();
});

const confirmDialog = (page: Page) => page.getByRole('dialog', { name: 'Confirm status change' });

/** Presses Tab (or Shift+Tab) until the control has focus: the page is operated without pointer or direct focus. */
async function tabTo(page: Page, target: Locator, key = 'Tab'): Promise<void> {
  const focused = () => target.evaluate((el) => el === document.activeElement);
  for (let i = 0; i < 40; i += 1) {
    if (await focused()) return;
    await page.keyboard.press(key);
  }
  if (await focused()) return;
  throw new Error(`focus never reached the control with ${key}`);
}

test('US-014.2 AC-1, US-012.1, .3, .4: status change, rating, replacing, clearing and the confirmation work with the keyboard alone', async ({ page, library }) => {
  const title = uniqueTitle('Keyboard');
  const book = await library.create({ title, author: 'K Author' });
  await page.goto('/');
  const c = controls(page, title);
  await expect(c.entry).toBeVisible();
  await tabTo(page, c.status);
  await page.keyboard.press('c'); // type-ahead selects "Completed"
  await expect(shownStatus(c.entry, 'Completed')).toBeVisible();
  await tabTo(page, c.star(1));
  await page.keyboard.press('ArrowRight');
  await expect(c.entry).toContainText('Rating: 2 of 5');
  await tabTo(page, c.star(2));
  await page.keyboard.press('ArrowRight');
  await expect(c.entry).toContainText('Rating: 3 of 5');
  await tabTo(page, c.clear);
  await page.keyboard.press('Enter');
  await expect(c.entry).toContainText('Not rated');
  await tabTo(page, c.star(1), 'Shift+Tab');
  await page.keyboard.press('ArrowRight');
  await expect(c.entry).toContainText('Rating: 2 of 5');
  await tabTo(page, c.status, 'Shift+Tab');
  await page.keyboard.press('u'); // rated: the confirmation opens first
  const dialog = confirmDialog(page);
  await expect(dialog.getByRole('button', { name: 'Cancel' })).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(dialog.getByRole('button', { name: 'Continue' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(shownStatus(c.entry, 'Unread')).toBeVisible();
  await expect(c.status).toBeFocused();
  expect(await library.find(book.id)).toMatchObject({ status: 'unread', rating: null, date_completed: null });
});
