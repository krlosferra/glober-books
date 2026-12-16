# GloberBooks: Active Conditions Ledger

- Owner: orchestrator (writes), Spec Liaison and Security reviewer (add and close items in the same change as their report)
- Created: 2026-11-10 (constitution 1.7). Built from `security.md`, `security-log.md`, `status.md`, the Decision Log of `spec.md` and the handoffs up to 161.
- **Purpose:** the single living list of what is still open. Read this instead of old handoffs and instead of the historical findings log. A task brief copies from here the items whose target is that task.
- **Authority:** when a row of `security-log.md` or an old handoff disagrees with this file on whether something is open, this file wins. When you close an item, delete its row here and write one line in "Closed since the ledger was created".
- **Not a log:** closed items are not kept (they live in the handoffs and `security-log.md`).

## 1. Sponsor decisions and actions

| ID | Item | Why it is open |
|---|---|---|
| S-2 | Repository stays public for now (Sponsor 2026-11-13); the Sponsor decides later whether to make it private | `private: false`: all 188 documents, including the findings and accepted risks, are public. |
| S-5 | Platform protection (SEC-F-003, SEC-F-005): protected `main`, `hygiene` as a required check, credential scoping | Repository side done; platform settings are the Sponsor's. |
| S-7 | Delete the leftovers in the container root: `/x` and `/run1.log` | Created by review probes; the environment blocked their removal. Not part of the repository. |

## 2. Conditions assigned to a task

