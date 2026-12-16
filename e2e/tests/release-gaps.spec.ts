import type { Locator, Page, Route } from '@playwright/test';
import { test, expect } from '../support/fixtures';
import { uniqueTitle } from '../support/builders';
import { controls, entries } from '../support/view';
import { trackRequests } from '../support/requests';

// Gap tests of Task 56 (handoff 226 section 4): US-012.9, US-012.6 in flight, US-014.4 lang and main.
// Expected texts and rules are literals of the spec, never imported from the page's copy module.
test.beforeEach(async ({ library }) => {
  await library.reset();
});

const RATING_PUT = /\/api\/v1\/books\/[^/]+\/rating$/;
const BOOK_DELETE = /\/api\/v1\/books\/[^/]+$/;
const STARS = [1, 2, 3, 4, 5] as const;

/** One request that the test holds until it decides how the real server answers it. */
interface HeldRequest {
  /** Requests of the page that reached the route. */
  arrived(): number;
  /** Lets the held request reach the real server, optionally with another body, and answers the page. */
  release(postData?: string): Promise<void>;
}

/**
 * Holds the first request of one method and path (the real server has not seen it yet) until `release()`.
 * Unlike `stubAnswer`, the answer is the real server's, so the page shows what the server returned.
 */
async function holdRequest(page: Page, method: string, pathEnd: RegExp): Promise<HeldRequest> {
  let count = 0;
  let held: Route | undefined;
  await page.route(/\/api\/v1\/books\/[^?#]+$/, async (route) => {
    if (route.request().method() !== method || !pathEnd.test(new URL(route.request().url()).pathname) || count > 0) {
      return route.fallback();
    }
    count += 1;
    held = route;
    return undefined;
  });
  return {
    arrived: () => count,
    async release(postData) {
      if (held === undefined) throw new Error('no held request');
      const route = held;
      held = undefined;
      await route.continue(postData === undefined ? undefined : { postData });
    },
  };
}

/** Every control of an entry that US-012.6 names: status control, rating radios, Clear rating, Delete. */
function allControls(page: Page, title: string): Locator[] {
  const c = controls(page, title);
  return [c.status, ...STARS.map(c.star), c.clear, c.remove];
}

test('US-012.9 AC-1: no entry holds a text field, a contenteditable element or a control to edit or rename', async ({ page, library }) => {
  const titles = [uniqueTitle('Alpha'), uniqueTitle('Beta'), uniqueTitle('Gamma')];
  await library.create({ title: titles[0], author: 'Author A' });
  await library.create({ title: titles[1], author: 'Author B', status: 'reading' });
  const done = await library.create({ title: titles[2], author: 'Author C', status: 'completed' });
  await library.rate(done.id, 4);
  await page.goto('/');
  await expect(entries(page)).toHaveCount(3);
  await expect(controls(page, titles[2]).star(4)).toBeChecked();
  for (const title of titles) {
    const entry = controls(page, title).entry;
    await expect(entry.locator('input[type="text"], textarea, [contenteditable]')).toHaveCount(0);
    for (const role of ['button', 'link', 'textbox', 'combobox', 'radio', 'checkbox', 'spinbutton', 'searchbox'] as const) {
      await expect(entry.getByRole(role, { name: /edit|rename/i })).toHaveCount(0);
    }
    await expect(entry.getByLabel(/edit|rename/i)).toHaveCount(0);
  }
});

test('US-012.9 AC-1: double-click and Enter on the title and on the author open no text field and send no request', async ({ page, library }) => {
  const title = uniqueTitle('Dbl');
  await library.create({ title, author: 'Dbl Author', status: 'reading' });
  const requests = trackRequests(page);
  await page.goto('/');
  const entry = controls(page, title).entry;
  await expect(entry).toBeVisible();
  const before = await page.locator('input[type="text"], textarea, [contenteditable]').count();
  for (const text of [title, 'Dbl Author']) {
    const shown = entry.getByText(text, { exact: true });
    await shown.dblclick();
    await page.keyboard.press('Enter');
    await expect(entry.locator('input[type="text"], textarea, [contenteditable]')).toHaveCount(0);
    await expect(shown).toBeVisible();
    await expect(shown).not.toHaveJSProperty('isContentEditable', true);
    expect(await page.evaluate(() => document.activeElement instanceof HTMLInputElement
      && document.activeElement.type === 'text')).toBe(false);
  }
  await expect(page.locator('input[type="text"], textarea, [contenteditable]')).toHaveCount(before); // the add form only
  expect(requests('PUT')).toHaveLength(0);
  expect(requests('POST')).toHaveLength(0);
  expect(requests('DELETE')).toHaveLength(0);
});

