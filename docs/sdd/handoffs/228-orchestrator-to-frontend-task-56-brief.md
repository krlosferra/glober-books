# Handoff 228: Task brief, Task 56 (release gap tests)
- From: orchestrator (direct dispatch, constitution 1.8)
- To: frontend
- Phase: 4   Round: 1
- Type: TASK_BRIEF

## Task
Task 56 of `docs/sdd/tasks.md` (v0.6.9): the task block is the specification (criteria 1 to 5 and traces). Source: Liaison audit, handoff 226 section 4. Branch `test/task-56-release-gap-tests`. `Security: per task`, so a Security review follows the delivery. One commit, message exactly `test(e2e): release gap tests [Task-56]`.

Branch base: `git fetch`; if pull request 64 (Task 48) is merged, branch from `main`; otherwise branch from the tip of `docs/task-48-release-docs` (both tasks edit `docs/sdd/frontend-testing.md`).

## Environment (Windows workstation)
- Put JDK 21 first on PATH in every shell that builds or runs E2E: `C:\Program Files\Eclipse Adoptium\jdk-21.0.8.9-hotspot\bin` (the default `java` is 1.8). Local Node is 24.21.0 against the pin 24.22.2: use `npm_config_engine_strict=false` as a shell variable only if `npm` complains, change no file. The jar `backend/target/globerbooks.jar` holds the current frontend; rebuild only if it is missing. Port 18080 only, never 8080.
- The Playwright MCP server is not available to agents: committed `@playwright/test` code only.

## Read (by ID, not whole files)
Spec US-012.6, US-012.9, US-014.4, DEC-010, DEC-030; `docs/sdd/handoffs/226-liaison-to-orchestrator-task-48-audit.md` section 4; `e2e/support/*` (reuse the fixtures, `stubs.ts`, `pages.ts`, `view.ts`, `library.ts`; do not duplicate); patterns in `us-013-timeout-updates.spec.ts` (held request), `us-012-status-rating.spec.ts`, `us-012-keyboard.spec.ts`, `us-014-accessibility.spec.ts`; `frontend/js/ui/entryView.js` (which controls carry `disabled` while busy). No other documents.

## Scope
New `e2e/tests/release-gaps.spec.ts`. Edits: `e2e/tests/measurements.spec.ts` (the tag only), `e2e/playwright.config.ts` (desktop `grepInvert` only, keeping both branches of the `@isolation` condition: `/@mobile|@slow/` and `/@mobile|@isolation|@slow/`; the top-level `grepInvert` and the mobile project stay as they are), `docs/sdd/frontend-testing.md` (one line: `npx playwright test --grep @slow` runs the 5,000-entry test; add `@slow` to the tag lists of sections 2, 3 and 4, and the run-time note if it names the full suite), `docs/sdd/progress.md`. No production code, no `frontend/`, no `backend/`, no README, no spec, no new dependency.

## Binding constraints
1. Tests and config only. If a test exposes a real defect in `frontend/` or `backend/`, do NOT fix it and do NOT weaken the assertion: record a finding in the delivery and STOP for a decision.
2. No `bypassCSP` anywhere (SEC-F-076). No weakened or removed assertions, no `.skip`, no fixed sleeps: web-first expectations and held stubbed requests.
3. Mirror US-012.6 exactly: while a request for an entry is in progress its controls are disabled (status control, rating radios, Clear rating, Delete); the shown value after success is the server's returned value. Do not assert more (nothing about other entries) and do not repeat the status case already covered by `US-013.6 AC-3`.
4. US-014.4: assert `lang` equal to `en` exactly and `getByRole('main')` count 1 by name, in addition to the axe rules.
5. Use `click()` plus an explicit post-condition, not `radio.check()`, where the radio can disappear or re-render.
6. Every file at or under 300 lines (`us-014-accessibility.spec.ts` is at 296: do not touch it).
7. Run only: `release-gaps.spec.ts` with `--repeat-each=3`, `measurements.spec.ts` (list with `--list` that the 5,000 test is absent from the desktop project and present with `--grep @slow`; do NOT execute the 5,000 test), and the default smoke. Do not run the full suite or performance tests.

## Delivery (compact, constitution 1.8)
Write `docs/sdd/handoffs/229-frontend-to-liaison-task-56-delivery.md` early with a "Resume point": branch, commit hash, files edited, a table mapping each criterion 1 to 5 to its test, summary lines of the E2E runs (tests, passed, failed, exit code), `--list` evidence for criterion 4, deviations, findings, risks. No raw terminal output, no `git diff --stat`, no author log. Commit locally with explicit paths, never `--no-verify`, nothing naming a tool, model or vendor, no trailers. Do not push.

## Rules
STOP and report on any spec gap or contradiction, any need for a dependency, any change outside the listed files, any defect found in production code, or any backend behaviour that differs from the contract.