| ID | Severity | Target | Condition |
|---|---|---|---|
| Slow-reader test | LOW | any later backend test change | Assert that the eight slow readers got `HTTP/1.1 200` and more than zero bytes (Liaison F-3 of handoff 162). |
| SEC-F-106 | LOW | backlog, before the tag only if the Sponsor wants it | Handoff 166: `127.0.0.256` is refused (Host 400, bind refused) here, but the start policy still hands an invalid dotted literal to `getByName`, which may do a name lookup. Check octets 0..255 first (a few lines in `StartupPolicy`, a protected surface: reviewed alone). Not accepted by Security (loopback binding). |
| SEC-F-148, SEC-F-196 | LOW, INFO | 49+50 (Liaison) | The body is read up to 16 KiB (10 s) before route, id and query are judged (`RequestGateFilter.gate`); delivery 164 section 7 says the opposite. Correct the sentence; the order is the known body-before-route debt item. |
| T-33 wording, E-28 prelude | INFO | PM (see section 6) | SEC-F-195: Tomcat's first parse error logs one INFO line with the bad header or target. E-28: `FOO` without `Content-Type` gives 415, the Appendix D prelude sends JSON so the row is met. |
| SEC-F-201 (reopens SEC-F-166), C-13 long loop (handoff 221) | LOW | the Increment 3 gate, on a POSIX host | Cold first add at 4,999 maximum-size books was 3.8 to 4.8 s on the Windows workstation (2 s bound); run `AddBoundWorstCaseIntegrationTest` and the cold add on the reference host; if over 2 s there, STOP and report to the Sponsor (no weaker test). Also run `DurabilityIntegrationTest` with `-Dglober.longRuns=true` (50 kills per operation; not run on Windows). |
| SEC-F-174 | INFO | 51 (not delivered; next test task) | Pin one cold-start run for nested JSON (first request of a JVM took 200 to 306 ms; T-31 bound is 300 ms; the PM words T-31 "after the first request of the JVM"). |
| SEC-F-094 | LOW | 45 or earlier (frontend) | Extend the `sources.test.js` rules (template literals, array join, `Reflect.get`, `window.open`, `location`); the E2E XSS test is the real control. |
| Liaison F-37-1 (handoffs 193, 197, 201) | MINOR | F-37-1 CLOSED by handoff 201 (Task 54 accepted by the Liaison, commit 4bac369). OPEN: PM debt only | Fix delivered: focus falls back to the "Status of <title>" control, one unit test and one E2E assertion. Still open for the PM: a spec line and a plan line for the focus rule (plan assumption P-F2). |
| SEC-F-138 | LOW | a later E2E task | `Set-Cookie` and `Location` absence assertions in the guard; the foreign-origin check sees http(s) only; also assert empty local, session storage and cookies after the add flows (not asserted in Task 29; checked once in handoff 174). |
| SEC-F-133, SEC-F-134, SEC-F-135 | LOW | backlog | E2E launcher: assert mode 0700 and the owner of its temp dir; remove the empty temp dir when its own check fails; SIGHUP is not forwarded and a SIGKILL of the launcher orphans the java process. |
| Liaison F-29-2 (handoff 181) | LOW | PM (backlog) | At 320x90 the duplicate dialog (UA `max-height`, `overflow: hidden`) hides its heading and question; buttons stay reachable. Decide whether a minimum height (for example 320x256, WCAG 1.4.10 reflow) is a requirement; if yes add one E2E assertion that heading and question are visible there. Any CSS change touches the US-014.6 containment rules: PM line first. |
| Liaison F-52-1 (handoff 223) | MAJOR (test oracle, non-blocking) | frontend, before Task 53 | `measurements.spec.ts` (and the same helper in `us-014-safe-rendering.spec.ts`) checks containment with `boundingBox` of block `<p>` elements, whose box width is the container width however long the word is; with `overflow: hidden` on `.entry` and `dialog`, removing `overflow-wrap: anywhere` clips text invisibly and no assertion fails. Add, for each text element, `el.scrollWidth <= el.clientWidth` (and the same for the item and dialog), or measure the text with a `Range`. |
| Liaison F-52-2 (handoff 223; delivery 222 calls it F-45-1, an ID not found in handoffs 212 or 213) | LOW | PM (backlog), with F-29-2 | Dialog text with the 500-code-point word is taller than a 700 px high viewport and clips by design (`overflow: hidden`); vertical containment is not asserted for dialogs. Decide with F-29-2 whether a dialog may clip at short heights. |
| Task 43 follow-up: rating-test fragility (handoff 209) | LOW | a later E2E task | `us-012-status-rating.spec.ts:222` and `:243` (three variants): `radio.check()` races the re-render when the radio is meant to disappear; use `click()` plus an explicit post-condition assertion. Failed in one full run on the Windows workstation, passed 6 of 6 alone. |
| Clean E2E run (handoffs 208, 209) | LOW | the Increment 3 gate | The full E2E suite was 94 of 100 on the workstation (3 smoke tests in `us-010-library-view`, the 1,000/5,000 timing test, the two rating tests); a clean run is needed before the increment closes. The timing test was not re-run (Sponsor: no extra performance testing in this phase). |
| Task 43 follow-up: axe scope (handoff 209) | INFO | 46 or 48 | The hand-written name check does not resolve `aria-labelledby`; the 360 px mobile project is not scanned (candidate for Task 46); Task 48 aligns the constitution pin table (`@axe-core/playwright` 4.14.0, exact) and `frontend-testing.md`. |
| Liaison F-1 to F-3 of handoff 173 | closed by handoff 181 (Task 29) | none | Messages-update counts, one POST on repeated submit, Tab and Shift+Tab after a text click, spec literals, hostile strings and CSP are asserted; the short-viewport remainder is F-29-2. |

| `@slow` tag | LOW | 48 | Tag the 5,000-entry E2E test `@slow` and exclude it from the default run (`grepInvert` in `playwright.config.ts`, a Task 13 file); decided by the Sponsor 2026-11-13: Task 48. |
| Playwright MCP (Sponsor decision 2026-11-13) | INFO | on the Sponsor's explicit order | Investigate why the Playwright tool server never reaches the agents. Do not start until the Sponsor says so. |

## 3. Standing rules (no task; every reviewer keeps them in mind)

