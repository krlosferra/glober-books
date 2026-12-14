import type { Page } from '@playwright/test';
import { test, expect } from '../support/fixtures';
import { uniqueTitle } from '../support/builders';
import { RAW_ERROR, TEXTS, fail, stubAnswer, wireBook, type Answer } from '../support/answers';
import { failLists } from '../support/stubs';
import { controls, entries, listStatus, messages } from '../support/view';
import { duplicate, fillBook, form } from '../support/pages';

test.beforeEach(async ({ library }) => {
  await library.reset();
});

// Expected texts are literals of the spec (Section 5.9, US-013), never imported from the page's copy module.
const ADD = /\/api\/v1\/books$/;
const STATUS_PUT = /\/status$/;
const RATING_PUT = /\/rating$/;
const html = { status: 500, body: '<html><body>Internal Server Error</body></html>' } as const;
const noCode = { status: 500, body: JSON.stringify({ error: RAW_ERROR, timestamp: 'x' }) } as const;
const notString = { status: 500, body: JSON.stringify({ error: RAW_ERROR, code: 500 }) } as const;
const unknown = fail(500, 'SOMETHING_NEW');
const array = { status: 500, body: '[]' } as const;
const wrongShape = { status: 201, body: '{"id":"x"}' } as const;
const REQUEST_CODES: Array<[string, number]> = [['MALFORMED_REQUEST', 400], ['UNSUPPORTED_MEDIA_TYPE', 415],
  ['NOT_ACCEPTABLE', 406], ['METHOD_NOT_ALLOWED', 405], ['NOT_FOUND', 404], ['PAYLOAD_TOO_LARGE', 413]];

/** The page-level outcomes of a failed add: text, kept input, focus on Title and nothing leaked. */
const ADD_CASES: Array<{ name: string; answer: Answer; text: string }> = [
  { name: 'LIBRARY_FULL', answer: fail(409, 'LIBRARY_FULL'), text: TEXTS.full },
  ...REQUEST_CODES.map(([code, status]) => ({ name: code, answer: fail(status, code), text: TEXTS.requestFailed })),
  { name: 'INVALID_HOST', answer: fail(400, 'INVALID_HOST'), text: TEXTS.host },
  { name: 'FORBIDDEN', answer: fail(403, 'FORBIDDEN'), text: TEXTS.host },
  { name: 'INTERNAL_ERROR', answer: fail(500, 'INTERNAL_ERROR'), text: TEXTS.generic },
  { name: 'not JSON (500 page)', answer: html, text: TEXTS.generic },
  { name: 'missing code', answer: noCode, text: TEXTS.generic },
  { name: 'code that is not a string', answer: notString, text: TEXTS.generic },
  { name: 'unknown code', answer: unknown, text: TEXTS.generic },
  { name: 'unknown code with status 400', answer: fail(400, 'SOMETHING_NEW'), text: TEXTS.generic },
  { name: 'body that is an array', answer: array, text: TEXTS.generic },
  { name: 'a 201 that is not a book', answer: wrongShape, text: TEXTS.generic },
  { name: 'DUPLICATE_BOOK without existing_book', answer: fail(409, 'DUPLICATE_BOOK'), text: TEXTS.generic },
  { name: 'VALIDATION_ERROR without details (CR-7)', answer: fail(400, 'VALIDATION_ERROR'), text: TEXTS.requestFailed },
  { name: 'VALIDATION_ERROR with details that is not an array (CR-7)', answer: fail(400, 'VALIDATION_ERROR', 'title'), text: TEXTS.requestFailed },
  { name: 'VALIDATION_ERROR with empty details (CR-7)', answer: fail(400, 'VALIDATION_ERROR', []), text: TEXTS.requestFailed },
  { name: 'VALIDATION_ERROR with only unusable entries (CR-7)', text: TEXTS.requestFailed, answer: fail(400, 'VALIDATION_ERROR', [
    { field: 'rating', message: 'm' }, { field: 'title', message: '' }, { field: 'author', message: 7 }, null, 5, { message: 'x' }]) },
];

for (const { name, answer, text } of ADD_CASES) {
  test(`US-013.1 AC-1, US-013.3: add answered with ${name} shows its 5.9 text, keeps input and shows nothing raw`, async ({ page, library }) => {
    await stubAnswer(page, 'POST', ADD, answer);
    await page.goto('/');
    const title = uniqueTitle('Matrix');
    await fillBook(page, title, 'Matrix Author', 'reading');
    await form(page).add.click();
    await expect(messages(page)).toHaveText(text);
    await expect(form(page).title).toBeFocused();
    await expect(form(page).title).toHaveValue(title);
    await expect(form(page).author).toHaveValue('Matrix Author');
    await expect(form(page).status).toHaveValue('reading');
    await expect(form(page).add).toBeEnabled();
    await expect(entries(page)).toHaveCount(0);
    await expect(page.locator('body')).not.toContainText('RAW-SERVER-TEXT');
    await expect(page.locator('body')).not.toContainText('Hidden.java');
    expect((await library.list()).total).toBe(0);
  });
}

