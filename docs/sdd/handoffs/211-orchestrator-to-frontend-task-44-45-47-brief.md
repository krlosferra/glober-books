# Handoff 211: Task brief, chunk 44 + 45 + 47 (error matrix, safe rendering, keyboard and focus)
- From: orchestrator (direct dispatch, constitution 1.8)
- To: frontend
- Phase: 4   Round: 1
- Type: TASK_BRIEF

## Task
Tasks 44, 45 and 47 of `docs/sdd/tasks.md` (v0.6.8), one review chunk of three related non-protected tasks (constitution 1.6): each task block is the specification (criteria and traces). Build order 44, then 45, then 47, one commit per task tagged `[Task-44]`, `[Task-45]`, `[Task-47]`. Branch `test/task-44-45-47-errors-safe-rendering-keyboard` (checked out from main after PR 59). All three are `Security: increment`: no per-task Security review; they are reviewed at the close of Increment 3. Path rule: `docs/sdd/README.md` section 5.

## Environment (Windows workstation)
- Put JDK 21 first on PATH in every shell that builds or runs E2E: `C:\Program Files\Eclipse Adoptium\jdk-21.0.8.9-hotspot\bin` (the default `java` is 1.8 and fails with `UnsupportedClassVersionError`). Maven 3.9.10 is installed and the mirror token is current.
- `e2e/node_modules` and Chromium are already installed (Task 43). Local Node is 24.21.0 against the pin 24.22.2: use `npm_config_engine_strict=false` as a shell variable only if `npm` complains, change no file. The jar `backend/target/globerbooks.jar` exists and holds the current frontend; these tasks change no production code, so rebuild only if the jar is missing or `frontend/` changes. Port 18080 only, never 8080.
- The Playwright MCP server is not available to agents: committed `@playwright/test` code only; record it as a deviation.

## Read (by ID, not whole files)
Spec US-013 (5.9, Appendix A, CR-4, CR-5, CR-7), US-014.6 to .8, US-011.5, .8, US-012.5, US-014.2 (CR-1, CR-6), M-1, SC-09, SC-38; plan-appendix AP-8 (focus table); `e2e/support/*` (fixtures, stubs, view, pages, builders, library: reuse, do not duplicate); the existing specs `us-011-add-failures.spec.ts`, `us-011-duplicate.spec.ts`, `us-012-delete.spec.ts`, `us-012-status-rating.spec.ts`, `us-014-accessibility.spec.ts` for patterns; `frontend/js/sources.test.js`. No other documents.

## Open items assigned (`docs/sdd/active-conditions.md`)
- **SEC-F-094 (Task 45):** extend the `sources.test.js` rules for template literals, array join, `Reflect.get`, `window.open` and `location`; the E2E XSS test remains the real control. Keep all existing rules passing.
- **SEC-F-138 (a later E2E task, take it here if it fits Task 45):** assert empty local storage, session storage and cookies after the add flows, and `Set-Cookie` and `Location` absence in the guard. If it needs a change to a Task 13 or 14 file beyond the listed ones, STOP and report instead.
- Liaison spec-line debt for the focus rules and "Messages" area (section 6) is PM work: do not edit the spec.
- Task 47 must not rely on `radio.check()` where the radio is meant to disappear (Liaison follow-up of handoff 209): use `click()` plus an explicit post-condition assertion.

## Scope
Task 44: new `e2e/tests/us-013-errors.spec.ts`. Task 45: new `e2e/tests/us-014-safe-rendering.spec.ts` and an edit of `frontend/js/sources.test.js`. Task 47: edits to `us-011-add-book.spec.ts`, `us-012-status-rating.spec.ts` and `us-014-accessibility.spec.ts`. Plus `docs/sdd/progress.md`. No production code, no backend, no `playwright.config.ts`, no new dependency, no CSP or header change, no spec or plan edit.

## Binding constraints
1. Test code only. If a test exposes a real defect in `frontend/` or `backend/`, do NOT fix it and do NOT weaken the assertion: record it as a finding in the delivery and STOP at that task for a decision.
2. Task 45 criterion 2 (Trusted Types: a string assignment to `innerHTML` throws) and the CSP tests run in a context without CSP bypass; do not add `bypassCSP` anywhere (SEC-F-076).
3. Deterministic assertions only: web-first expectations, no fixed sleeps. For the 15 s timeout in Task 44 use the page clock or a held stubbed request, not real waiting beyond what the criterion needs. `selectOption` does not focus; Escape closes a dialog before its `close` event (wait for the restored value).
4. Every file at or under 300 lines: split by theme if a spec grows past that.
5. Keep the run short: run only the new and edited specs (and `node --test "frontend/**/*.test.js"`), with `--repeat-each=3` once on the new and edited specs for flakiness. Do NOT run the full E2E suite and no performance or maximum-size tests (Sponsor decision for this phase).

## Delivery (compact, constitution 1.8)
Write `docs/sdd/handoffs/212-frontend-to-liaison-task-44-45-47-delivery.md` early with a "Resume point": tasks, branch, commit hashes; files edited; a table mapping each criterion of 44, 45 and 47 to its test; summary lines of the unit run and of the E2E runs (tests, passed, failed, exit code; unit and E2E counted separately); open-item results; deviations; findings; risks. No raw terminal output, no `git diff --stat`, no author log. Commit locally with explicit paths and `type(scope): subject [Task-N]`, never `--no-verify`, nothing naming a tool, model or vendor, no trailers. Do not push.

## Rules
STOP and report on any spec gap or contradiction, any need for a dependency, any change outside the listed files, any defect found in production code, or any backend behaviour that differs from the contract.