| ID | Rule |
|---|---|
| SEC-F-159 | `@WebMvcTest` slices do not load `WebMvcConfig` and use the lenient `@RequestBody` processor: strict-body claims are proved only by unit or full-context tests. |
| SEC-F-169 | Any future numeric JSON field needs the same text-length check as the rating reader (Jackson `maxNumberLength` counts digits, not the sign). |
| SEC-F-168 | The capacity and duplicate rules depend on the one-connection pool and the exclusive lock: any change of pool size or locking needs a new Security review. |
| SEC-F-180 | Keep `org.hibernate` at INFO; never raise SQL or `org.hibernate.orm.jdbc.error` logging (SC-14, SC-37). |
| SEC-F-093 | Re-run the seeded MD5 check of Find Security Bugs on every SpotBugs bump. |
| SEC-F-083 | Nine transitive coordinates are tree-present and listed; any new transitive coordinate is a finding (baseline `config/dependency-tree.txt`). |
| SEC-F-162 | The duplicate key lower-cases without case folding by decision (DEC-001, T-40): false negatives are spec-accepted. |

## 4. Accepted limits (state them in the release notes)

| ID | Limit |
|---|---|
| R-25 | Race between the guard check and the database open: detected after the open, not prevented (accepted by the Sponsor 2026-11-06). |
| R-26 (E-37 row 1) | `GET  /  HTTP/1.1` (repeated spaces, also a tab, a leading CRLF or a bare LF line end) is served as if it had one separator; Tomcat 11.0.27 cannot be set to refuse it and a filter cannot see the raw line; no gate versus container disagreement was found (accepted by the Sponsor 2026-11-12; the PM amends the spec row). |
| Slow readers (SEC-F-194) | A non-reading or trickle reader is cut at about 5 s by Tomcat; eight reconnecting non-readers delay each request by 4.5 to 5 s; no response-write timeout (accepted by the Sponsor 2026-11-12 with R-24; mention it in the release notes). |
| R-24 | Slow-sending (drip) clients hold worker threads beyond the 5 s timer (accepted for Tasks 16 to 48; renewed by the Sponsor 2026-11-12 for the release). Figures of handoff 166: 8 body drips delay every request 2 to 8 s; 130 request-line drips deny the service while held. |
| R-13, R-23 family | Tomcat-first pages (SEC-F-151, SEC-F-128, SEC-F-172): HTML 400, 404 or 405 without the security headers, no product, version or echo; pinned by `PreApplicationIntegrationTest` (Accepted by Security under constitution 1.5, 1 of 5 this phase). |
| SEC-F-186 | A kill between the extraction of the driver's native library and its narrowing leaves a 0644 file inside the 0700 `tmp` until the next start. |
| SEC-F-184 b, c | The owner is compared by name, not by numeric uid; modes with set-uid or ACLs are invisible to the guard. |
| SEC-F-191, SEC-F-192 | `quick_check` loads an oversized cell into native memory (about 2.5 s for 400 MB, never on the Java heap); `application_id` and `user_version` are not checked; invalid UTF-8 in a stored title is served as U+FFFD. |
| SEC-F-181, SEC-F-188 | SIGKILL is not power loss; pragmas are read in the application's own `DataSource`, not inside the launched jar (that would need a test-only switch, A-09); reviews ran as root. |
| Untested | A journal that is a symlink, an empty main file plus a non-empty journal, a non-POSIX or lock-less file system. |

## 5. Optional hardening (no deadline)

SEC-F-152, SEC-F-154 (replace the regex matcher in `isWhiteSpace`), SEC-F-123 (log pattern strips only six characters), SEC-F-129 (URI-based decode in the static catalog), SEC-F-115 (negative control that the error valve is used), SEC-F-040 and SEC-F-041 (the remaining parts of hook and wording items), SEC-F-026 (the session's Git identity is the tool's; unreachable commits; `useConfigOnly` unset).

## 6. Debt for the PM (documents, no code)

