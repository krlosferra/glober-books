import AxeBuilder from '@axe-core/playwright';
import type { Locator, Page } from '@playwright/test';
import { test, expect } from '../support/fixtures';
import { uniqueTitle } from '../support/builders';
import { duplicate, failAdds, form } from '../support/pages';
import { chooseStatus, controls, entries, messages } from '../support/view';

// No bypassCSP anywhere: the scan runs under the application's own policy (Task 43, criterion 3),
// and the guard fixture stays active, so any CSP violation also fails these tests.
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'];

/** Scans the page and returns the serious and critical violations as readable strings. */
async function seriousViolations(page: Page): Promise<string[]> {
  const result = await new AxeBuilder({ page }).withTags(TAGS).analyze();
  expect(result.passes.length, 'axe ran and evaluated rules').toBeGreaterThan(0);
  return result.violations
    .filter((v) => v.impact === 'serious' || v.impact === 'critical')
    .map((v) => `${v.id} (${v.impact}): ${v.nodes.map((n) => n.target.join(' ')).join(' | ')}`);
}

/** Every form control, button and the lists' controls must have a non-empty accessible name. */
async function unlabelledControls(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const missing: string[] = [];
    const selector = 'input, select, textarea, button, dialog';
    for (const el of Array.from(document.querySelectorAll<HTMLElement>(selector))) {
      if ((el as HTMLInputElement).type === 'hidden') continue;
      const labels = (el as HTMLInputElement).labels ? Array.from((el as HTMLInputElement).labels!) : [];
      const named = [el.getAttribute('aria-label'), el.getAttribute('aria-labelledby'),
        ...labels.map((l) => l.textContent), el.tagName === 'BUTTON' ? el.textContent : null]
        .some((v) => v !== null && v.trim() !== '');
      if (!named) missing.push(el.id || el.tagName);
    }
    return missing;
  });
}

let titles: string[];

test.beforeEach(async ({ library }) => {
  await library.reset();
  titles = [uniqueTitle('Axe A'), uniqueTitle('Axe B'), uniqueTitle('Axe C')];
  await library.create({ title: titles[0], author: 'Author A' });
  await library.create({ title: titles[1], author: 'Author B', status: 'reading' });
  const done = await library.create({ title: titles[2], author: 'Author C', status: 'completed' });
  await library.rate(done.id, 4);
});

test('US-014.1 AC-1, US-014.2: data state with three books, one completed and rated, has no serious or critical violation', async ({ page }) => {
  await page.goto('/');
  await expect(entries(page)).toHaveCount(3);
  await expect(controls(page, titles[2]).star(4)).toBeChecked();
  expect(await seriousViolations(page)).toEqual([]);
  expect(await unlabelledControls(page)).toEqual([]);
});

test('US-014.1 AC-2: add form with two field errors has no serious or critical violation', async ({ page }) => {
  await page.goto('/');
  await expect(entries(page)).toHaveCount(3);
  await form(page).add.click();
  await expect(page.locator('#title-error')).toBeVisible();
  await expect(page.locator('#author-error')).toBeVisible();
  expect(await seriousViolations(page)).toEqual([]);
  expect(await unlabelledControls(page)).toEqual([]);
});

test('US-014.1 AC-3: duplicate dialog open has no serious or critical violation', async ({ page }) => {
  await page.goto('/');
  await expect(entries(page)).toHaveCount(3);
  await form(page).title.fill(titles[0]);
  await form(page).author.fill('Author A');
  await form(page).add.click();
  await expect(duplicate(page).dialog).toBeVisible();
  expect(await seriousViolations(page)).toEqual([]);
  expect(await unlabelledControls(page)).toEqual([]);
});

test('US-014.1 AC-3: status confirmation dialog open has no serious or critical violation', async ({ page }) => {
  await page.goto('/');
  await expect(entries(page)).toHaveCount(3);
  await chooseStatus(page, titles[2], 'unread');
  const dialog = page.getByRole('dialog', { name: 'Confirm status change' });
  await expect(dialog).toBeVisible();
  expect(await seriousViolations(page)).toEqual([]);
  expect(await unlabelledControls(page)).toEqual([]);
});

test('US-014.1 AC-3: delete dialog open has no serious or critical violation', async ({ page }) => {
  await page.goto('/');
  await expect(entries(page)).toHaveCount(3);
  await controls(page, titles[0]).remove.click();
  const dialog = page.getByRole('dialog', { name: 'Delete book' });
  await expect(dialog).toBeVisible();
  expect(await seriousViolations(page)).toEqual([]);
  expect(await unlabelledControls(page)).toEqual([]);
});

