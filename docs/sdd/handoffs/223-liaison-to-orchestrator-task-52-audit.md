# Handoff 223: Audit of Task 52 (measurements and responsive layout)
- From: liaison   To: orchestrator   Type: AUDIT_REPORT   Re: delivery 222, commit 90c608c, branch `chore/task-52-measurements-responsive`

Mode: F (with G, test oracle review). Artifacts reviewed: `docs/sdd/tasks.md` Task 52; `e2e/tests/measurements.spec.ts`; the diff of `e2e/playwright.config.ts` and `e2e/tests/us-014-accessibility.spec.ts`; `frontend/css/styles.css` (containment rules) and `frontend/index.html` (dialog markup). I did not re-run the suites (no servers, no build from this role); the figures and pass counts below are the delivery's.

## Verdict: ACCEPT WITH FOLLOW-UPS
Task 52 is test and config only, so the Layer 1 checks that matter are the file list (only the three listed files, plus the handoff), no new dependency, and no frontend change. All three hold. Layer 1b: one commit `test(e2e): measurements and responsive layout checks [Task-52]`, no attribution seen. Security gate: `Security: increment`, so the verdict comes from `sdd-security-reviewer`; none yet.

## Criteria
| Criterion | Result | Evidence |
|---|---|---|
| 1. 1,000 books, entries present 1,000 ms after `load`; 5,000 recorded, no threshold | Met | The time is read in the page (MutationObserver stores `performance.now()` when `#book-list` has N children; `loadEventStart` subtracted), so runner round trips do not count. The 1,000 test asserts `<= 1000`; the 5,000 test records and asserts only the count text, as the criterion says. Figures reported: 350 and 362 ms (1,000), 732 and 544 ms (5,000). The assertion would fail on a real regression (margin about 650 ms). |
| 2. No horizontal scroll at 320 px; worst-case texts inside item or dialog; buttons visible and operable | Met in letter, weak oracle (F-52-1) | Page and body `scrollWidth <= 320` for empty, plain and four-worst-case lists and after the dialogs; four worst cases (markup, quotes, 500-code-point word, 500 base characters with 8 combining marks) checked in list item, status, delete and duplicate dialogs; buttons checked visible, enabled, fully in the viewport, and Cancel closes the dialog. Axe at 360 px over five states (data, field errors, duplicate, status, delete). |
| 3. Unwritten item reported open | Met | Delivery 222 lists four open items. |

## Test Gate: would the tests fail if the layout rules broke?
- Fail correctly: removing `overflow: hidden` together with `overflow-wrap` (page `scrollWidth` grows); a control wider than its item (control `boundingBox`); a button pushed off screen (`toBeInViewport({ratio: 1})`); a dialog that does not close; an axe violation at 360 px; the 1,000 ms bound.
- **Would not fail (F-52-1, MAJOR for the oracle, non-blocking):** the containment check compares the `boundingBox` of `#duplicate-title`, `#status-text`, `.entry-title` and similar block `<p>` elements with their parent. A block box is as wide as its container however long the word is. With `overflow: hidden` on `.entry` and `dialog` (styles.css lines 123 and 196), deleting only `overflow-wrap: anywhere` would clip the 500-code-point word invisibly and every assertion would still pass, and the page `scrollWidth` would not move. That is the exact US-014.6 failure ("text stays inside"). I reasoned this from the CSS and DOM; I did not run the mutation. The same helper exists in `us-014-safe-rendering.spec.ts`, accepted in handoff 213, so this is an inherited weakness, not new. Fix: also assert `el.scrollWidth <= el.clientWidth` for each text element and for the item and dialog, or measure the text with a `Range`. It is cheap and should land before Task 53, which will cite these checks as evidence.
- Criterion 2 literally says "inside the bounding box", so the delivery meets the text; I do not reject for it.

## Delivery deviations and notes
- **Node `fetch` seeding (accepted).** The `request` fixture recorded about 10,000 calls and its teardown outlasted 15 minutes. Same public API, same headers, only in this spec, 201 and 200 statuses checked. The earlier unexplained 4,893 of 5,000 run is honestly reported; the test waits for exactly N items, so a short seed fails loudly rather than passing silently. Acceptable.
- **5.5 minute test (accepted, with a note).** It is one of the two P1 recordings the criterion requires, and its timeout (900 s) is explicit. It lengthens the desktop suite to about 7 minutes for this file. Recommend the orchestrator keep it out of any fast loop (run it by file name) rather than loosening it.
- **`grepInvert: /@mobile/` on the desktop project (accepted).** The brief said "mobile project"; that project already existed, and the edit is what keeps `@mobile` tests out of the desktop run. In scope (`playwright.config.ts` is listed).
- Test titles carry `@mobile` and the `viewportSize().width === 360` guard in the axe tests proves the project is the one expected.
- Handoff 222 says "(handoff 212)" for F-45-1; I found no such ID in handoffs 212 or 213.

## Open items under criterion 3
Acceptable as reported-open: both are in the PM or Sponsor backlog, none is a new defect, and neither is a Task 52 acceptance condition.
- **Vertical containment of dialog text at 320x700 (called F-45-1 in the delivery).** A long word makes the dialog taller than the viewport and it clips by design. Not asserted, reported. Recorded now as F-52-2 in `active-conditions.md`, grouped with F-29-2 for one PM decision.
- **F-29-2** (dialog at 320x90 hides heading and question): unchanged, LOW, pending the Sponsor.
- 320 px is not axe-scanned (only 360); no criterion asks for it. One run on one machine per figure: the criterion says once.

## Findings
| ID | Severity | Finding | Required action |
|---|---|---|---|
| F-52-1 | MAJOR (test oracle), non-blocking | Containment by `boundingBox` of block elements cannot detect a lost `overflow-wrap` while `overflow: hidden` stays. | Add `scrollWidth <= clientWidth` checks; before Task 53. Ledger row added. |
| F-52-2 | LOW | Vertical dialog clipping at 320x700 unasserted; delivery's ID F-45-1 not traceable. | PM decision with F-29-2. Ledger row added. |

## Changes I made
- `docs/sdd/status.md`: Task 52 row, IN_REVIEW, audit column `ACCEPT WITH FOLLOW-UPS (223)`, Security pending.
- `docs/sdd/active-conditions.md`: rows F-52-1 and F-52-2.

## Next step
Security verdict for Task 52 (increment review), then Sponsor approval at the gate and the pull request. Update `progress.md` and commit as `[Task-52] Measurements and responsive layout - ACCEPTED` once both verdicts are in. Not committed or pushed by me.