/** Tab stops inside one entry, in order, starting at its status control; stops when focus leaves the entry. */
async function tabStopsOf(page: Page, entry: Locator, first: Locator): Promise<string[]> {
  const stops: string[] = [];
  await first.focus();
  for (let i = 0; i < 12; i += 1) {
    const stop = await entry.evaluate((li) => {
      const active = document.activeElement as HTMLElement | null;
      if (active === null || !li.contains(active)) return null;
      const kind = active instanceof HTMLInputElement ? `radio ${active.value}` : active.tagName.toLowerCase();
      return `${kind}: ${active.getAttribute('aria-label') ?? active.textContent?.trim() ?? ''}`;
    });
    if (stop === null) break;
    stops.push(stop);
    await page.keyboard.press('Tab');
  }
  return stops;
}

test('US-012.9 AC-1: Tab visits only the status control, the rating radio, Clear rating (completed only) and Delete of an entry', async ({ page, library }) => {
  const plain = uniqueTitle('Plain');
  const rated = uniqueTitle('Rated');
  await library.create({ title: plain, author: 'P Author', status: 'reading' });
  const done = await library.create({ title: rated, author: 'R Author', status: 'completed' });
  await library.rate(done.id, 4);
  await page.goto('/');
  await expect(entries(page)).toHaveCount(2);
  await expect(controls(page, rated).star(4)).toBeChecked();
  const plainStops = await tabStopsOf(page, controls(page, plain).entry, controls(page, plain).status);
  expect(plainStops.sort()).toEqual([`select: Status of ${plain}`, `button: Delete ${plain}`].sort());
  const ratedStops = await tabStopsOf(page, controls(page, rated).entry, controls(page, rated).status);
  // One radio group is one tab stop: the checked radio.
  expect(ratedStops.sort()).toEqual([`select: Status of ${rated}`, `button: Delete ${rated}`,
    'radio 4: ', `button: Clear rating of ${rated}`].sort());
});

test('US-012.6 AC-1: while a rating request is in flight every control of the entry is disabled, afterwards the rating is the one the server returned', async ({ page, library }) => {
  const title = uniqueTitle('Rate flight');
  const book = await library.create({ title, author: 'F Author', status: 'completed' });
  await library.rate(book.id, 3);
  const held = await holdRequest(page, 'PUT', RATING_PUT);
  await page.goto('/');
  const c = controls(page, title);
  await expect(c.star(3)).toBeChecked();
  await expect(c.clear).toBeVisible();
  await c.star(2).click();
  await expect.poll(held.arrived).toBe(1);
  for (const control of allControls(page, title)) await expect(control).toBeDisabled();
  await held.release(JSON.stringify({ rating: 5 })); // the server answers with 5, the user chose 2
  await expect(c.entry).toContainText('Rating: 5 of 5');
  await expect(c.star(5)).toBeChecked();
  await expect(c.star(2)).not.toBeChecked();
  for (const control of allControls(page, title)) await expect(control).toBeEnabled();
  expect((await library.find(book.id))?.rating).toBe(5);
});

test('US-012.6 AC-1: while a delete request is in flight every control of the entry is disabled', async ({ page, library }) => {
  const title = uniqueTitle('Delete flight');
  const book = await library.create({ title, author: 'F Author', status: 'completed' });
  await library.rate(book.id, 4);
  const held = await holdRequest(page, 'DELETE', BOOK_DELETE);
  await page.goto('/');
  const c = controls(page, title);
  await expect(c.star(4)).toBeChecked();
  await c.remove.click();
  await page.getByRole('dialog', { name: 'Delete book' }).getByRole('button', { name: 'Delete', exact: true }).click();
  await expect.poll(held.arrived).toBe(1);
  for (const control of allControls(page, title)) await expect(control).toBeDisabled();
  await held.release();
  await expect(entries(page)).toHaveCount(0);
  expect(await library.find(book.id)).toBeNull();
});

test('US-014.4 AC-1: the document language is exactly en and the page has exactly one main landmark', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  expect(await page.evaluate(() => document.documentElement.getAttribute('lang'))).toBe('en');
  await expect(page.getByRole('main')).toHaveCount(1);
  await expect(page.getByRole('main').getByRole('heading', { level: 1, name: 'GloberBooks' })).toBeVisible();
});
