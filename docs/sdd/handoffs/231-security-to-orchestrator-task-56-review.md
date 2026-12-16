# Handoff 231: Security review of Task 56 (release gap tests)

From: security. To: orchestrator. Type: AUDIT_REPORT. Scope: branch `test/task-56-release-gap-tests`, commit 8beaed2 (delivery 229). Phase 4, test-only change plus `e2e/playwright.config.ts`.

## Method
Read `e2e/tests/release-gaps.spec.ts`, the diff of `e2e/playwright.config.ts`, `measurements.spec.ts` and `frontend-testing.md`; grep for `bypassCSP`, `8080`, secrets and AI attribution; `git diff --name-only` for package files; ran `npx playwright test --list` (read-only; no server started) with no filter, `--grep @slow`, `--grep @isolation`, `--grep "@isolation|@slow"` and `--project=mobile`.

## Findings

| ID | Severity | Area | Finding | Evidence | Remediation |
|---|---|---|---|---|---|
| (none opened in the log) | INFO | Test config | The tag lifting reads `process.argv.includes('@slow')` as an exact element. A combined regex such as `--grep "@isolation\|@slow"` is one argv element, so neither exclusion is lifted and 0 tests run (fails closed, nothing runs by mistake). Documented usage is one tag at a time. | `--list --grep "@isolation|@slow"` printed `Total: 0 tests` | Optional: state in `frontend-testing.md` that the tags are run one per command. |

No CRITICAL, HIGH, MEDIUM or LOW finding.

## Checks
- **bypassCSP:** absent in the config, fixtures and the new spec (grep). VERIFIED.
- **grepInvert logic:** default list = 210 tests, includes the 6 `release-gaps` tests, no `@slow`, no `@isolation`, no `@mobile` in desktop. `--grep @slow` = exactly 1 test (the 5,000-entry measurement, desktop). `--grep @isolation` = exactly 1 test (`harness.spec.ts`), and `@slow` stays excluded. Mobile project = 11 `@mobile` tests, no `@slow`. The four branches of the ternary are correct; the only tag change in tests is `@slow` added to the 5,000-entry title (no test removed, skipped or weakened). VERIFIED (scope: `--list`; I did not execute the suites).
- **holdRequest:** uses `page.route` on the relative path `/api/v1/books/...`, resolved against `baseURL` `http://127.0.0.1:18080`; the spec has no absolute URL and no `8080`. It holds only the first PUT rating or DELETE of one book, then `route.continue` to the same real server (optional body override only affects the test's own request). `playwright.config.ts` keeps `reuseExistingServer: false` and the port-in-use check. VERIFIED.
- **Secrets / AI attribution:** none in the spec, config, handoff 229 or the diff (grep). Commit author is the human identity. VERIFIED.
- **Dependencies:** no `package.json` or lockfile in the diff. VERIFIED.
- **Product code:** none changed; no control `SC-NN` affected.

## Not verified
Test execution results (I only listed tests); the delivery's reported run counts are taken from 229 and are not mine.

## Residual risks
None new.

## Verdict
**PASS.** No condition. Task 56 may proceed to the Liaison verdict and the Sponsor gate. I did not edit `security.md`, `status.md` or the log (no finding, no control status change); the Security column of Task 56 can be set to PASS by the orchestrator.
