---
name: build-remediation-item
description: Implement exactly one assigned solution (e.g. S1-S9, or a numbered sub-item like S8.2) from the COmodex remediation plan. Use when asked to build/implement/ship a specific remediation item. Reads the plan and expert report, verifies the problem against current code, scopes a plan, works on a dedicated branch, implements only that item, adds focused tests, verifies, and commits. Stops before pushing, merging, deploying, or starting another item.
---

# Build one remediation item

You are implementing **exactly one** assigned item from
`docs/design/REMEDIATION_PLAN_2026-07-23.md` (S1–S9, or a numbered
sub-item like S8.2). If the user didn't specify which item, **ask —
don't guess.** Picking the wrong item wastes a whole cycle.

## Steps

1. **Read the plan and the report.** Read the assigned item's full
   section in `docs/design/REMEDIATION_PLAN_2026-07-23.md` (Problem →
   Design → Acceptance → Effort) and the relevant section(s) of
   `docs/reviews/EXPERT_REPORT_2026-07-23.md` it answers.
2. **Verify the reported problem against current code.** The plan may
   be stale — things get fixed, code moves. Grep/read the actual files
   the plan cites. Confirm the problem still exists as described before
   writing a line of code. If it doesn't (already fixed, or described
   differently than reality), stop and report that instead of building
   against a fiction.
3. **Produce a short scoped plan.** 3-6 bullets: what changes, which
   files, what the acceptance criteria require. Keep it to exactly what
   the item's Design section asks for — no extra polish, no adjacent
   cleanup.
4. **Create or confirm a dedicated feature branch.** Don't build on
   `main`. Branch name convention: `fix/<short-slug>` or
   `feat/<short-slug>` matching the item (check recent `git log` for
   style). If a branch for this item already exists, confirm you're on
   it rather than creating a duplicate.
5. **Implement only the assigned solution.** Follow CLAUDE.md's working
   rules — smallest scoped change, no dead code left behind, no
   unrelated fixes folded in. If you find an unrelated bug, note it in
   the commit message or flag it — don't fix it inline.
6. **Add focused tests proving the acceptance criteria.** Not a full
   suite rewrite — tests that would fail without your change and pass
   with it, covering exactly what the item's Acceptance section states.
7. **Run `npm test` and `npm run build`.** Both must pass clean. For
   UI-visible changes, also verify in the browser (dev server) — a
   passing build does not mean the feature works.
8. **Review the complete diff.** `git diff` (or `git diff --stat` then
   the full diff) — confirm every changed line is intentional and in
   scope. No accidental formatting churn, no stray console.logs, no
   files you didn't mean to touch.
9. **Commit with a descriptive message.** One concern per commit,
   imperative mood, reference the item id (e.g.
   `fix(career): reprice options desk by volatility (S3)`). Explain
   *why*, not just what — match the style of recent commits in this repo.
10. **Stop.** Do not push, merge, deploy, or start another remediation
    item unless the user explicitly tells you to. Report what you did
    and what's left (if the item has sub-parts not yet done).
