# Handoff 229: Task delivery, Task 56 (release gap tests)
- From: frontend   To: liaison   Type: TASK_DELIVERY   Brief: 228

## Resume point
Done: six tests, the `@slow` tag and config, the two doc edits, three runs. Next: Liaison and Security review (Security: per task); push and merge on the Sponsor's order. Branch `test/task-56-release-gap-tests`, one commit `test(e2e): release gap tests [Task-56]` (branch tip; hash in the dispatch reply). Not pushed.

## Files
Created: `e2e/tests/release-gaps.spec.ts` (178 lines), this handoff. Edited: `e2e/tests/measurements.spec.ts` (tag only), `e2e/playwright.config.ts` (desktop `grepInvert`), `docs/sdd/frontend-testing.md` (tag lists of sections 2, 3, 4 and the `--grep @slow` line), `docs/sdd/progress.md`, row 56 of `docs/sdd/status.md` (IN_REVIEW). Nothing else changed: no `frontend/`, `backend/`, spec, README, dependency.

## Criteria
| Criterion | Test (`release-gaps.spec.ts` unless noted) |
|---|---|
| 1 US-012.9 | `US-012.9 AC-1: no entry holds a text field, a contenteditable element or a control to edit or rename` (one entry per status, one rated); `... double-click and Enter on the title and on the author open no text field and send no request`; `... Tab visits only the status control, the rating radio, Clear rating (completed only) and Delete of an entry` |
| 2 US-012.6 | `US-012.6 AC-1: while a rating request is in flight every control ... disabled, afterwards the rating is the one the server returned` (held PUT, the real server answers 5 after the user chose 2; controls enabled again); `... while a delete request is in flight every control of the entry is disabled` (held DELETE after the dialog) |
| 3 US-014.4 | `US-014.4 AC-1: the document language is exactly en and the page has exactly one main landmark` (`lang` exactly `en`, `getByRole('main')` count 1) |
| 4 `@slow` | `measurements.spec.ts`: `US-010.9 @slow: with 5,000 typical books ...`; config; `frontend-testing.md` |
| 5 constraints | no `bypassCSP`, no sleep, no skip, no assertion removed; files at most 300 lines; radios chosen with `click()` plus post-condition |

## Runs (JDK 21 first on PATH, port 18080, jar rebuilt not needed: present)
- `npx playwright test release-gaps.spec.ts --repeat-each=3 --project=desktop`: 18 tests, 18 passed, 0 failed, exit 0. A first run had 15 passed, 3 failed: my own `not.toBeEditable()` assertion throws for non-editable elements (test error, not a defect); replaced by `isContentEditable` and active-element checks.
- `npx playwright test measurements.spec.ts`: 7 passed, 0 failed (1,000-entry test and the mobile tests; 5,000 test not run).
- `npx playwright test --grep @smoke`: 6 passed, 0 failed.
- `--list` (criterion 4): `measurements.spec.ts` default list has 7 tests and no 5,000 test; `npx playwright test --list --grep @slow` lists exactly `[desktop] measurements.spec.ts:79 ... US-010.9 @slow: with 5,000 typical books ...` (1 test); `--list --grep @isolation` still lists the one isolation test. Full suite not run (brief).

## Deviations
1. The regexes named in the brief (`/@mobile|@slow/` and `/@mobile|@isolation|@slow/`) keep `@slow` excluded even with `--grep @slow` (verified: "No tests found"), so criterion 4 could not hold. The desktop `grepInvert` now drops `@slow` from the exclusion when `@slow` is on the command line, the same pattern as `@isolation`; the four combinations are kept. Please confirm.
2. `holdRequest` is local to the spec: `stubAnswer` only answers with a synthetic body, and this test needs the real server's answer to a held request (rating rewritten to 5, delete passed through).
3. `frontend-testing.md` section 2 tree and section 8 gaps 1 to 3 are not updated (outside the brief's lines); they are for Task 53 or the Liaison.

## Findings and risks
No production defect found. The DELETE test also shows the entry controls are disabled behind the open confirmation dialog's confirm click (state in flight). Tab-stop test compares the sorted set, not the order, since the spec fixes no order.
