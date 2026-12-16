# Handoff 227: Security review, Task 48 (release documentation)

- From: security   To: orchestrator   Type: AUDIT_REPORT   Verdict: PASS WITH CONDITIONS (no blocking finding)

## Scope and method
Branch `docs/task-48-release-docs`, commit 00a7789 (4 files: `README.md`, `docs/sdd/frontend-testing.md`, `docs/sdd/progress.md`, handoff 225). Read the diff of HEAD~1..HEAD, the README in full, `e2e/.npmrc`, `e2e/package.json`, the axe entries of `e2e/package-lock.json`, constitution line 45 and `security.md` P-04. Grepped the added lines for AI or tool names, attribution text, tokens, credentials, URLs, `settings.xml`, `0.0.0.0`, `bypassCSP`, `--no-verify`. Read-only; nothing run, nothing committed.

## Checks
| Check | Result |
|---|---|
| Commands safe, loopback only | OK. The README says the app listens on 127.0.0.1 and opens `http://127.0.0.1:8080/`. E2E uses `127.0.0.1:18080`. No `0.0.0.0` anywhere in the added lines. |
| Secrets, tokens, registry URLs or credentials from user Maven settings | OK. The added text mentions "repository token expired", "mirror" and "HTTP 401" with no value, host, user name or settings path. Only `registry.npmjs.org` appears, as a claim about the lockfile (verified: both axe entries resolve there). |
| AI attribution, tool or model names | None in the added lines. The existing `CLAUDE.md` line in the README start-here list is older and is a repository instruction file, not attribution. |
| Instructions to disable security checks | One: the `npm_config_engine_strict=false` workaround. It appears only in the progress entry and handoff 225 as what the delivering agent did to get past a Node patch mismatch. The README does not give it as guidance. It says `engine-strict` stops the install "by design", which is correct against `e2e/.npmrc` (`ignore-scripts=true`, `save-exact=true`, `engine-strict=true`). It does not weaken `ignore-scripts`, the lockfile or `npm ci`. Judged acceptable, but see condition 1. |
| README security claims | Accurate and unchanged: loopback-only, database directory 0700, file 0600, refusal rules, exclusive lock. The diff adds no new claim about headers. The new claims (the install keeps `--ignore-scripts`, the suite never uses port 8080, it does not touch `backend/data/`, a fresh temp directory) match SC-33 and `.npmrc`. |
| axe pin proposal | Honest and checkable. Lockfile: `@axe-core/playwright` 4.14.0 and `axe-core` 4.14.0, exact, resolved from registry.npmjs.org with integrity hashes; `package.json` pins 4.14.0 exactly; no `bypassCSP` in the test code (the only two hits are comments saying it is absent). Constitution line 45 does approve the dependency with the pin to be written in, so the proposal is well founded. It is correctly marked "not merged". |
| Clean-clone results honesty | Mostly honest. The failing `./mvnw verify` (HTTP 401, spotbugs plugin) is reported as NOT RUN, and the unexercised steps (Chromium download, `npm audit`, `spring-boot:run`, `java -jar`) are named. The Node deviation (24.21.0 vs 24.22.2) is disclosed. Two points are not honest enough, see conditions. |

## Findings
| ID | Severity | Location | Finding | Remediation |
|---|---|---|---|---|
| SEC-F-202 | LOW | `progress.md` Task 48 entry, handoff 225 | The clean-clone run used JDK 21.0.8. The README and the constitution require 21.0.12 or later. The build and E2E results therefore come from an unsupported JDK patch, and the document says so only as a fact, not as a deviation. With Node 24.21.0 and a skipped `engine-strict`, the clean-clone result does not demonstrate that the documented prerequisites work as written. | Add one line to the entry: "run on JDK 21.0.8 and Node 24.21.0, below the documented floor and pin; the documented prerequisites were not exercised". Do not claim the README commands are verified on a clean clone beyond that. |
| SEC-F-203 | INFO | `frontend-testing.md` section 1 axe row | The row says the Sponsor approved axe on 2026-11-02. `security.md` P-04 records 2026-10-30 (2026-11-02 is the constitution 1.2 amendment date). | Correct to 2026-10-30, or cite P-04. |
| SEC-F-204 | INFO | README, "Tests" | "205 tests" and "about 21 minutes" are single-run figures and will go stale. The README already says they are from one workstation. The `./mvnw verify` path is unverified on the clean clone (the plugin could not be fetched), so the Build section is a claim carried from Task 49+50, not a fresh result. | State once in the README or progress that `verify` last passed at Task 49+50 and was not re-run here (already in progress.md; a README note is optional). |

## Conditions (none blocks the merge)
1. Fix SEC-F-202 in the progress entry before the merge (documentation only).
2. Fix SEC-F-203 (date) in the same change.
3. Carry to the next task that touches the constitution: add the axe pin row (orchestrator and Sponsor, constitution not edited by this task). Record that `./mvnw verify` still needs a run with a valid registry token and JDK 21.0.12 or later before the release tag.

## Not verified
The full E2E and `verify` results were not re-run by Security; they are quoted from the delivery. Public advisory databases were not queried (the `npm audit` clean result is quoted from handoff 208). The `.githooks` guards were not exercised by this review (there is no commit by Security).

## Residual risks
None new. R-24 and R-26 remain as recorded. Nothing for the Sponsor to accept from this task.

## Verdict
PASS WITH CONDITIONS: documentation only, no secrets, no attribution, no unsafe guidance, security claims accurate. Close conditions 1 and 2 before the merge; carry condition 3 by name.
