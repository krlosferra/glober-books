# Handoff 234: Security review, close of Increment 3 (frontend increment, Tasks 43 to 47, 52, 56, and the Task 53 documents)

- From: security   To: orchestrator   Type: AUDIT_REPORT   Verdict: PASS WITH CONDITIONS for tagging a release candidate (no HIGH or CRITICAL open)

## 1. Scope and method
Scope: Tasks 43, 44, 45, 46, 47, 52 and 56 and the Task 53 documents (branch `docs/task-53-final-pass`, commit 555753c, delivery 232, Liaison 233). Read-only; no server started, no test run by Security except `node --test frontend/js/sources.test.js` (8 of 8 pass). Read: task verdicts 214, 218, 224, 227, 231, 221; delivery 232; the full diff 68c5ccb..555753c (3 documents: `README.md`, `frontend-testing.md`, `progress.md`, plus handoffs and `status.md`); `git diff --name-only` against `origin/main` for `pom.xml`, `e2e/package.json` and `e2e/package-lock.json` (empty); greps for `bypassCSP`, port 8080, tokens, attribution, `--no-verify`, `engine_strict`; the code behind the closed ledger rows; `active-conditions.md`, `status.md`, `security-log.md`.

Branch state: `origin/main` is at d2dd400 (Task 48, pull request 64). Task 56 (8beaed2) and Task 53 (555753c) are on this branch only (pull request 65 pending). The increment is therefore not entirely "on main" yet.

## 2. Findings
No new CRITICAL, HIGH or MEDIUM finding. No product code changed in Tasks 43 to 47, 52, 56 or 53 (tests, one CSS file, documents). Task 53 diff: README counts, a heading and a count in `frontend-testing.md`, the `progress.md` entry; no secret, no attribution, no weakening of a check, no new command that disables a control (the `engine_strict=false` workaround appears only as a record of what the delivering agent did, as in 227).

Log housekeeping (record only): the ID SEC-F-202 had been used twice (handoff 221 INFO, handoff 227 LOW) and SEC-F-201 to SEC-F-204 were never written in `security-log.md`. Now written; the 221 INFO row is SEC-F-205. IDs continue at SEC-F-206.

## 3. Open ledger items after this review (severity, owner)
| ID | Sev | Owner | Blocks |
|---|---|---|---|
| SEC-F-201 (reopens SEC-F-166): cold first add at 4,999 maximum-size books over 2 s (3.8 to 4.8 s on Windows) | LOW (watch, availability) | Sponsor and orchestrator: run `AddBoundWorstCaseIntegrationTest` and the cold add on the POSIX reference host; over 2 s there means STOP and report; nobody relaxes the test | the final release tag, not an RC |
| C-13 long loop: `DurabilityIntegrationTest -Dglober.longRuns=true`, 50 kills per operation, never run (the guard refuses Windows); P0 tier of 5 kills was built and passed in Task 33 | LOW | Sponsor / POSIX host, same run as SEC-F-201 | the final release tag |
| SEC-F-202 prerequisites: JDK 21.0.12 or later, Node 24.22.2 with `engine-strict` on, valid registry token; `./mvnw verify` not run since Task 49+50 (last: 1,328 tests, 0 failures) | LOW | orchestrator and Sponsor (token) | the final release tag; README commands are a claim until then |
| SEC-F-174: pin the nested-JSON cold-start run (200 to 306 ms against 300 ms in T-31) | INFO | PM wording of T-31, or a later test | no |
| SEC-F-106: `127.0.0.256` octet check in `StartupPolicy` | LOW | backlog (protected surface, reviewed alone); not accepted by Security | no |
| SEC-F-148 and SEC-F-196 sentence; T-33 wording and E-28 prelude (SEC-F-195) | LOW, INFO | PM / Liaison documents | no |
| Slow-reader test assertions (Liaison F-3 of 162) | LOW | any later backend test change | no |
| SEC-F-133, 134, 135: launcher temp-dir mode and owner, empty dir on failed check, SIGHUP and SIGKILL orphan (stale `globerbooks-e2e-*` dirs seen again in 232) | LOW | backlog | no |
| F-29-2 and F-52-2: dialog vertical containment at short heights (PM decision) | LOW | PM and Sponsor (possible UI/UX review) | no |
| Default 210-test E2E list not run in full (last full run 205 of 205 before Task 56); constitution amendment 1.9 (axe pin row, D-1) | INFO | orchestrator, Sponsor | run once on the candidate |
| Task 53 observations O-1 to O-5 (new entry below the fold at 320 by 568, very long title makes tall buttons, control order, target sizes 32 px, first add 1.5 s on a fresh JVM) | INFO, spec gaps | PM | no |
| Liaison F-37-1 (spec and plan line for the focus rule), PM debt of section 6, optional hardening of section 5, Sponsor S-2, S-5, S-7 | MINOR to INFO | PM, Sponsor | S-2 and S-5 are Sponsor decisions, none blocks an RC |

