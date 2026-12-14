import type { Page } from '@playwright/test';
import { test, expect } from '../support/fixtures';
import { uniqueTitle } from '../support/builders';
import { TEXTS, fail, stubAnswer, type Answer } from '../support/answers';
import { controls, entries, listStatus, messages } from '../support/view';
import { countMessageUpdates, fillBook, form } from '../support/pages';

test.beforeEach(async ({ library }) => {
  await library.reset();
});

// Expected texts are literals of the spec (Section 5.9, US-013), never imported from the page's copy module.
const ADD = /\/api\/v1\/books$/;
const STATUS_PUT = /\/status$/;
const LIST = /\/api\/v1\/books$/;
const TIMEOUT_MS = 15_000;

test('US-013.6 AC-3: an add with no complete response is abandoned at 15 s, controls are enabled and the unreachable text shows', async ({ page, library }) => {
  await page.clock.install();
  const stub = await stubAnswer(page, 'POST', ADD, { abort: true }, 'hang');
  await page.goto('/');
  const title = uniqueTitle('Timeout add');
  await fillBook(page, title, 'T Author', 'reading');
  await form(page).add.click();
  await expect(form(page).add).toBeDisabled();
  await expect.poll(stub.arrived).toBe(1);
  await page.clock.fastForward(TIMEOUT_MS - 1000);
  await expect(form(page).add).toBeDisabled();
  await expect(messages(page)).toHaveText('');
  await page.clock.fastForward(1000);
  await expect(messages(page)).toHaveText(TEXTS.noResponse);
  await expect(form(page).add).toBeEnabled();
  await expect(form(page).title).toBeFocused();
  await expect(form(page).title).toHaveValue(title);
  await expect(form(page).author).toHaveValue('T Author');
  await expect(form(page).status).toHaveValue('reading');
  expect((await library.list()).total).toBe(0);
});

test('US-013.6 AC-3: a status change with no complete response is abandoned at 15 s and the entry control is enabled again', async ({ page, library }) => {
  await page.clock.install();
  const title = uniqueTitle('Timeout status');
  const book = await library.create({ title, author: 'T Author' });
  const stub = await stubAnswer(page, 'PUT', STATUS_PUT, { abort: true }, 'hang');
  await page.goto('/');
  const c = controls(page, title);
  await c.status.focus();
  await c.status.selectOption('reading');
  await expect(c.status).toBeDisabled();
  await expect(c.remove).toBeDisabled();
  await expect.poll(stub.arrived).toBe(1);
  await page.clock.fastForward(TIMEOUT_MS);
  await expect(c.entry.getByText(TEXTS.noResponse, { exact: true })).toBeVisible();
  await expect(c.status).toBeEnabled();
  await expect(c.remove).toBeEnabled();
  await expect(c.status).toHaveValue('unread');
  expect((await library.find(book.id))?.status).toBe('unread');
});

test('US-013.6 AC-3: a list load with no complete response is abandoned at 15 s and Try again repeats it', async ({ page, library }) => {
  await page.clock.install();
  await library.create({ title: uniqueTitle('Timeout list'), author: 'T Author' });
  const stub = await stubAnswer(page, 'GET', LIST, { abort: true }, 'hang');
  await page.goto('/');
  await expect(listStatus(page)).toHaveText('Loading your books…');
  await expect.poll(stub.arrived).toBe(1);
  await page.clock.fastForward(TIMEOUT_MS);
  await expect(listStatus(page)).toHaveText(TEXTS.noResponse);
  await expect(page.getByRole('button', { name: 'Try again' })).toBeVisible();
  await expect(entries(page)).toHaveCount(0);
  await page.getByRole('button', { name: 'Try again' }).click();
  await expect(entries(page)).toHaveCount(1);
});

