import { test as plain, expect as plainExpect } from '@playwright/test';
import { test, expect } from '../support/fixtures';
import { uniqueTitle } from '../support/builders';
import { expectNoBrowserStorage } from '../support/storage';
import { controls, entries, filterGroup, messages } from '../support/view';
import { fillBook, form } from '../support/pages';

const ORIGIN = 'http://127.0.0.1:18080';

// Task 45 criterion 2: these two tests run in a context without CSP bypass (no bypassCSP anywhere, SEC-F-076).
// They use the plain Playwright test, not the `guard` fixture, because the violations are the expected result;
// the violation events themselves are asserted instead.
plain.describe('Trusted Types and script policy', () => {
  plain('US-014.6, SC-38: string assignments to HTML sinks throw under Trusted Types', async ({ page }) => {
    await page.addInitScript(() => {
      const w = window as unknown as { __violations: string[] };
      w.__violations = [];
      document.addEventListener('securitypolicyviolation', (event) => { w.__violations.push(event.violatedDirective); });
    });
    await page.goto('/');
    const names = await page.evaluate(() => {
      const out: Record<string, string> = {};
      const host = document.body.appendChild(document.createElement('div'));
      const attempt = (name: string, run: () => void) => {
        try { run(); out[name] = 'no error'; } catch (error) { out[name] = (error as Error).name; }
      };
      attempt('innerHTML', () => { host.innerHTML = 'x'; });
      attempt('outerHTML', () => { host.outerHTML = 'x'; });
      attempt('insertAdjacentHTML', () => { host.insertAdjacentHTML('beforeend', 'x'); });
      attempt('document.write', () => { document.write('x'); });
      attempt('script text', () => { document.createElement('script').text = 'window.__ran = 1'; });
      attempt('script src', () => { (document.createElement('script') as HTMLScriptElement).src = '/js/main.js'; });
      host.remove();
      return out;
    });
    for (const sink of ['innerHTML', 'outerHTML', 'insertAdjacentHTML', 'document.write', 'script text', 'script src']) {
      plainExpect(names[sink], `${sink} with a plain string`).toBe('TypeError');
    }
    const violations = await page.evaluate(() => (window as unknown as { __violations: string[] }).__violations);
    plainExpect(violations).toContain('require-trusted-types-for');
    plainExpect(await page.evaluate(() => (window as unknown as { __ran?: number }).__ran)).toBeUndefined();
  });

  plain('US-014.6, SC-09: the served HTML has no inline script, style or handler and every served source passes the sink rules', async ({ page, request }) => {
    const html = await (await request.get('/')).text();
    plainExpect(html).not.toMatch(/<script(?![^>]*\ssrc=)/i);
    plainExpect(html).not.toMatch(/<style\b|\sstyle\s*=|\son[a-z]+\s*=/i);
    const found = new Set<string>(['/js/main.js']);
    const queue = ['/js/main.js'];
    while (queue.length > 0) {
      const path = queue.shift()!;
      const source = await (await request.get(path)).text();
      for (const m of source.matchAll(/(?:from|import)\s*['"](\.{1,2}\/[^'"]+)['"]/g)) {
        const next = new URL(m[1], `${ORIGIN}${path}`).pathname;
        if (!found.has(next)) { found.add(next); queue.push(next); }
      }
    }
    plainExpect(found.size, 'the modules discovered from the served page').toBeGreaterThanOrEqual(10);
    const sinks: Array<[string, RegExp]> = [
      ['inner HTML', /\.innerHTML/], ['outer HTML', /outerHTML/], ['insert adjacent', /insertAdjacentHTML/],
      ['eval', /\beval\s*\(/], ['new Function', /new\s+Function\b/], ['document write', /document\s*\.\s*write/],
      ['srcdoc', /srcdoc/], ['dynamic import', /\bimport\s*\(/], ['script URL', /javascript:/],
      ['web storage', /localStorage|sessionStorage|indexedDB/], ['absolute URL', /https?:\/\//],
      ['address and messages', /\blocation\b|postMessage|document\.referrer|window\.name/],
    ];
    for (const path of [...found, '/css/styles.css']) {
      const source = await (await request.get(path)).text();
      for (const [name, pattern] of sinks) plainExpect(source, `${path}: ${name}`).not.toMatch(pattern);
    }
  });
});

test('US-014.8 AC-1: nothing is read from the address, window name, referrer or messages', async ({ page, library }) => {
  await library.reset();
  const title = uniqueTitle('Inputs');
  await library.create({ title, author: 'I Author' });
  const urls: string[] = [];
  page.on('request', (request) => urls.push(request.url()));
  await page.addInitScript(() => { window.name = 'NAME-MARK<b>x</b>'; });
  await page.goto('/#HASH-MARK<img src=x onerror=alert(1)>', { referer: `${ORIGIN}/REFERRER-MARK` });
  await expect(entries(page)).toHaveCount(1);
  await page.evaluate(() => new Promise<void>((resolve) => {
    window.addEventListener('message', () => resolve(), { once: true });
    window.postMessage({ title: 'MESSAGE-MARK', books: [{ id: 'x' }], total: 7 }, '*');
    window.postMessage('MESSAGE-MARK', '*');
  }));
  const shown = await page.locator('body').innerText();
  for (const mark of ['NAME-MARK', 'HASH-MARK', 'REFERRER-MARK', 'MESSAGE-MARK']) expect(shown).not.toContain(mark);
  await expect(page.locator('main img, main b')).toHaveCount(0);
  await expect(filterGroup(page).getByRole('radio', { name: 'All' })).toBeChecked();
  await expect(entries(page)).toHaveCount(1);
  await expect(page.getByText('1 book', { exact: true })).toBeVisible();
  await expect(messages(page)).toHaveText('');
  expect(urls.filter((u) => /MARK/.test(decodeURIComponent(u))), 'no request carries address, name or message data').toEqual([]);
});

test('US-014.7, .8 AC-1: add, change status and delete store nothing, set no cookie, redirect nowhere and call no other origin', async ({ page, library }) => {
  await library.reset();
  const title = uniqueTitle('Stored');
  await library.create({ title, author: 'S Author' });
  const origins = new Set<string>();
  const responses: Array<{ allHeaders(): Promise<Record<string, string>> }> = [];
  page.on('request', (request) => origins.add(new URL(request.url()).origin));
  page.on('response', (response) => responses.push(response));
  await page.goto('/');
  await expect(entries(page)).toHaveCount(1);
  const added = uniqueTitle('Added');
  await fillBook(page, added, 'Add Author');
  await form(page).add.click();
  await expect(messages(page)).toHaveText(`Book added: ${added}`);
  const c = controls(page, title);
  await c.status.focus();
  await c.status.selectOption('reading');
  await expect(c.status).toHaveValue('reading');
  await c.remove.click();
  await page.getByRole('dialog', { name: 'Delete book' }).getByRole('button', { name: 'Delete', exact: true }).click();
  await expect(messages(page)).toHaveText(`Book deleted: ${title}`);
  await expectNoBrowserStorage(page);
  expect(await page.evaluate(async () => (await indexedDB.databases()).length), 'IndexedDB databases').toBe(0);
  expect([...origins]).toEqual([ORIGIN]);
  const headers = await Promise.all(responses.map((r) => r.allHeaders()));
  expect(headers.filter((h) => 'set-cookie' in h), 'responses with Set-Cookie').toEqual([]);
  expect(headers.filter((h) => 'location' in h), 'responses with Location').toEqual([]);
});