| Item | Where |
|---|---|
| Reword criterion 1 of Task 34a-2 ("pragmas read back in the application's own `DataSource` with the real configuration"); list `NativeDirectoryModes`, `OwnerOnlyCheck` and `StoredLibraryHeader` in the file lists of 34a-2 and 34b | `tasks.md` |
| Reword criterion 3(iii) of Task 34b: the main file bytes are unchanged; SQLite may delete a garbage journal; record that a row breaking INV-1, INV-4 or any CHECK is reported as damaged because `quick_check` runs first; plan note on the stricter DDL equality and the shared-lock header step | `tasks.md`, `plan.md` |
| Reword T-17 and T-19 (the body `{}`) and add `{"rating":{}}` under T-18; T-31 "after the first request of the JVM" | `spec.md` |
| E-37 row 1 (`GET  /  HTTP/1.1`): amend to "the container may accept repeated SP or HTAB; normal answer" (R-26, S-9); T-33 "no application log line" (a malformed header gives one container line); the full `verify` does not fit 9 minutes (about 60 s more with Task 49+50) | `spec.md`, `plan.md` |
| List `BookRatingControllerTest` and the message constants in Task 31b; branch name of 41+42 | `tasks.md` |
| Amend E-10, E-26 row 5, a spec line for the 10 s total read deadline, accept duplicate `q` and quoted parameters (SEC-F-143), empty-state and h2 "Add a book" wording, Task 14 criterion 3 jar-command wording, body-before-route order for GET, file-list deviation of Task 16 | `spec.md`, `tasks.md` |
| Plan amendments: logging keys, `GlobalExceptionHandler` takes `RouteTable`, encoding key and `onRead`, the 6-minute full `verify` time | `plan.md` |
| Resolver, `StatusDeserializer`, projection and `discard` plan notes are DONE (plan.md of 2026-11-06) | |
| `HeaderPolicyTest` exact equality; `library.reset()` first use at the first DELETE task | tests |
| Spec lines (handoff 173): the focus target after "Try again" and "Show all books" (the "Your books" heading, as the delete target of US-012.5); field-level failures write nothing to the "Messages" area (US-013.4, CR-5); the model field `everLoaded` is dead (Task 28 or later) | `spec.md`, `tasks.md` |

## Closed since the ledger was created

S-4 closed (handoff 206, Task 55 Security review, PASS): SEC-F-126 closed; `static-locations` removed from application.yml and verified on the rebuilt jar (no resource handler, nothing served beyond the literal catalog).

S-1 closed: the Sponsor created tag `v0.2` on 074b8a6 (verified on the remote, 2026-11-13).

Handoff 197 (Task 39+40 audit): F-39-1 fixed (commit 20f4801; `longTitle` builds 500 code points). Sponsor answers of 2026-11-13: S-3 confirmed (DEC-035, DEC-036, DEC-037: the PM marks them CONFIRMED in the Decision Log); R-27 stays accepted; F-29-2 stays a pending Sponsor decision (possibly a UI/UX review in the last phase).

Handoff 194 (chunk 37 and 38 Security review, PASS): closed SEC-F-200 (busy record of a removed entry) and confirmed F-35-1 on the jar; no new finding; SEC-F-094 kept (the rules of `sources.test.js` were not extended).

Handoff 193 (chunk 37 and 38 audit): closed Liaison F-35-1 (setStatus, setRating, clearRating and deleteBook are awaited in one try/catch in `send`; verified in code) and F-35-2 (test added). Opened Liaison F-37-1 below. SEC-F-094 kept.

Task 41+42 merged (pull request 45): the README memory bound sentence is fixed (Liaison F-1). Sponsor decisions S-6, S-8 and S-9 accepted on 2026-11-12 (moved to the accepted limits).

Handoff 186 (Task 35 Security review, PASS): closed SEC-F-097 (non-GET Content-Type rule verified on the new PUT and DELETE wrappers); no new finding; SEC-F-094 kept.

Handoff 182 (Task 29 Security review, PASS): no new finding; SEC-F-094 and SEC-F-138 kept; the F-29-1 focus-trap fix accepted.

Handoff 178 (Task 28 Security review, PASS): closed SEC-F-197 (fix verified) and SEC-F-198 (accepted LOW, register row R-27); SEC-F-094 and SEC-F-138 kept.

Handoff 174 (chunk 24 to 27 Security review): closed SEC-F-095 and SEC-F-132 (field messages are rendered with `textContent`, proved on the real page); SEC-F-094 kept; SEC-F-197, SEC-F-198 opened.

Handoff 166 (Task 49+50 Security review): closed SEC-F-151, SEC-F-128, SEC-F-172 (moved to accepted limits), SEC-F-153, SEC-F-105, SEC-F-166, SEC-F-167 and the Task 41+42 Security close-out; SEC-F-147 moved to S-8 (renewal); SEC-F-106 kept; SEC-F-148 corrected.
