# Handoff 217: Audit report, Task 46 (styles polish)
- From: liaison | To: orchestrator | Phase: 4 | Round: 1 | Type: AUDIT_REPORT
- Mode: F (with G). Reviewed: handoffs 213, 215, 216, `tasks.md` Task 46, commit 0427e60 (`frontend/css/styles.css`, `frontend/css/tokens.test.js` read in full).

## Verdict: ACCEPT (Task 46)
Non-blocking notes below. Security: `increment`, so the Increment 3 Security review still has to see it before the Sponsor gate.

## Layer 1, compliance
- Scope: the commit touches only `frontend/css/styles.css`, `frontend/css/tokens.test.js` and handoff 216. No JS, HTML, CSP, backend, e2e or dependency change. Matches the Task 46 file list.
- Size: `styles.css` is 292 lines, `tokens.test.js` is 235 (limit 300). The backend pom excludes `**/*.test.js` from the jar, so the test file is not served.
- Colours: every colour is written once in `:root` (two new tokens, `--error` and `--backdrop`, replace the three literals). No `@import`, `url(` or `@keyframes`.
- Hygiene (1b): one commit, human identity, Conventional Commits with `[Task-46]`, no trailers or tool names, not pushed. The untracked `.claude/worktrees/` is not in the commit; keep it out of any later commit.

## Acceptance criteria
1. Contrast (US-014.2, .3): PASS. The test computes the WCAG 2.1 formula, checks the formula against known values (21:1, 1:1, 4.54:1 for #767676), and asserts 4.5:1 for 7 text pairs and 3:1 for 6 boundary and ring pairs. 14/14 tests pass when I ran the file.
2. Containment (US-014.6): PASS. `.entry` and `dialog` have `overflow-wrap: anywhere`, `min-width: 0`, `max-width: 100%` and `overflow: hidden`. The test asserts each, and has a self-test that strips the rules and expects gaps.
3. Motion (US-014.5): PASS. No animation or transition anywhere; one reduced-motion block (`*`, `::before`, `::after`) sets `animation`, `transition` and `scroll-behavior`, with `!important`.
4. Text with colour (US-014.3): PASS, with a note on oracle strength (finding N-2). The "Error: " prefix is generated text on `.field-error` and `.entry-message`, and the test asserts it.

## Ledger item, handoff 213 follow-up 2
CLOSED. The focus ring is `outline: 3px solid var(--focus)` with `outline-offset: 2px`, a real outline and not a box-shadow. The test pins the exact declaration and forbids `outline: none` or `0` in any rule. This satisfies the Task 47 computed-outline assertion. Delivery 216 also reports the keyboard and axe specs green (54 of 54).

## Test Gate (would the tests fail if the rules were removed?)
I ran 8 mutations of a copy of the stylesheet against `tokens.test.js` (copies in the scratchpad). Each one made the suite fail (1 failure, 2 for the containment case):
- `outline: none` on the ring.
- A lighter `--focus` (below 3:1).
- A lighter `--border` (below 3:1).
- Removing `overflow-wrap: anywhere` from a containment rule.
- Removing every `min-width: 0`.
- Replacing the reduced-motion `animation: none` with an animation.
- Adding `transition: all 1s` to `dialog`.
- Removing the `"Error: "` content.

The oracle is the spec (WCAG ratios, US-014.6 wrap or clip), not a mirror of current values.

Process note: my first mutation attempt edited `frontend/css/styles.css` in place. I restored it at once, and `git status` shows no change in `frontend/`. I redid the mutations on copies.

## Not re-run
E2E results (54 passed, desktop project) and the jar rebuild come from handoff 216. I did not re-run them. The full suite was not run, by Sponsor decision for this phase.

## Notes (non-blocking)
- N-1: the stylesheet test reads CSS with a small parser (one at-rule level, fails closed on `@import`, `url(`, `@keyframes`). The risk is stated in 216.
- N-2: the test "never hides the status text of an entry" is nearly vacuous. The stylesheet has no `.entry-status` or `.entry-rating` rule, so the loop checks nothing today. The real evidence for "status carries text" is the entry view's rendered text and the E2E/axe specs, not this test. It is a guard against future CSS, which is acceptable. A mutation that hides status text would pass.
- N-3: the ring is not checked against the dialog backdrop. This is acceptable because the dialog has its own `--bg`, which the ring pair already covers.
- N-4: ledger item "Task 43 follow-up: axe scope" lists "the 360 px mobile project is not scanned (candidate for Task 46)". Task 46 did not take it, and it is outside the Task 46 acceptance criteria. It stays open for Task 48 or the Security review. Raise it with the PM if the Sponsor wants it before the tag.
- N-5: the generated "Error: " prefix is announced by current screen readers (stated in 216). A manual check is not in scope.

## Documentation fixes made (follow-up 1 of handoff 213)
- `docs/sdd/tasks.md`, file lists only (criteria unchanged), each noted as aligned by the Liaison with a reference to this handoff:
  - Task 44: added `us-013-timeout-updates.spec.ts` (new) and `e2e/support/answers.ts` (new shared helper).
  - Task 45: added `us-014-page-inputs.spec.ts` (new) and the shared helper `e2e/support/answers.ts`.
  - Task 47: added `us-012-keyboard.spec.ts` (new).
- `docs/sdd/status.md`, audit column only: Tasks 44, 45 and 47 set to `ACCEPT WITH FOLLOW-UPS (213)`, and a new Task 46 row (`IN_REVIEW`, audit `ACCEPT (217)`, brief 215, delivery 216, commit 0427e60). The Security column for 44, 45, 47 and 46 is left for the orchestrator (handoff 214 is the Security verdict for 44, 45, 47). The PM or orchestrator should confirm the state wording.

## Next
Increment 3 Security review (it should see SEC-F-094 and SEC-F-138 from handoff 213, and this task), then the Sponsor gate. The orchestrator opens the pull request only after the Sponsor approves. Remind: update `progress.md`, the board state and the merge commit in the merge change. Task 46 is stacked on the chunk 44+45+47 branch (PR 60, already merged per `git log`); check that the branch rebases cleanly on `main` before the pull request.
