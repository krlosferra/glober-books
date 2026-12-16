# Handoff 222: Task delivery, Task 52 (measurements and responsive layout)
- From: frontend   To: liaison   Type: TASK_DELIVERY   Brief: orchestrator message (no brief file)

## Resume point
Done: measurements, 320 px layout checks, 360 px axe scans, runs. Next: Liaison/Security review. Task: 52. Branch: `chore/task-52-measurements-responsive` (from `origin/main`). Commit: single local commit `test(e2e): measurements and responsive layout checks [Task-52]` (see `git log`), not pushed.

## Files
Created: `e2e/tests/measurements.spec.ts` (about 190 lines). Edited: `e2e/playwright.config.ts` (desktop project gets `grepInvert: /@mobile/`; the mobile project already existed with 360x740 and `grep: /@mobile/`), `e2e/tests/us-014-accessibility.spec.ts` (now 296 lines). Nothing else changed (no frontend, backend, `status.md` row or other docs).

## Criteria to tests
| Criterion | Test title (spec file) | Project |
|---|---|---|
| 1, 1,000 books present 1,000 ms after `load`, recorded once | US-010.9: with 1,000 typical books all entries are present 1,000 ms after the load event (recorded once) (measurements) | desktop |
| 1, 5,000 books time recorded, no threshold | US-010.9: with 5,000 typical books the time until all entries are present is recorded, with no threshold (measurements) | desktop |
| 2, no horizontal scroll at 320 px | US-014.4 @mobile: the empty state and a plain list do not scroll horizontally at 320 px; US-014.4, US-014.6 @mobile: the four worst-case books together keep the page and every item free of horizontal overflow (measurements) | mobile |
| 2, worst-case texts inside item or dialog, buttons visible and operable | US-014.6 @mobile: <case> stays inside its list item and inside each dialog, and the buttons stay operable (4 cases: markup, quotes and ampersands, 500-code-point word, 500 base characters with 8 combining marks) (measurements) | mobile |
| Ledger item, 360 px axe scan | US-014.1 AC-1 @mobile: <state> at 360 px has no serious or critical violation (5 states: data, field errors, duplicate, status, delete dialogs) (us-014-accessibility) | mobile |
| 3, nothing silently skipped | see "Open items" below | n/a |

Method: the time is read in the page. An init-script MutationObserver on `#book-list` stores `performance.now()` when the list holds N children; the test subtracts `loadEventStart` of the navigation entry. Containment uses `boundingBox` of the text element against the list item or dialog; buttons are checked visible, enabled, fully in the viewport, and Cancel is clicked to prove it closes the dialog. Viewport is set to 320x700 inside the layout tests (the mobile project default is 360x740).

## Results
- Mobile project, `measurements.spec.ts` + `us-014-accessibility.spec.ts`: 11 tests, 11 passed, 0 failed, exit 0 (2.0 min), run twice (once before and once after the seeding change below).
- Desktop project, first run of both files: 19 passed (the 18 desktop tests of `us-014-accessibility.spec.ts` plus the 1,000-book test), 1 failed (the earlier 5,000-book variant, see deviations). Desktop `measurements.spec.ts` after the fix: 2 passed, 0 failed, exit 0 (7.0 min).
- Mobile tests do not run in the desktop project and desktop tests not in mobile (checked with `--list`: 31 tests in the two files, 20 desktop, 11 mobile). The Node unit suite was not touched or run.
- Jar rebuilt with JDK 21.0.8 first on `PATH` (`./mvnw -q -o package -DskipTests`); port 18080 only.

## Recorded figures (reference machine = this Windows development machine, headless Chromium, one recording each)
| Case | Ms from `load` event until all entries are present |
|---|---|
| 1,000 typical books (threshold 1,000 ms) | 350 and 362 (two runs; passes) |
| 5,000 typical books (no threshold) | 732 and 544 (two runs) |

"Typical" = title of about 40 characters, author of about 20. The existing test in `us-010-library-states.spec.ts` (SEC-F-198) measures maximum-size books and is unchanged; the two are complementary.

## Deviations and findings
- First version seeded and cleared 5,000 books with the `library` fixture. Teardown of the `request` fixture then hung until the 15-minute timeout (the trace records every API call, about 10,000 of them; the trace of that run is 14 MB). Measurement and assertions had already passed in that run (732 ms). A first attempt with 10-wide batches kept the same hang. The fix, in this spec only: seed and clear with Node `fetch` in batches of 10 (same public API, same headers). A still earlier run showed 4,893 of 5,000 entries and a 10-minute timeout while seeding sequentially; it was not reproduced after the change and is not explained (flaky seeding time suspected, not a confirmed defect).
- The test infrastructure change touches `playwright.config.ts` only in the desktop project's `grepInvert`; the brief said "mobile project", which already existed, so the edit is what keeps @mobile tests out of the desktop run.
- Dialog vertical containment at 320x700 is asserted for list items but only horizontally for dialog texts, as in the Task 45 suite. This is the open finding F-45-1 (handoff 212): a dialog with the 500-code-point word is taller than the short viewport and clips its text by design. Not a new finding. Buttons stay in the viewport and operable in all four cases.
- No new production defect found. No new dependency.

## Open items (criterion 3)
- Vertical containment of dialog text at 320x700 for the long-word case: open under F-45-1, awaiting a decision (not written as an assertion).
- Liaison F-29-2 (dialog at 320x90 hides heading and question): still open, not in Task 52 scope.
- The 320 px width is not axe-scanned (only the 360 px mobile project is); no criterion asks for it.
- Measurements are one run on one machine each; no repeat statistics (criterion says once).

## Risks
- The 5,000-book test takes about 5.5 minutes (seeding through the API dominates), which lengthens the desktop suite.
- The 1,000 ms threshold has about 650 ms of margin on this machine; a slower runner may need a decision, not a loosened test.

## Review fixes
- Security T52-S-1 (handoff 224): the desktop project's `grepInvert` replaced the top-level `/@isolation/` exclusion. It is now `/@mobile|@isolation/` (only `/@mobile/` when `@isolation` is requested on the command line). `npx playwright test --list --project=desktop` shows no @mobile and no @isolation test (194 tests); `--list --project=mobile` shows no @isolation test (11 tests); `--list --grep @isolation` lists the one Task 13 test.
- Liaison F-52-1 (handoff 223): `measurements.spec.ts` now also asserts `scrollWidth <= clientWidth + 1` on the list title, author and entry, on each dialog text element and on each dialog, in the per-case @mobile test (all four cases).
- Oracle proof: with every `overflow-wrap: anywhere` and `min-width: 0` removed from `frontend/css/styles.css` and the jar rebuilt, the mobile project failed 2 of 6 (the 500-code-point word: `list .entry-title: scrollWidth 8039 within clientWidth 262`; the combining-marks case: `scrollWidth 495 within clientWidth 262`). The CSS was restored (`git diff frontend/` empty), the jar rebuilt, and the mobile project passed 6 of 6.