Closed in this review (on read evidence): SEC-F-094 (rules for template literal, array join, `Reflect`, `window.open`, `location` present with unit cases; the E2E XSS test remains the real control), SEC-F-138 (IndexedDB, `Set-Cookie`, `Location` asserted after add, status and delete), the axe scope item (`aria-labelledby` resolved; mobile axe at 360 px now written and listed: 11 `@mobile` tests, five states, Task 52), rating-test fragility, `@slow` tag (Task 56, `--list` verified in 231), clean E2E run (205 passed, 0 failed, Task 48). SEC-F-203 closed in 227. SEC-F-204 and SEC-F-205 noted.

## 4. Controls
No control `SC-NN` changed status. Frontend controls SC-09, SC-10 and SC-38 rest on the E2E tests of Tasks 44, 45, 47 (Trusted Types attempts, hostile text, no `bypassCSP` anywhere: grep of `e2e/` finds only comments), verified at source level and by earlier probes on the jar (handoffs 174, 190, 194); Tasks 43 to 56 added no production code. SC-33 (E2E isolation) holds: `reuseExistingServer: false`, port 18080 only, no 8080 in tests, `@isolation` and `@slow` excluded by default with both exclusions in the desktop project (T52-S-1 fixed, 231). Dependencies: no change to `pom.xml`, `e2e/package.json` or the lockfile in the diff against `origin/main`; `@axe-core/playwright` and `axe-core` 4.14.0 exact (227).

## 5. Verdict and the residual risk the Sponsor must accept
**PASS WITH CONDITIONS for tagging a release candidate.** No CRITICAL, HIGH or MEDIUM finding is open; every task-level verdict (214, 218, 224, 227, 231, and 221) stands.

Conditions before the **final** release tag (not before an RC; the RC notes must state them):
1. SEC-F-201 and the C-13 long loop run on a POSIX reference host, with the result recorded (the 2 s add bound is a never-cut P0 item; a figure over 2 s there goes to the Sponsor).
2. SEC-F-202: `./mvnw verify` with a valid token and the documented JDK and Node, plus the default E2E list once.
3. Constitution 1.9 pin row (Sponsor).

Residual risk for the Sponsor to accept in writing (release notes): the 2 s cold first-add bound is unproven on the supported platform (SEC-F-201, LOW); the 50-kill durability tier and the long races on a POSIX host are unrun (C-13, LOW; SIGKILL is not power loss, SEC-F-181); the documented prerequisites are unexercised (SEC-F-202); the accepted limits already listed in `active-conditions.md` section 4 (R-13, R-24, R-25, R-26, R-27, slow readers, SEC-F-184 b and c, SEC-F-186, SEC-F-191 and 192, SEC-F-181 and 188, untested file systems); the repository is public (S-2); platform protection is the Sponsor's (S-5). No acceptance by Security under constitution 1.5 was added in this review (the phase count stays 1 of 5).

## 6. Not verified
Test executions (counts are quoted from deliveries 208, 212, 222, 225, 229 and 232), the timing figures, the jar after Task 55 (probed in 206; no application change since), public advisory databases (`npm audit` clean is quoted from 208), the `.githooks` guards (no commit by Security), POSIX behavior, a pass of the full default E2E list.

## 7. Next step
Orchestrator: merge pull requests 64, 65 and the Task 53 branch on the Sponsor's order; run the POSIX host and `verify` items; the Sponsor tags the RC with the conditions above in the notes.

Files touched by Security: this handoff, `docs/sdd/security.md` (version line), `docs/sdd/security-log.md` (findings 201 to 205, closure row, changelog 0.62), `docs/sdd/active-conditions.md`, `docs/sdd/status.md` (Security cells of rows 51 and 53). Nothing committed.