/** Failures whose outcome reaches the page-level Messages area. */
const PAGE_LEVEL: Array<{ name: string; answer: Answer; text: string }> = [
  { name: 'LIBRARY_FULL', answer: fail(409, 'LIBRARY_FULL'), text: TEXTS.full },
  { name: 'INTERNAL_ERROR', answer: fail(500, 'INTERNAL_ERROR'), text: TEXTS.generic },
  { name: 'MALFORMED_REQUEST', answer: fail(400, 'MALFORMED_REQUEST'), text: TEXTS.requestFailed },
  { name: 'FORBIDDEN', answer: fail(403, 'FORBIDDEN'), text: TEXTS.host },
  { name: 'not JSON', answer: { status: 500, body: 'plain text' }, text: TEXTS.generic },
  { name: 'unknown code', answer: fail(500, 'SOMETHING_NEW'), text: TEXTS.generic },
  { name: 'no response', answer: { abort: true }, text: TEXTS.noResponse },
  { name: 'VALIDATION_ERROR without usable details', answer: fail(400, 'VALIDATION_ERROR', []), text: TEXTS.requestFailed },
];

for (const { name, answer, text } of PAGE_LEVEL) {
  test(`US-013.4 AC-4: ${name} causes exactly one replacement of the Messages text between arrival and end of handling`, async ({ page }) => {
    const stub = await stubAnswer(page, 'POST', ADD, answer, 'hold');
    const updates = await countMessageUpdates(page);
    await page.goto('/');
    await fillBook(page, uniqueTitle('One update'), 'U Author');
    await form(page).add.click();
    await expect.poll(stub.arrived).toBe(1);
    await expect(form(page).add).toBeDisabled();
    const before = await updates(); // the clearing at the start of the action is already behind us
    await stub.release(); // the arrival of the outcome
    await expect(messages(page)).toHaveText(text);
    await expect(form(page).add).toBeEnabled();
    await expect(form(page).title).toBeFocused();
    expect(await updates() - before).toBe(1);
  });
}

test('US-013.4 AC-4: the timeout outcome (the clock tick) causes exactly one replacement of the Messages text', async ({ page }) => {
  await page.clock.install();
  const stub = await stubAnswer(page, 'POST', ADD, { abort: true }, 'hang');
  const updates = await countMessageUpdates(page);
  await page.goto('/');
  await fillBook(page, uniqueTitle('Tick'), 'U Author');
  await form(page).add.click();
  await expect.poll(stub.arrived).toBe(1);
  const before = await updates();
  await page.clock.fastForward(TIMEOUT_MS);
  await expect(messages(page)).toHaveText(TEXTS.noResponse);
  await expect(form(page).add).toBeEnabled();
  expect(await updates() - before).toBe(1);
});

/** Counts the replacements of the text of the entry message slots (installed before `goto`). */
async function countEntryUpdates(page: Page): Promise<() => Promise<number>> {
  await page.addInitScript(() => {
    const w = window as unknown as { __entryUpdates: number };
    w.__entryUpdates = 0;
    new MutationObserver((records) => {
      for (const record of records) {
        const node = record.target.nodeType === 1 ? (record.target as Element) : record.target.parentElement;
        if (node?.classList.contains('entry-message')) w.__entryUpdates += 1;
      }
    }).observe(document, { childList: true, characterData: true, subtree: true });
  });
  return () => page.evaluate(() => (window as unknown as { __entryUpdates: number }).__entryUpdates);
}

for (const { name, answer, text } of [
  { name: 'INTERNAL_ERROR', answer: fail(500, 'INTERNAL_ERROR'), text: TEXTS.generic },
  { name: 'no response', answer: { abort: true } as Answer, text: TEXTS.noResponse },
]) {
  test(`US-013.4 AC-4: a failed status change (${name}) causes exactly one replacement of the entry message text`, async ({ page, library }) => {
    const title = uniqueTitle('Entry update');
    await library.create({ title, author: 'E Author' });
    const stub = await stubAnswer(page, 'PUT', STATUS_PUT, answer, 'hold');
    const updates = await countEntryUpdates(page);
    await page.goto('/');
    const c = controls(page, title);
    await c.status.focus();
    await c.status.selectOption('reading');
    await expect.poll(stub.arrived).toBe(1);
    await expect(c.status).toBeDisabled();
    const before = await updates();
    await stub.release();
    await expect(c.entry.getByText(text, { exact: true })).toBeVisible();
    await expect(c.status).toBeEnabled();
    await expect(c.status).toBeFocused();
    expect(await updates() - before).toBe(1);
  });
}
