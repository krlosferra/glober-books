import type { Locator, Page } from '@playwright/test';
import { test, expect } from '../support/fixtures';
import { entries } from '../support/view';
import { duplicate, fillBook, form } from '../support/pages';

// Task 52: the cut-list measurements (US-010.9) and the layout checks at 320 CSS px (US-014.4, US-014.6).

const BATCH = 10;
const BOOKS = 'http://127.0.0.1:18080/api/v1/books';
const JSON_HEADERS = { 'Content-Type': 'application/json' };

// The 5,000-book seed and clean-up go through Node's fetch, not the `request` fixture: the fixture records every
// call in the trace, and tearing down ten thousand recorded calls outlasted a 15-minute timeout.
async function call(method: string, url: string, expected: number, data?: unknown): Promise<Response> {
  const response = await fetch(url, { method, headers: JSON_HEADERS, body: data === undefined ? undefined : JSON.stringify(data) });
  if (response.status !== expected) throw new Error(`${method} ${url} answered ${response.status}`);
  return response;
}

/** Runs `count` tasks in concurrent batches of `BATCH`. */
async function inBatches(count: number, task: (index: number) => Promise<unknown>): Promise<void> {
  for (let from = 0; from < count; from += BATCH) {
    await Promise.all(Array.from({ length: Math.min(BATCH, count - from) }, (_, k) => task(from + k)));
  }
}

/** Typical size: a title and an author of ordinary length (US-010.9, "books of typical size"). */
async function seedTypical(count: number): Promise<void> {
  await inBatches(count, (i) => {
    const n = String(i).padStart(5, '0');
    return call('POST', BOOKS, 201, { title: `Typical title ${n} of a library book`, author: `Typical Author ${n}` });
  });
}

/** Empties the library through the API. */
async function clearLibrary(): Promise<void> {
  const { books } = (await (await call('GET', BOOKS, 200)).json()) as { books: Array<{ id: string }> };
  await inBatches(books.length, (i) => call('DELETE', `${BOOKS}/${encodeURIComponent(books[i].id)}`, 200));
}

/**
 * Loads the page and returns the milliseconds from the start of the `load` event until the list holds
 * `expected` items (negative when the list was complete before `load` ended). Measured in the page, with a
 * MutationObserver on the list, so test-runner round trips do not count.
 */
async function msAfterLoad(page: Page, expected: number): Promise<number> {
  await page.addInitScript((n) => {
    const w = window as unknown as { __completeAt?: number };
    const check = () => {
      if (w.__completeAt === undefined && document.getElementById('book-list')?.childElementCount === n) {
        w.__completeAt = performance.now();
      }
    };
    new MutationObserver(check).observe(document, { childList: true, subtree: true });
  }, expected);
  await page.goto('/', { waitUntil: 'load' });
  await expect(page.locator('#book-list > li')).toHaveCount(expected, { timeout: 120_000 });
  return page.evaluate(() => {
    const nav = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming;
    const done = (window as unknown as { __completeAt?: number }).__completeAt;
    if (done === undefined) throw new Error('the list never reached the expected size');
    return Math.round(done - nav.loadEventStart);
  });
}

test.describe('US-010.9 measurements', () => {
  test.describe.configure({ timeout: 900_000 }); // seeding and clearing 5,000 books through the API dominates
  test.beforeEach(clearLibrary);
  test.afterEach(clearLibrary);

  test('US-010.9: with 1,000 typical books all entries are present 1,000 ms after the load event (recorded once)', async ({ page }, testInfo) => {
    await seedTypical(1000);
    const ms = await msAfterLoad(page, 1000);
    testInfo.annotations.push({ type: 'US-010.9 ms after load (1,000 typical books)', description: String(ms) });
    console.log(`US-010.9: 1,000 typical entries complete ${ms} ms after the load event`);
    expect(ms, 'all 1,000 entries present within 1,000 ms after the load event').toBeLessThanOrEqual(1000);
  });

  test('US-010.9 @slow: with 5,000 typical books the time until all entries are present is recorded, with no threshold', async ({ page }, testInfo) => {
    await seedTypical(5000);
    const ms = await msAfterLoad(page, 5000);
    testInfo.annotations.push({ type: 'US-010.9 ms after load (5,000 typical books, no threshold)', description: String(ms) });
    console.log(`US-010.9: 5,000 typical entries complete ${ms} ms after the load event (recorded, no threshold)`);
    await expect(page.getByText('5000 books', { exact: true })).toBeVisible();
  });
});