// Task 52: the same scan at the 360 px viewport of the mobile project (closes the open item of Task 43).
const MOBILE_STATES: Array<{ name: string; open: (page: Page) => Promise<void> }> = [
  { name: 'data state', open: async () => {} },
  { name: 'add form with two field errors', open: async (page) => { await form(page).add.click(); await expect(page.locator('#author-error')).toBeVisible(); } },
  { name: 'duplicate dialog', open: async (page) => {
    await form(page).title.fill(titles[0]); await form(page).author.fill('Author A'); await form(page).add.click();
    await expect(duplicate(page).dialog).toBeVisible();
  } },
  { name: 'status confirmation dialog', open: async (page) => {
    await chooseStatus(page, titles[2], 'unread');
    await expect(page.getByRole('dialog', { name: 'Confirm status change' })).toBeVisible();
  } },
  { name: 'delete dialog', open: async (page) => {
    await controls(page, titles[0]).remove.click();
    await expect(page.getByRole('dialog', { name: 'Delete book' })).toBeVisible();
  } },
];

for (const { name, open } of MOBILE_STATES) {
  test(`US-014.1 AC-1 @mobile: ${name} at 360 px has no serious or critical violation`, async ({ page }) => {
    expect(page.viewportSize()?.width).toBe(360);
    await page.goto('/');
    await expect(entries(page)).toHaveCount(3);
    await open(page);
    expect(await seriousViolations(page)).toEqual([]);
    expect(await unlabelledControls(page)).toEqual([]);
  });
}

// Task 47: keyboard operation, the focus table of AP-8, the trap and the focus indicator.
const heading = (page: Page) => page.getByRole('heading', { level: 2, name: 'Your books' });
const deleteDialog = (page: Page) => page.getByRole('dialog', { name: 'Delete book' });
const statusDialog = (page: Page) => page.getByRole('dialog', { name: 'Confirm status change' });
const button = (dialog: Locator, name: string) => dialog.getByRole('button', { name, exact: true });

async function openDuplicate(page: Page): Promise<void> {
  await page.goto('/');
  await expect(entries(page)).toHaveCount(3);
  await form(page).title.fill(titles[0]);
  await form(page).author.fill('Author A');
  await page.keyboard.press('Enter');
  await expect(duplicate(page).dialog).toBeVisible();
}

test('US-011.8 AC-1, US-014.2: Cancel by keyboard returns focus to Title and keeps the values', async ({ page }) => {
  await openDuplicate(page);
  await expect(duplicate(page).cancel).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(duplicate(page).dialog).toBeHidden();
  await expect(form(page).title).toBeFocused();
  await expect(form(page).title).toHaveValue(titles[0]);
  await expect(entries(page)).toHaveCount(3);
});

test('US-011.5, US-011.8 AC-2: Add anyway by keyboard, then success, focuses Title', async ({ page }) => {
  await openDuplicate(page);
  await page.keyboard.press('Tab');
  await expect(duplicate(page).confirm).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(messages(page)).toHaveText(`Book added: ${titles[0]}`);
  await expect(entries(page)).toHaveCount(4);
  await expect(form(page).title).toBeFocused();
});

const AFTER_ANYWAY = [
  { name: 'LIBRARY_FULL', failure: { kind: 'status', status: 409, code: 'LIBRARY_FULL' }, focus: 'title' },
  { name: '500 INTERNAL_ERROR', failure: { kind: 'status', status: 500, code: 'INTERNAL_ERROR' }, focus: 'title' },
  { name: 'no response', failure: { kind: 'network' }, focus: 'title' },
  { name: 'VALIDATION_ERROR on author (US-011.6)', focus: 'author', failure: { kind: 'status', status: 400, code: 'VALIDATION_ERROR',
    details: [{ field: 'author', message: 'Author is not acceptable.' }] } },
] as const;

for (const { name, failure, focus } of AFTER_ANYWAY) {
  test(`US-014.2 AC-2, CR-1: Add anyway by keyboard ending in ${name} focuses ${focus}`, async ({ page }) => {
    await failAdds(page, failure, 1);
    await openDuplicate(page);
    await page.keyboard.press('Tab');
    await page.keyboard.press('Enter');
    await expect(duplicate(page).dialog).toBeHidden();
    await expect(form(page)[focus]).toBeFocused();
    await expect(form(page).add).toBeEnabled();
    await expect(entries(page)).toHaveCount(3);
  });
}