test('US-013.1 AC-1: VALIDATION_ERROR with one usable and several unusable entries shows only the usable one', async ({ page }) => {
  await stubAnswer(page, 'POST', ADD, fail(400, 'VALIDATION_ERROR', [
    { field: 'title', message: '' }, { field: 'rating', message: 'ignored' }, { field: 'author', message: 'Author is not acceptable.' }]));
  await page.goto('/');
  await fillBook(page, uniqueTitle('Usable'), 'Some Author');
  await form(page).add.click();
  await expect(page.locator('#author-error')).toHaveText('Author is not acceptable.');
  await expect(page.locator('#title-error')).toBeHidden();
  await expect(form(page).author).toBeFocused();
  await expect(messages(page)).toHaveText('');
});

test('US-013.1 AC-1: INVALID_STATUS on add shows the Status text beside Status, keeps input and shows nothing raw', async ({ page }) => {
  await stubAnswer(page, 'POST', ADD, fail(400, 'INVALID_STATUS', [{ field: 'status', message: RAW_ERROR }]));
  await page.goto('/');
  const title = uniqueTitle('Invalid status');
  await fillBook(page, title, 'IS Author', 'completed');
  await form(page).add.click();
  await expect(page.locator('#status-error')).toHaveText(TEXTS.status);
  await expect(form(page).status).toBeFocused();
  await expect(form(page).title).toHaveValue(title);
  await expect(page.locator('body')).not.toContainText('RAW-SERVER-TEXT');
});

test('US-013.1 AC-1: DUPLICATE_BOOK opens the duplicate dialog with the existing book', async ({ page }) => {
  const title = uniqueTitle('Dup stub');
  await stubAnswer(page, 'POST', ADD, fail(409, 'DUPLICATE_BOOK', { existing_book: wireBook(title, 'Dup Author') }));
  await page.goto('/');
  await fillBook(page, title, 'Dup Author');
  await form(page).add.click();
  await expect(duplicate(page).dialog).toBeVisible();
  await expect(duplicate(page).dialog.getByText(title, { exact: true })).toBeVisible();
  await expect(duplicate(page).dialog.getByText('Reading', { exact: true })).toBeVisible();
  await expect(duplicate(page).dialog).not.toContainText('RAW-SERVER-TEXT');
});

test('US-013.2 AC-1: no response to an add shows the unreachable text and keeps input', async ({ page, library }) => {
  await stubAnswer(page, 'POST', ADD, { abort: true });
  await page.goto('/');
  const title = uniqueTitle('Offline');
  await fillBook(page, title, 'Off Author', 'completed');
  await form(page).add.click();
  await expect(messages(page)).toHaveText(TEXTS.noResponse);
  await expect(form(page).title).toHaveValue(title);
  await expect(form(page).status).toHaveValue('completed');
  await expect(form(page).add).toBeEnabled();
  expect((await library.list()).total).toBe(0);
});

/** Entry operations: the text appears beside the entry and the control keeps the last known value. */
const ENTRY_CASES: Array<{ name: string; answer: Answer; text: string }> = [
  { name: 'INVALID_STATUS', answer: fail(400, 'INVALID_STATUS', [{ field: 'status', message: RAW_ERROR }]), text: TEXTS.status },
  ...REQUEST_CODES.slice(0, 2).map(([code, status]) => ({ name: code, answer: fail(status, code), text: TEXTS.requestFailed })),
  { name: 'FORBIDDEN', answer: fail(403, 'FORBIDDEN'), text: TEXTS.host },
  { name: 'INTERNAL_ERROR', answer: fail(500, 'INTERNAL_ERROR'), text: TEXTS.generic },
  { name: 'not JSON', answer: html, text: TEXTS.generic },
  { name: 'missing code', answer: noCode, text: TEXTS.generic },
  { name: 'unknown code', answer: unknown, text: TEXTS.generic },
  { name: 'no response', answer: { abort: true }, text: TEXTS.noResponse },
];

for (const { name, answer, text } of ENTRY_CASES) {
  test(`US-013.1 AC-1, US-012.7: a status change answered with ${name} shows its text beside the entry and restores the control`, async ({ page, library }) => {
    const title = uniqueTitle('Entry');
    const book = await library.create({ title, author: 'E Author' });
    await stubAnswer(page, 'PUT', STATUS_PUT, answer);
    await page.goto('/');
    const c = controls(page, title);
    await c.status.focus();
    await c.status.selectOption('reading');
    await expect(c.entry.getByText(text, { exact: true })).toBeVisible();
    await expect(c.status).toHaveValue('unread');
    await expect(c.status).toBeEnabled();
    await expect(c.status).toBeFocused();
    await expect(page.locator('body')).not.toContainText('RAW-SERVER-TEXT');
    await expect(page.locator('body')).not.toContainText(book.id);
    expect((await library.find(book.id))?.status).toBe('unread');
  });
}