// The worst cases of BR-006 and the hostile texts of US-014.6 (the same four as the safe-rendering suite).
const MARKS = Array.from({ length: 8 }, (_, i) => String.fromCodePoint(0x300 + i)).join('');
/** `length` code points made of base characters each followed by 8 combining marks. */
function combining(length: number): string {
  const unit = `x${MARKS}`;
  const rest = length % 9;
  return unit.repeat(Math.floor(length / 9)) + (rest === 0 ? '' : `x${MARKS.slice(0, rest - 1)}`);
}
const CASES = [
  { name: 'script and image markup', title: '<script>alert(1)</script>', author: '<img src=x onerror=alert(1)>' },
  { name: 'quotes and ampersands', title: `"double" 'single' & &amp; &lt;b&gt;`, author: `a & b "c" 'd'` },
  { name: 'an unbroken word of 500 code points', title: 'W'.repeat(500), author: 'A'.repeat(200) },
  { name: 'base characters each followed by 8 combining marks', title: combining(500), author: combining(200) },
] as const;

const noHorizontalScroll = (page: Page) => page.evaluate(() => ({
  page: document.documentElement.scrollWidth, body: document.body.scrollWidth, inner: window.innerWidth }));

/** The inner box lies inside the outer one horizontally; also vertically when `vertical` (F-45-1: a dialog may clip by design). */
async function expectInside(inner: Locator, outer: Locator, what: string, vertical: boolean): Promise<void> {
  const a = await inner.boundingBox();
  const b = await outer.boundingBox();
  expect(a !== null && b !== null, `${what}: both boxes exist`).toBe(true);
  expect(a!.x, `${what}: left`).toBeGreaterThanOrEqual(b!.x - 1);
  expect(a!.x + a!.width, `${what}: right`).toBeLessThanOrEqual(b!.x + b!.width + 1);
  if (!vertical) return;
  expect(a!.y, `${what}: top`).toBeGreaterThanOrEqual(b!.y - 1);
  expect(a!.y + a!.height, `${what}: bottom`).toBeLessThanOrEqual(b!.y + b!.height + 1);
}

/**
 * The element does not scroll horizontally: its content fits its own box (+1 px tolerance). Unlike a bounding box,
 * this fails when an unbroken word spills out of a container (F-52-1).
 */
async function expectNoOverflow(target: Locator, what: string): Promise<void> {
  const { scroll, client } = await target.evaluate((el) => ({ scroll: el.scrollWidth, client: el.clientWidth }));
  expect(scroll, `${what}: scrollWidth ${scroll} within clientWidth ${client}`).toBeLessThanOrEqual(client + 1);
}

/** Every button of the dialog is visible, enabled and on screen; the Cancel button closes it. */
async function expectButtonsOperable(page: Page, dialog: Locator): Promise<void> {
  for (const button of await dialog.getByRole('button').all()) {
    await expect(button).toBeVisible();
    await expect(button).toBeEnabled();
    await expect(button).toBeInViewport({ ratio: 1 });
  }
  await dialog.getByRole('button', { name: 'Cancel' }).click();
  await expect(dialog).toBeHidden();
}

