# Brief: Task 46 Styles polish (orchestrator to sdd-frontend-developer)

Branch `feature/task-46-styles-polish` (stacked on the chunk 44+45+47 branch, PR 60). Implement Task 46 exactly as defined in `docs/sdd/tasks.md` ("Task 46: Styles polish"): edit `frontend/css/styles.css`, add `frontend/css/tokens.test.js`.

Ledger items from the Liaison audit (handoff 213): the focus ring must be a real `outline` (Task 47 asserts the computed outline: neither none nor zero width); keep 3 px ring. Existing E2E specs (axe scans, keyboard, safe rendering) must keep passing.

Constraints: no animation or transition anywhere, a `prefers-reduced-motion` block; overflow-wrap/containment for list item and each dialog; status and errors carry text as well as colour; contrast by the WCAG formula computed in the test (4.5:1 text, 3:1 control boundaries and ring). No inline styles, no CSP change, no JS changes beyond the test, no new dependency. Files at or under 300 lines.

Verify: `node --test "frontend/**/*.test.js"`, then rebuild the jar and run only the accessibility, keyboard, add-book and status-rating specs once. Commit with `style(frontend): colour tokens, focus ring, containment, reduced motion [Task-46]`, no trailers, no tool names, never --no-verify, do not push. Write delivery `docs/sdd/handoffs/216-frontend-to-liaison-task-46-delivery.md` (compact: criterion-to-test table, run summaries, deviations, findings). STOP and report on any spec gap or need outside the file list.
