# TASK_DELIVERY: Task 51, Long runs and timing figures

- Branch `test/task-51-long-runs-and-figures` from `origin/main`; commit: see `git log -1` of the branch (subject `test(backend): long runs and timing figures [Task-51]`). Not pushed.
- Changed: `DurabilityIntegrationTest`, `ConcurrencyRaceIntegrationTest`, `CapacityPerformanceIntegrationTest`, `docs/sdd/progress.md`, this file. Nothing else. No production code, `pom.xml` or `status.md` change (there is no Task 51 row in `status.md`; the orchestrator owns it).

## Criteria to tests
| Criterion | Where | Result |
|---|---|---|
| 1. C-13 kill loop, 50 iterations per operation (DEC-037) | `DurabilityIntegrationTest`: `KILLS` is 50 with `-Dglober.longRuns=true` (default 5, the P0 tier); status and rating values cycle so no round repeats the previous value | OPEN: cannot run on this host (Finding 1) |
| 1. S-08 and S-09 at 200 iterations | `ConcurrencyRaceIntegrationTest.statusReadingAndRatingFourTogether...S08` and `statusCompletedRatingClearAndDelete...S09` (`SPEC_ITERATIONS` is 200 with the same switch). The task names `ConcurrencyIntegrationTest`, but S-08 and S-09 are in this class | PASS, 200 and 200 |
| 2. Figures of M-2 and C-05 recorded once (DEC-020) | `CapacityPerformanceIntegrationTest`: new `figuresOfTheListAtFiveThousandTypicalBooksAndOfTheSingleBookOperationsAreRecordedM2` and `figuresOfTheAddAndOfTheDuplicateAt4999MaximumSizeBooksAreRecordedM2`; C-05 by the existing test. The `EVIDENCE M-2` lines carry `ok` or `OVER`; only statuses are asserted | recorded |
| 3. Figure over its threshold reported open | Findings 1 and 2 and the figures table | reported |

Test specification: expected statuses are the spec's (add 201, duplicate 409 `DUPLICATE_BOOK`, other calls 200, list `total` 5000). The M-2 thresholds are printed, not asserted, so a slow figure is reported and does not hide in a red build (Task 51 criterion 3); the P0 bounds are asserted in Tasks 23b and 41.

## Run summary
`./mvnw verify` could not run on this host (expired repository credential in the user settings, not touched; SpotBugs, the surefire provider 3.5.6 and the JUnit launcher 6.0.3 are not in the local cache). `test-compile` ran with Checkstyle: 0 violations. The classes were run through the Jupiter engine directly (`-Dglober.longRuns=true` for the race class).

| Class | Tests | Result |
|---|---|---|
| `ConcurrencyRaceIntegrationTest` (200 iterations) | 3 | 3 passed (S-08, S-09, SEC-F-177) |
| `CapacityPerformanceIntegrationTest` (3 runs) | 4 | 4 passed each time |
| `DurabilityIntegrationTest` | 5 | not runnable on Windows (Finding 1) |

Each class also reports `Failed to close extension context` at class end: the static `@TempDir` holding the live SQLite file cannot be deleted on Windows while the Spring context is open. It is a Windows teardown artefact that also affects unchanged classes, not a test failure.

## Figures (this host, milliseconds)
| Figure | Threshold | Measured |
|---|---|---|
| List, 5,000 typical books (40 characters) | 1,000 | 90 to 166 (first runs 138 to 341) |
| Get one book | 300 | 10 to 28 |
| Change status | 300 | 47 to 219 |
| Set rating / clear rating | 300 | 51 to 118 / 24 to 60 |
| Delete | 300 | 24 to 34 |
| Add on typical data | 300 | 128 to 140 |
| Add matching none, 4,999 maximum-size books (warm) | 2,000 | 207 to 558 |
| Duplicate add, 4,999 maximum-size books (warm) | 2,000 | 212 to 462 |
| C-05 list of 5,000 maximum-size books, 14,641,684 bytes | none (recorded) | 3,334 to 4,731 |
| First add on a fresh context at 4,999 maximum-size books | 2,000 | 3,785 to 4,799 (`AddBoundWorstCaseIntegrationTest`); 2,271 to 2,877 (first add of C-08) |

## Findings
1. OPEN, environment: the 50-iteration C-13 loop did not run. The host is Windows 11 with no Linux distribution and a stopped Docker engine; the packaged jar exits 1 at start (POSIX-only data directory guard) and the test creates POSIX attributes. Run `./mvnw verify -Dglober.longRuns=true` (or the one class) on a Linux or macOS machine.
2. OPEN, to confirm on the reference machine: the first add at 4,999 maximum-size books on a fresh context is over 2 s here (3.8 to 4.8 s; Task 23b measured 442 ms and Task 41 cold jar figures 387 to 392 ms), so the P0 test `AddBoundWorstCaseIntegrationTest` fails on this host, and C-05 is 4 to 6 times slower than in Task 41. Every Maven run here spends 40 to 50 s in system time, so the host is the likely cause. No production defect was shown and no production code changed. The warm figures are well inside M-2.
3. Tooling: the full build is blocked on this host. The orchestrator should run the full build and the long tier on a working POSIX host before the Sponsor gate.
4. Decision for the Liaison: the long tier is a system property with the P0 tier as default instead of changed constants, so the P0 gate keeps its speed; Maven passes `-Dglober.longRuns=true` to the forked test JVM.

## Resume point
Done: code, notes, local commit. Next: a POSIX host runs the long tier and the full build; Liaison audit.