test('US-012.5 AC-1, US-014.2: delete by keyboard focuses the "Your books" heading; Cancel and Escape return to the opener', async ({ page }) => {
  await page.goto('/');
  await expect(entries(page)).toHaveCount(3);
  const c = controls(page, titles[0]);
  for (const close of ['Enter', 'Escape']) {
    await c.remove.focus();
    await page.keyboard.press('Enter');
    await expect(deleteDialog(page)).toBeVisible();
    await expect(button(deleteDialog(page), 'Cancel')).toBeFocused();
    await page.keyboard.press(close);
    await expect(deleteDialog(page)).toBeHidden();
    await expect(c.remove).toBeFocused();
  }
  await page.keyboard.press('Enter');
  await page.keyboard.press('Tab');
  await expect(button(deleteDialog(page), 'Delete')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(messages(page)).toHaveText(`Book deleted: ${titles[0]}`);
  await expect(entries(page)).toHaveCount(2);
  await expect(heading(page)).toBeFocused();
});

test('US-012.3, US-014.2: the status confirmation by keyboard returns focus to the status select after Cancel and Continue', async ({ page }) => {
  await page.goto('/');
  await expect(entries(page)).toHaveCount(3);
  const c = controls(page, titles[2]);
  await chooseStatus(page, titles[2], 'reading');
  await expect(button(statusDialog(page), 'Cancel')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(c.status).toHaveValue('completed');
  await expect(c.status).toBeFocused();
  await chooseStatus(page, titles[2], 'reading');
  await page.keyboard.press('Tab');
  await expect(button(statusDialog(page), 'Continue')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(statusDialog(page)).toBeHidden();
  await expect(c.status).toHaveValue('reading');
  await expect(c.status).toBeFocused();
});

const DIALOGS: Array<{ name: string; open: (page: Page) => Promise<Locator> }> = [
  { name: 'duplicate', open: async (page) => { await openDuplicate(page); return duplicate(page).dialog; } },
  { name: 'status confirmation', open: async (page) => {
    await page.goto('/');
    await expect(entries(page)).toHaveCount(3);
    await chooseStatus(page, titles[2], 'unread');
    await expect(statusDialog(page)).toBeVisible();
    return statusDialog(page);
  } },
  { name: 'delete', open: async (page) => {
    await page.goto('/');
    await expect(entries(page)).toHaveCount(3);
    await controls(page, titles[0]).remove.click();
    await expect(deleteDialog(page)).toBeVisible();
    return deleteDialog(page);
  } },
];

const insideOpenDialog = (page: Page) => () => page.evaluate(() => document.activeElement?.closest('dialog[open]') !== null);

for (const { name, open } of DIALOGS) {
  test(`US-014.2 AC-3, CR-6: with the ${name} dialog open, repeated Tab and Shift+Tab never leave it`, async ({ page }) => {
    const dialog = await open(page);
    for (const key of ['Tab', 'Shift+Tab']) {
      for (let i = 0; i < 6; i += 1) {
        await page.keyboard.press(key);
        await expect.poll(insideOpenDialog(page), { message: `${key} press ${i + 1}` }).toBe(true);
      }
    }
    await dialog.getByRole('heading').click(); // focus now sits on no control of the dialog
    for (const key of ['Tab', 'Shift+Tab', 'Shift+Tab', 'Tab']) {
      await page.keyboard.press(key);
      await expect.poll(insideOpenDialog(page), { message: `${key} after a click on the heading` }).toBe(true);
    }
    await expect(dialog).toBeVisible();
  });
}

test('US-014.2 AC-4: every control reached by Tab shows a computed outline that is neither none nor zero width', async ({ page }) => {
  await page.goto('/');
  await expect(entries(page)).toHaveCount(3);
  const stops: Array<{ id: string; style: string; width: number }> = [];
  const current = () => page.evaluate(() => {
    const el = document.activeElement as HTMLElement | null;
    if (el === null || el === document.body) return null;
    const css = getComputedStyle(el);
    return { id: el.id || el.className || el.tagName, style: css.outlineStyle, width: parseFloat(css.outlineWidth) };
  });
  const first = await current(); // Title holds focus on load (US-014.2): it is the first stop
  if (first !== null) stops.push(first);
  for (let i = 0; i < 60; i += 1) {
    await page.keyboard.press('Tab');
    const stop = await current();
    if (stop === null) break;
    stops.push(stop);
  }
  const ids = stops.map((s) => s.id);
  expect(ids.filter((id) => id === 'entry-delete'), 'one Delete button per entry').toHaveLength(3);
  expect(ids, 'form controls reached').toEqual(expect.arrayContaining(['author', 'status', 'add-button']));
  expect(stops.length, 'form controls and the controls of three entries').toBeGreaterThanOrEqual(13);
  expect(stops.filter((s) => s.style === 'none' || !(s.width > 0)), 'stops without a visible outline').toEqual([]);
});

test('US-014.2 AC-4: the buttons of an open dialog show an outline when focused by keyboard', async ({ page }) => {
  await openDuplicate(page);
  for (const [target, key] of [[duplicate(page).confirm, 'Tab'], [duplicate(page).cancel, 'Shift+Tab']] as const) {
    await page.keyboard.press(key);
    const ring = await target.evaluate((el) => ({ focused: el === document.activeElement,
      style: getComputedStyle(el).outlineStyle, width: parseFloat(getComputedStyle(el).outlineWidth) }));
    expect(ring.focused).toBe(true);
    expect(ring.style).not.toBe('none');
    expect(ring.width).toBeGreaterThan(0);
  }
});