test('US-013.1 AC-1: INVALID_RATING shows its text beside the rating control; the rating stays as known', async ({ page, library }) => {
  const title = uniqueTitle('Bad rating');
  const book = await library.create({ title, author: 'R Author', status: 'completed' });
  await library.rate(book.id, 2);
  await stubAnswer(page, 'PUT', RATING_PUT, fail(400, 'INVALID_RATING', [{ field: 'rating', message: RAW_ERROR }]));
  await page.goto('/');
  const c = controls(page, title);
  await c.star(5).check();
  await expect(c.entry.getByText(TEXTS.rating, { exact: true })).toBeVisible();
  await expect(c.star(2)).toBeChecked();
  await expect(c.group).toBeVisible();
  await expect(page.locator('body')).not.toContainText('RAW-SERVER-TEXT');
});

test('US-013.1 AC-1: RATING_NOT_ALLOWED shows its text and reloads the entry from the server', async ({ page, library }) => {
  const title = uniqueTitle('Not allowed');
  await library.create({ title, author: 'N Author', status: 'completed' });
  await stubAnswer(page, 'PUT', RATING_PUT, fail(400, 'RATING_NOT_ALLOWED'));
  await page.goto('/');
  const c = controls(page, title);
  await c.star(3).check();
  await expect(c.entry.getByText(TEXTS.ratingNotAllowed, { exact: true })).toBeVisible();
  await expect(c.status).toHaveValue('completed');
  await expect(page.locator('body')).not.toContainText('RAW-SERVER-TEXT');
});

/** The list load: the same table with a "Try again" button and no entry. */
const LIST_CASES: Array<{ name: string; failure: Parameters<typeof failLists>[1]; text: string }> = [
  { name: 'INTERNAL_ERROR', failure: { kind: 'status', status: 500, code: 'INTERNAL_ERROR' }, text: TEXTS.generic },
  { name: 'MALFORMED_REQUEST', failure: { kind: 'status', status: 400, code: 'MALFORMED_REQUEST' }, text: TEXTS.requestFailed },
  { name: 'INVALID_HOST', failure: { kind: 'status', status: 400, code: 'INVALID_HOST' }, text: TEXTS.host },
  { name: 'FORBIDDEN', failure: { kind: 'status', status: 403, code: 'FORBIDDEN' }, text: TEXTS.host },
  { name: 'unknown code', failure: { kind: 'status', status: 500, code: 'SOMETHING_NEW' }, text: TEXTS.generic },
  { name: 'not JSON', failure: { kind: 'text', status: 502, body: '<html>Bad Gateway</html>' }, text: TEXTS.generic },
  { name: 'missing code', failure: { kind: 'text', status: 500, body: '{"error":"x"}' }, text: TEXTS.generic },
  { name: 'no response', failure: { kind: 'network' }, text: TEXTS.noResponse },
];

for (const { name, failure, text } of LIST_CASES) {
  test(`US-013.1 AC-1, US-010.7: a list load answered with ${name} shows its text and Try again`, async ({ page, library }) => {
    await library.create({ title: uniqueTitle('Listed'), author: 'L' });
    await failLists(page, failure);
    await page.goto('/');
    await expect(listStatus(page)).toHaveText(text);
    await expect(page.getByRole('button', { name: 'Try again' })).toBeVisible();
    await expect(entries(page)).toHaveCount(0);
    await page.getByRole('button', { name: 'Try again' }).click();
    await expect(entries(page)).toHaveCount(1);
    await expect(page.locator('body')).not.toContainText('RAW-SERVER-TEXT');
  });
}

async function bodyText(page: Page): Promise<string> {
  return page.locator('body').innerText();
}

test('US-013.5 AC-2: no raw error text, status, stack, URL or id is displayed after any kind of failure', async ({ page, library }) => {
  const title = uniqueTitle('Nothing raw');
  const book = await library.create({ title, author: 'Raw Author' });
  await stubAnswer(page, 'POST', ADD, fail(500, 'INTERNAL_ERROR'));
  await stubAnswer(page, 'PUT', STATUS_PUT, fail(500, 'INTERNAL_ERROR'));
  await page.goto('/');
  await fillBook(page, uniqueTitle('Raw add'), 'A');
  await form(page).add.click();
  await expect(messages(page)).toHaveText(TEXTS.generic);
  const c = controls(page, title);
  await c.status.focus();
  await c.status.selectOption('reading');
  await expect(c.entry.getByText(TEXTS.generic, { exact: true })).toBeVisible();
  const shown = await bodyText(page);
  for (const forbidden of ['RAW-SERVER-TEXT', 'Hidden.java', '/api/v1', book.id, 'HTTP', 'Exception', 'timestamp', '2026-03-14T12']) {
    expect(shown, `page text must not contain "${forbidden}"`).not.toContain(forbidden);
  }
  expect(shown).not.toMatch(/\b(500|409|400|404)\b/);
});
