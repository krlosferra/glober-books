# Handoff 212: Task delivery, chunk 44 + 45 + 47
- From: frontend | To: liaison | Phase: 4 | Round: 1 | Type: TASK_DELIVERY

## Resume point
Done: Tasks 44, 45, 47 (test code only), committed locally, not pushed. Next: Liaison audit, Increment 3 Security review, Sponsor gate.
Branch `test/task-44-45-47-errors-safe-rendering-keyboard`. Commits: Task 44 `6840cca`, Task 45 `8b89514`, Task 47 `56a331b`.

## Files
- Task 44: `e2e/tests/us-013-errors.spec.ts`, `e2e/tests/us-013-timeout-updates.spec.ts`, `e2e/support/answers.ts`.
- Task 45: `e2e/tests/us-014-safe-rendering.spec.ts`, `e2e/tests/us-014-page-inputs.spec.ts`, `frontend/js/sources.test.js`.
- Task 47: `us-011-add-book.spec.ts`, `us-012-status-rating.spec.ts`, `us-014-accessibility.spec.ts`, new `us-012-keyboard.spec.ts` (see deviations).
- `docs/sdd/progress.md`. No production code, backend, config, dependency, CSP, spec or plan change.

## Criterion to test
| Criterion | Test (file) |
|---|---|
| 44.1 codes, non-JSON, unknown, no response, unusable details | `US-013.1 AC-1 ...` and `US-013.2 AC-1 ...` (us-013-errors) |
| 44.2 nothing raw shown | `US-013.5 AC-2: no raw error text ...` (us-013-errors) |
| 44.3 15 s abandonment | three `US-013.6 AC-3 ...` tests (us-013-timeout-updates) |
| 44.4 one live-region replacement | `US-013.4 AC-4 ...` tests (us-013-timeout-updates) |
| 45.1 hostile texts inert | `US-014.6 AC-1 ...` list/dialogs, error paths, dialog containment (us-014-safe-rendering) |
| 45.2 Trusted Types throws | `US-014.6, SC-38 ...` (us-014-page-inputs) |
| 45.3 forbidden sinks | `production sources contain no forbidden sink` (sources.test.js) |
| 45.4 no reads, no storage, no other origin | `US-014.8 AC-1 ...`, `US-014.7, .8 AC-1 ...` (us-014-page-inputs) |
| 47.1 keyboard only, M-1 | `US-011.2 AC-1, M-1 ...`, `US-014.2 AC-1, M-1 ...` (add-book); `US-014.2 AC-1, US-012.1, .3, .4 ...` (us-012-keyboard) |
| 47.2 focus table | `US-011.8 AC-1 ...` (Cancel), `US-011.5, US-011.8 AC-2 ...` (Add anyway), 4 `US-014.2 AC-2, CR-1 ...` failure endings, `US-012.5 AC-1 ...` (delete), `US-012.3, US-014.2 ...` (status confirmation) (us-014-accessibility) |
| 47.4 trap | three `US-014.2 AC-3, CR-6 ...` tests, one per dialog (us-014-accessibility) |
| 47.5 outline | two `US-014.2 AC-4 ...` tests (us-014-accessibility) |

## Results
- Unit: `node --test "frontend/**/*.test.js"`: 112 tests, 112 passed, 0 failed, exit 0.
- E2E Task 47 specs (add-book, status-rating, keyboard, accessibility), `--repeat-each=3`: 162 tests, 162 passed, 0 failed, exit 0 (rerun after the two fixes below).
- E2E Task 44 and 45 specs (4 files), `--repeat-each=3`: 228 tests, 228 passed, 0 failed, exit 0.
- Full suite not run (Sponsor decision for this phase).

## Open items
- SEC-F-094: sources rules extended (template literal, array join, address, window name, referrer, message, storage, cookie), all rules pass.
- SEC-F-138: covered by `US-014.7, .8 AC-1 ...` (empty storage, no cookie, no redirect, no other origin).
- Handoff 209 follow-up: `radio.check()` replaced by `click()` in the S-01 test and in the deleted-behind-the-page "rating" case (first run: 2 of 3 repeats failed on `check()` because the radio disappears; green after the change).

## Deviations
- Playwright MCP unavailable: committed test code only.
- Task 47 listed three files; the keyboard flow of us-012 went to the new `us-012-keyboard.spec.ts` because `us-012-status-rating.spec.ts` would have passed 300 lines (constraint 4).
- First Task 47 draft expected at least 14 outline stops, a miscount in the test (Title holds focus on load, so it was not reached by Tab). Test now includes the initial focus, requires 3 Delete buttons, Author, Status and Add, and at least 13 stops. Test fix, not a production defect.

## Findings
None in production code.

## Risks
Task 47 outline checks assume the computed outline of the focused element, not a box-shadow substitute (as the criterion states).
