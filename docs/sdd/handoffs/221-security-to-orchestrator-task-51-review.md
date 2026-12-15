# AUDIT_REPORT: Security review of Task 51 (long runs and timing figures)

- From: security. To: orchestrator. Type: AUDIT_REPORT. Date: 2026-12-14.
- Scope: branch `test/task-51-long-runs-and-figures`, commit 5d4e494, delivery handoff 219. Phase 4, per-task review (tests and notes only).
- Method: `git show --name-only` and full `git diff 5d4e494~1 5d4e494` read; grep of the diff for token, password, secret, settings, vendor and attribution strings; commit message and author checked; spec M-2, C-11, SEC-F-166 and SEC-F-174 re-read. Read-only: nothing was built, run or probed (the application does not run on this Windows host and the delivery's figures are the delivery's own).

## Findings

| ID | Severity | Area | Finding | Remediation |
|---|---|---|---|---|
| SEC-F-201 | LOW (watch item, reopens the condition of SEC-F-166) | Performance bound, availability | The delivery reports the first add at 4,999 maximum-size books on a fresh context at 3.8 to 4.8 s (`AddBoundWorstCaseIntegrationTest`) and 2.3 to 2.9 s (first add of C-08), against the 2 s bound of M-2 and C-11. Earlier cold figures: 0.44 s (Task 23b), 0.39 s (Task 41, jar), 1.64 s (my probe, SEC-F-131 era, 4 CPUs). Warm figures are 0.21 to 0.56 s. The delivery attributes it to the host (every Maven run spends 40 to 50 s in system time) but did not prove it. | Run `AddBoundWorstCaseIntegrationTest` and the cold first add on the reference POSIX host (Linux or macOS, the only platforms on which the packaged jar starts). If it is under 2 s there, close. If it is over 2 s there, STOP and report to the Sponsor, as SEC-F-166 required: no weaker test, no schema change without ASK FIRST. |
| SEC-F-202 | INFO | Evidence quality | The two new M-2 figure tests assert statuses only; `OVER` is printed on the console and does not fail. This is the spec's wording (Task 51 criterion 3, DEC-020) and the gating assertions stay in Tasks 23b and 41, so no assertion is weakened, but the figures live only in console output and the delivery table. | None needed. Keep the figures table of handoff 219 as the record. |

## Checks requested

| Check | Result | Evidence |
|---|---|---|
| No production file changed | PASS | The commit touches five files: three test classes under `backend/src/test`, `docs/sdd/progress.md`, handoff 219. No `src/main`, `pom.xml`, `config/`, workflow or hook change. |
| No secrets, no settings content | PASS | The diff has no token, key, password, URL with credentials or settings content. The only mention is the words "repository token expired ... user settings" in handoff 219 and progress.md (a description, no value, no path of the file's contents). |
| No AI attribution | PASS | Commit message, author and committer are the human's identity (`cferra`); the diff holds no vendor, model, trailer or "generated" text. |
| No weakened assertions | PASS | Default tier unchanged: `KILLS` is 5 and `SPEC_ITERATIONS` is 20 unless `-Dglober.longRuns=true`. `STATUS_CYCLE` gained a sixth element, and for rounds 1 to 5 yields the same values as before; the rating helper `(round-1)%5+1` equals `round` for 1 to 5. In the long tier no round repeats the previous value (status: reading, completed, unread, completed, reading, unread, then reading; rating 5 then 1). All former `assertThat` lines are kept, with the helper substituted for the array or counter. The 50-kill and 200-iteration tiers only add rounds. The new tests assert 200, 201 and 409 `DUPLICATE_BOOK`, and `total` 5000. |
| Test hygiene | PASS | Data are synthetic ("Typical title n"); no user path or secret; `@TempDir` data directory; random port. The system property is read with `Boolean.getBoolean`, no new dependency. |

## The cold first add above 2 s (SEC-F-166)

- Is the 2 s bound a security bound? It is an availability bound: the add holds the exclusive lock while the duplicate scan normalizes up to 4,999 rows, so the cost of one add is the cost of denying other requests to the single local user. SEC-F-166 made the margin a watch item and set the rule: a cold figure over 2 s means STOP and report to the Sponsor. DEC-030 puts the time thresholds of M-2 first in the order of what may be cut, so this is not a confidentiality or integrity matter and there is no remote amplification (loopback, one user, only the first add after a start, the cost does not grow with repeats).
- Evidence for "host, not product": warm adds on the same host are 0.21 to 0.56 s, and the host's system time is abnormal. Evidence against certainty: the packaged jar does not start on Windows (POSIX data-directory guard), so this host is not a supported platform and its cold figures cannot close or reopen the bound; they also were not measured on the artifact that ships (in-process Spring context, not the jar). Nothing here shows a product regression, and nothing shows it is absent.
- Ruling: not a blocker for this test-only commit, but SEC-F-166 is not closed by this task. The reference-machine run above is required before the Increment gate (it fits the existing "clean run" condition). Nobody may relax `AddBoundWorstCaseIntegrationTest` to make it green on this host.

## Controls

SC-13 (durability) and SC-14/SC-17 (bounds, list and add): no change to the controls; the long tier of C-13 is not executed (no POSIX host), so SC-13 stays as verified at the P0 tier (5 kills per operation) and DEC-037's 50-kill figure is NOT yet evidenced. S-08 and S-09 at 200 iterations (reported by the delivery, not re-run by me): evidence is the delivery's. Everything else: not affected.

## Not verified

Not run by me: the 200-iteration races, the figure tests, the 50-kill loop (no POSIX host and no Linux in this environment). The figures are the delivery's claims. SEC-F-174 (the pin of one cold-start run for nested JSON, target Task 51 in the ledger) was NOT delivered by this task; it stays open for the next test task, and the PM still owes the T-31 wording.

## Residual risks

None new for the Sponsor, except the conditional: if the cold first add passes 2 s on the reference machine, the Sponsor decides (SEC-F-166 rule).

## Verdict: PASS WITH CONDITIONS

1. SEC-F-201: run the cold first add and `AddBoundWorstCaseIntegrationTest` on the POSIX reference host before the Increment gate; if over 2 s, report to the Sponsor. Does not block merging this commit.
2. The C-13 long loop (50 kills per operation) runs on a POSIX host before the gate; until then DEC-037 is not met for that row.
3. SEC-F-174 stays open (not part of this delivery).

Next step: Liaison audit; the orchestrator schedules the POSIX run. Ledger updated in `docs/sdd/active-conditions.md`. Nothing committed or pushed by me.
