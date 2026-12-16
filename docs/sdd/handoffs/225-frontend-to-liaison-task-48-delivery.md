# Handoff 225: Task delivery, Task 48 (release documentation)
- From: frontend   To: liaison   Type: TASK_DELIVERY   Brief: orchestrator message (no brief file)

## Resume point
Done: documents and the clean-clone run. Next: Liaison confirmation of criterion 4 and the board update (orchestrator); a `./mvnw verify` run on a host with a valid registry token. Task: 48. Branch: `docs/task-48-release-docs` (from the tip of `chore/task-52-measurements-responsive`, 0559644). Commit: single local commit `docs(frontend): release documentation and story-to-test table [Task-48]` (see `git log`), not pushed.

## Files
Edited: `docs/sdd/frontend-testing.md`, `README.md`, `docs/sdd/progress.md`. Created: this handoff. Nothing else changed (no spec, plan, tasks, constitution, status board, code or test).

## Criteria
| # | Criterion | Where | Result |
|---|---|---|---|
| 1 | Layout and accessibility row match the tree and the constitution | `frontend-testing.md`: header, section 1 accessibility row, section 2 layout (delivered tree), section 3 `webServer` and `projects`, section 4 rules 1, 10, 11 | Done. `@axe-core/playwright` 4.14.0 exact, test code only, no `bypassCSP`; stated as approved by the Sponsor (2026-11-02) and pinned in Task 43. Constitution not edited |
| 2 | Story-to-test table; 49+50 done; 51, 52, 53, cut list | `frontend-testing.md` section 8 (table, 5 gaps listed); `progress.md` entry "Task 48" (release status table) | Done. Titles were taken from the specs and the unit tests, not from memory. Gaps are marked, not hidden (below) |
| 3 | README commands run on a clean clone | `progress.md` table; `README.md` Tests section | Done with one command not runnable (below) |
| 4 | Liaison confirms, orchestrator updates the board | not done by design | Left to the orchestrator |

## Constitution proposal (record for the orchestrator)
Add a row to the Tech Stack pin table: `@axe-core/playwright` (development only, test code only), 4.14.0 exact, transitive `axe-core` 4.14.0 exact, lockfile committed, installs with `npm ci --ignore-scripts`; verified at Task 43 (publisher Deque, no install scripts, peer `playwright-core >= 1.0.0`, all `resolved` hosts `registry.npmjs.org`, `npm audit --audit-level=high` clean; handoff 208). Not applied (rule 3).

## Clean-clone run (new clone of 0559644 in an empty scratchpad directory; JDK 21.0.8 first on `PATH`, the default `java` is 1.8; Node v24.21.0; ports 18080 only)
- `node --test "frontend/**/*.test.js"`: 126 tests, 126 pass, 0 fail, exit 0.
- `npm ci --ignore-scripts` in `e2e/`: FAILED as designed with `EBADENGINE` (pin 24.22.2, actual 24.21.0, `engine-strict`); with `npm_config_engine_strict=false` as a shell variable: 5 packages, 0 vulnerabilities. The README says now that another Node version stops the install on purpose.
- `./mvnw -B package -DskipTests` (the README build command is `verify`; this one is enough for the end-to-end tests): BUILD SUCCESS, 1:10 min, jar 64.6 MB.
- `npx playwright test --grep @smoke`: 6 passed (35.5 s), exit 0. Full `npx playwright test`: 205 passed (20.9 min), 0 failed, exit 0. `--grep @isolation`: 1 passed, exit 0. The six failures of the Task 43 full run did not reproduce.
- **NOT RUN: `./mvnw verify`.** BUILD FAILURE at 7 s, exit 1: `spotbugs-maven-plugin:4.10.5.0` is not in the local cache and the mirror answers HTTP 401 (expired repository token); `-o` fails the same. The README build command is therefore unverified on a clean clone; the last recorded green full `verify` is the orchestrator's run of Task 49+50 (1,328 tests, exit 0). The same token problem made the first Task 43 build fail (handoff 208).
- Not exercised: `npx playwright install chromium` downloaded nothing (already installed), so the download step is unverified; `npm audit`, the `git config core.hooksPath` first steps and the `spring-boot:run` and `java -jar` commands were not run (not frontend commands; port 8080 is never used).

## Gaps found while mapping (reported, not fixed: tests are out of scope)
1. US-012.9 (no control edits title or author): no test.
2. US-014.4 `lang="en"` and the `main` landmark: in `index.html`, but no test names them (axe covers them inside the scans).
3. US-012.6 disabled controls during a rating or delete request: only the status change is asserted (`US-013.6 AC-3`).
4. The `@slow` tag for the 5,000-entry test (ledger, Sponsor decision of 2026-11-13, assigned to Task 48) needs `e2e/playwright.config.ts`, which this task does not list and the brief forbids editing: not done. It also would need the README run time to be revisited (full suite 20.9 min here).
5. Ledger drift: item "Liaison F-52-1" is still listed open in `active-conditions.md`, but the delivery 222 and commit a910af6 fixed it; the orchestrator closes the row.

## Deviations and risks
- The README now states "205 tests" and "about 21 minutes" for the full suite; both are from one run on a development workstation and change with every added test.
- `frontend-testing.md` keeps its section numbering; the new table is section 8 (the section 2 tree points to it).
- No Playwright MCP use (documents only).

## Self-audit
Only the three listed documents and this handoff changed; no code, test, constitution, spec, plan, tasks or board edit; no attribution text; no new dependency; port 8080 never used; untracked root files untouched.
