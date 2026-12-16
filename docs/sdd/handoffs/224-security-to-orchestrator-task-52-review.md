# Handoff 224: Security review, Task 52 (measurements and responsive layout)
- From: security   To: orchestrator   Type: AUDIT_REPORT   Reviewed: commit 90c608c on `chore/task-52-measurements-responsive`, delivery 222

## Scope and method
Read-only. Read the diff of 90c608c (config, `measurements.spec.ts`, `us-014-accessibility.spec.ts`, handoff 222), grepped for `bypassCSP`, `ignoreHTTPS`, port 8080, secrets and AI attribution, compared dependency files with main, and ran `npx playwright test --list` (no tests executed, no server started). Tests were not re-run by Security.

## Findings
| ID | Severity | Area | Location | Finding | Evidence | Remediation |
|---|---|---|---|---|---|---|
| T52-S-1 | LOW | Test config | `e2e/playwright.config.ts` line 38 | The desktop project's new `grepInvert: /@mobile/` replaces the top-level `grepInvert` (`/@isolation/`) for that project. The `@isolation` test (`harness.spec.ts`, "executed by hand ... excluded from the default run") is now listed in the default desktop run. | `npx playwright test --list` prints `[desktop] › harness.spec.ts:9:5 › Task 13 AC3 ... @isolation`. Main has only the top-level `grepInvert` (line 35), so this is a regression of the stated exclusion. The test itself is a harmless GET on the readiness URL, so there is no direct exploit. | Make the project value cover both, for example `grepInvert: process.argv.includes('@isolation') ? /@mobile/ : /@mobile|@isolation/` (or one shared constant used at both levels), then confirm `--list` shows no `@isolation` in the default run and that `--grep @isolation` still runs it. |

## Checks requested
- `bypassCSP`: none in code. The two matches are comments saying it is not used (`us-014-accessibility.spec.ts:8`, `us-014-page-inputs.spec.ts:10`). `ignoreHTTPSErrors`: none. VERIFIED.
- Config weakening: the only config change is the `grepInvert` line above. No change to `webServer`, `reuseExistingServer: false`, retries, workers, `baseURL` or port. The change does weaken the `@isolation` exclusion (T52-S-1). The new `@mobile` mechanism is otherwise correct (11 `@mobile` tests, none listed under desktop).
- Node `fetch` seeding: the constant is `http://127.0.0.1:18080/api/v1/books`. No other port is used, and port 8080 never appears in the spec. It calls only `GET`, `POST` and `DELETE` of the public books API with a `Content-Type` header and expects exact statuses (throws otherwise). It sends no cookies, tokens or custom headers and calls no outside host. Test data is synthetic ("Typical title NNNNN"). It bypasses the Playwright trace by design, so the traces and the HTML report (retained only on failure) hold no seed traffic. INFO: no timeout or `AbortSignal` on `fetch`, and the port is hard-coded rather than read from `baseURL`; both are acceptable for a local test, and a hang is bounded by the 900 s test timeout. `clearLibrary` deletes every book, which is safe only because the E2E server uses a temporary database (SC-33, unchanged).
- Secrets: none. AI attribution: none in the commit message, the handoff or the files; the author is the human identity.
- Dependencies: no change to `package.json`, `package-lock.json`, `e2e/package*.json` (empty diff against main). No new import beyond `@playwright/test` and local support files.
- No `skip`, `fixme` or `retries` added.

## Not verified
Tests and the 5.5 minute 5,000-book run were not re-executed. Timing figures were not checked. The jar was not rebuilt or probed (no application change in this task).

## Residual risks
None for the Sponsor at MEDIUM or above. T52-S-1 is LOW; Security does not accept it silently: fix it in the same branch (one line).

## Verdict: PASS WITH CONDITIONS
Condition (closes before merge): fix T52-S-1 so the `@isolation` test is excluded from the default desktop run again, and show the `--list` output. Security re-verifies by reading the fix commit and re-running `--list`. No CRITICAL or HIGH finding.