test.describe('US-014.4 and US-014.6 at 320 CSS px', () => {
  test.beforeEach(async ({ library, page }) => {
    await library.reset();
    await page.setViewportSize({ width: 320, height: 700 });
  });

  test('US-014.4 @mobile: the empty state and a plain list do not scroll horizontally at 320 px', async ({ page, library }) => {
    await page.goto('/');
    await expect(page.locator('#list-status')).not.toHaveText('');
    expect((await noHorizontalScroll(page)).page).toBeLessThanOrEqual(320);
    await library.create({ title: 'Plain title', author: 'Plain author', status: 'completed' });
    await page.reload();
    await expect(entries(page)).toHaveCount(1);
    const widths = await noHorizontalScroll(page);
    expect(widths.inner).toBe(320);
    expect(widths.page, 'document scroll width').toBeLessThanOrEqual(320);
    expect(widths.body, 'body scroll width').toBeLessThanOrEqual(320);
  });

  test('US-014.4, US-014.6 @mobile: the four worst-case books together keep the page and every item free of horizontal overflow', async ({ page, library }) => {
    for (const { title, author } of CASES) await library.create({ title, author, status: 'completed' });
    await page.goto('/');
    await expect(entries(page)).toHaveCount(CASES.length);
    const widths = await noHorizontalScroll(page);
    expect(widths.page, 'document scroll width').toBeLessThanOrEqual(320);
    expect(widths.body, 'body scroll width').toBeLessThanOrEqual(320);
    for (const item of await entries(page).all()) {
      for (const part of ['.entry-title', '.entry-author']) await expectInside(item.locator(part), item, part, true);
      for (const control of [item.getByRole('combobox'), item.getByRole('button', { name: /^Delete / })]) {
        await expect(control).toBeVisible();
        await expect(control).toBeEnabled();
        await expectInside(control, item, 'control', true);
      }
    }
  });

  for (const { name, title, author } of CASES) {
    test(`US-014.6 @mobile: ${name} stays inside its list item and inside each dialog, and the buttons stay operable`, async ({ page, library }) => {
      const book = await library.create({ title, author, status: 'completed' });
      await library.rate(book.id, 3);
      await page.goto('/');
      const item = entries(page).first();
      await expect(item).toBeVisible();
      await expectInside(item.locator('.entry-title'), item, 'list title', true);
      await expectInside(item.locator('.entry-author'), item, 'list author', true);
      for (const part of ['.entry-title', '.entry-author']) await expectNoOverflow(item.locator(part), `list ${part}`);
      await expectNoOverflow(item, 'list entry');

      await item.getByRole('combobox').selectOption('unread');
      const status = page.getByRole('dialog', { name: 'Confirm status change' });
      await expect(status).toBeVisible();
      await expectInside(page.locator('#status-text'), status, 'status dialog text', false);
      await expectNoOverflow(page.locator('#status-text'), 'status dialog text');
      await expectNoOverflow(status, 'status dialog');
      await expectButtonsOperable(page, status);

      await item.getByRole('button', { name: /^Delete / }).click();
      const remove = page.getByRole('dialog', { name: 'Delete book' });
      await expect(remove).toBeVisible();
      await expectInside(page.locator('#delete-text'), remove, 'delete dialog text', false);
      await expectNoOverflow(page.locator('#delete-text'), 'delete dialog text');
      await expectNoOverflow(remove, 'delete dialog');
      await expectButtonsOperable(page, remove);

      await fillBook(page, title, author);
      await form(page).add.click();
      const dialog = duplicate(page).dialog;
      await expect(dialog).toBeVisible();
      for (const id of ['duplicate-title', 'duplicate-author', 'duplicate-text']) {
        await expectInside(page.locator(`#${id}`), dialog, id, false);
        await expectNoOverflow(page.locator(`#${id}`), id);
      }
      await expectNoOverflow(dialog, 'duplicate dialog');
      await expectButtonsOperable(page, dialog);
      const widths = await noHorizontalScroll(page);
      expect(widths.page, 'document scroll width after the dialogs').toBeLessThanOrEqual(320);
    });
  }
});
