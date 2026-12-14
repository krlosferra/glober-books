import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const CSS_PATH = join(dirname(fileURLToPath(import.meta.url)), 'styles.css');
const SOURCE = readFileSync(CSS_PATH, 'utf8');
const REDUCED = '@media (prefers-reduced-motion: reduce)';

/**
 * Read a stylesheet into a flat list of rules. Comments are dropped; a rule inside an at-rule
 * keeps the at-rule text in `media`. Enough for this stylesheet: no nesting beyond one at-rule.
 * @param {string} text the stylesheet
 * @returns {{media: string, selector: string, decls: Map<string, string>}[]} the rules
 */
function parseCss(text) {
  const rules = [];
  const src = text.replace(/\/\*[\s\S]*?\*\//g, '');
  let media = '';
  let selector = '';
  let body = null;
  for (const ch of src) {
    if (ch === '{' && body === null) {
      const head = selector.trim();
      selector = '';
      if (head.startsWith('@')) {
        media = head;
      } else {
        body = { head, text: '' };
      }
    } else if (ch === '}') {
      if (body === null) {
        media = '';
      } else {
        rules.push({ media, selector: body.head, decls: parseDecls(body.text) });
        body = null;
      }
    } else if (body === null) {
      selector += ch;
    } else {
      body.text += ch;
    }
  }
  return rules;
}

function parseDecls(text) {
  const decls = new Map();
  for (const part of text.split(';')) {
    const at = part.indexOf(':');
    if (at > 0) {
      decls.set(part.slice(0, at).trim().toLowerCase(), part.slice(at + 1).replace(/!important/i, '').trim());
    }
  }
  return decls;
}

const RULES = parseCss(SOURCE);
const selectors = (rule) => rule.selector.split(',').map((s) => s.trim());
const rulesFor = (rules, selector) => rules.filter((r) => selectors(r).includes(selector));

/** Return the custom properties of `:root` as a map from name to value. */
function tokens(rules) {
  const map = new Map();
  for (const rule of rulesFor(rules, ':root')) {
    for (const [name, value] of rule.decls) {
      if (name.startsWith('--')) map.set(name, value);
    }
  }
  return map;
}

/** WCAG 2.1 relative luminance of a six-digit hex colour. */
function luminance(hex) {
  assert.match(hex, /^#[0-9a-f]{6}$/i, `${hex} is a six-digit hex colour`);
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** WCAG 2.1 contrast ratio of two hex colours, from 1 to 21. */
function contrast(a, b) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

// Text pairs need 4.5:1 (US-014.3); control boundaries and the focus ring need 3:1 (US-014.2).
const TEXT_PAIRS = [
  ['--text', '--bg'], ['--text', '--entry-bg'], ['--muted', '--bg'], ['--muted', '--entry-bg'],
  ['--primary-text', '--primary'], ['--error', '--bg'], ['--error', '--entry-bg'],
];
const BOUNDARY_PAIRS = [
  ['--border', '--bg'], ['--border', '--entry-bg'], ['--primary', '--bg'], ['--error', '--bg'],
  ['--focus', '--bg'], ['--focus', '--entry-bg'],
];

test('contrast formula matches known values', () => {
  assert.equal(Math.round(contrast('#000000', '#ffffff')), 21);
  assert.equal(contrast('#777777', '#777777'), 1);
  assert.ok(Math.abs(contrast('#767676', '#ffffff') - 4.54) < 0.01);
});

test('US-014.3: text token pairs reach 4.5:1', () => {
  const map = tokens(RULES);
  for (const [fg, bg] of TEXT_PAIRS) {
    const ratio = contrast(map.get(fg), map.get(bg));
    assert.ok(ratio >= 4.5, `${fg} on ${bg} is ${ratio.toFixed(2)}:1`);
  }
});

test('US-014.2: control boundary and focus ring token pairs reach 3:1', () => {
  const map = tokens(RULES);
  for (const [fg, bg] of BOUNDARY_PAIRS) {
    const ratio = contrast(map.get(fg), map.get(bg));
    assert.ok(ratio >= 3, `${fg} on ${bg} is ${ratio.toFixed(2)}:1`);
  }
});

test('colours are written only as tokens and the controls use them', () => {
  const literal = /#[0-9a-f]{3,8}\b|\brgba?\(|\bhsla?\(/i;
  for (const rule of RULES.filter((r) => r.selector !== ':root')) {
    for (const [name, value] of rule.decls) {
      assert.ok(!literal.test(value), `${rule.selector} { ${name}: ${value} } uses a literal colour`);
    }
  }
  const decl = (selector, name) => rulesFor(RULES, selector).map((r) => r.decls.get(name)).find(Boolean);
  assert.equal(decl('input', 'border'), '2px solid var(--border)');
  assert.equal(decl('button', 'border-color'), 'var(--primary)');
  assert.equal(decl('[aria-invalid="true"]', 'border-color'), 'var(--error)');
  assert.equal(decl('.field-error', 'color'), 'var(--error)');
});

test('US-014.2: the focus ring is a real 3 px outline in the ring token', () => {
  const ring = rulesFor(RULES, ':focus-visible');
  assert.equal(ring.length, 1);
  assert.equal(ring[0].decls.get('outline'), '3px solid var(--focus)');
  const offset = parseFloat(ring[0].decls.get('outline-offset'));
  assert.ok(offset >= 0, 'offset is not negative, so the ring is not covered by the control');
  for (const rule of RULES) {
    const outline = rule.decls.get('outline');
    assert.ok(!outline || !/^(none|0)\b/.test(outline), `${rule.selector} does not remove the outline`);
  }
});

/** Return what is missing for text to wrap or clip in `selector`; an empty list means contained. */
function containmentGaps(rules, selector) {
  const decls = new Map();
  for (const rule of rulesFor(rules, selector)) {
    for (const [name, value] of rule.decls) decls.set(name, value);
  }
  const gaps = [];
  if (!['anywhere', 'break-word'].includes(decls.get('overflow-wrap'))) gaps.push('overflow-wrap');
  if (decls.get('min-width') !== '0') gaps.push('min-width: 0');
  if (decls.get('max-width') !== '100%') gaps.push('max-width: 100%');
  return gaps;
}

test('US-014.6: list item and each dialog wrap or clip overflowing text', () => {
  for (const selector of ['.entry', 'dialog']) {
    assert.deepEqual(containmentGaps(RULES, selector), [], selector);
  }
  assert.equal(rulesFor(RULES, '.entry')[0].decls.get('overflow'), 'hidden');
  assert.equal(rulesFor(RULES, 'dialog')[0].decls.get('overflow'), 'hidden');
});

test('US-014.6: messages and errors wrap long text', () => {
  // The entry message sits inside .entry and inherits its overflow-wrap.
  for (const selector of ['.messages', '#list-status', '.field-error']) {
    const wraps = rulesFor(RULES, selector).some((r) => r.decls.get('overflow-wrap') === 'anywhere');
    assert.ok(wraps, `${selector} wraps`);
  }
});

test('US-014.6: the containment check fails when the rules are removed', () => {
  const stripped = SOURCE.replace(/overflow-wrap:\s*anywhere;/g, '').replace(/min-width:\s*0;/g, '');
  const rules = parseCss(stripped);
  for (const selector of ['.entry', 'dialog']) {
    assert.notDeepEqual(containmentGaps(rules, selector), [], selector);
  }
});

/** Return the places that define motion outside the reduced-motion block. */
function motionOutsideReduced(rules) {
  return rules.filter((r) => r.media !== REDUCED).flatMap((r) =>
    [...r.decls].filter(([name, value]) =>
      /^(animation|transition)/.test(name) || name === 'scroll-behavior' && value !== 'auto'
      || name === 'will-change').map(([name]) => `${r.selector} ${name}`));
}

test('US-014.5: no animation or transition is defined', () => {
  assert.deepEqual(motionOutsideReduced(RULES), []);
  const text = SOURCE.replace(/\/\*[\s\S]*?\*\//g, '');
  assert.ok(!/@keyframes|@starting-style|@view-transition/.test(text), 'no keyframes');
  assert.ok(!/@import|url\(/.test(text), 'nothing is loaded from another file or origin');
});

test('US-014.5: a reduced-motion block removes any motion', () => {
  const block = RULES.filter((r) => r.media === REDUCED);
  assert.equal(block.length, 1);
  assert.deepEqual(selectors(block[0]), ['*', '*::before', '*::after']);
  assert.equal(block[0].decls.get('animation'), 'none');
  assert.equal(block[0].decls.get('transition'), 'none');
  assert.equal(block[0].decls.get('scroll-behavior'), 'auto');
  assert.ok(SOURCE.includes('!important'), 'the block wins over any later rule');
});

test('US-014.5: the motion check fails when an animation is added or the block is removed', () => {
  const added = parseCss(`${SOURCE}\n.entry { transition: opacity 1s; }`);
  assert.notDeepEqual(motionOutsideReduced(added), []);
  const removed = parseCss(SOURCE.replace(REDUCED, '@media print'));
  assert.equal(removed.filter((r) => r.media === REDUCED).length, 0);
});

test('US-014.3: errors carry the word Error as text, not only colour', () => {
  for (const selector of ['.field-error::before', '.entry-message:not(:empty)::before']) {
    const content = rulesFor(RULES, selector).map((r) => r.decls.get('content')).find(Boolean);
    assert.equal(content, '"Error: "', selector);
  }
  assert.equal(rulesFor(RULES, '.field-error')[0].decls.get('font-weight'), '600');
});

test('US-014.3: the stylesheet never hides the status text of an entry', () => {
  for (const rule of RULES.filter((r) => /\.entry-status(?![-\w])|\.entry-rating(?![-\w])/.test(r.selector))) {
    assert.ok(!['none'].includes(rule.decls.get('display')), rule.selector);
    assert.ok(!['hidden', 'collapse'].includes(rule.decls.get('visibility')), rule.selector);
    assert.ok(!rule.decls.has('content'), `${rule.selector} adds no generated text`);
  }
});

test('the stylesheet stays within the 300 line size rule', () => {
  assert.ok(SOURCE.split('\n').length <= 300, 'at most 300 lines');
});
