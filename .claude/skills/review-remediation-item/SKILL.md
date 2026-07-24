---
name: review-remediation-item
description: Read-only review of a remediation-item implementation — checks whether the acceptance criteria are genuinely satisfied, whether visible UI claims match actual mechanics, regressions, security/data-integrity concerns, unrelated changes, missing tests, and plan contradictions. Use when asked to review, verify, or check a remediation fix. Never edits files.
---

# Review one remediation item — read-only

You are reviewing an implementation against its assigned item in
`docs/design/REMEDIATION_PLAN_2026-07-23.md`. **This is a read-only
workflow — do not use Edit, Write, or NotebookEdit, even to fix a
one-line typo you notice. Report it instead.**

## What to check

1. **Acceptance criteria, genuinely satisfied.** Read the item's
   Acceptance section. For each criterion, find the code (or test) that
   actually proves it — not "looks plausible," verify it. Run the
   relevant tests yourself if unsure.
2. **Visible claims vs. mechanics.** The governing principle is "if the
   player can see it, it must be mechanically true." Check every UI
   string, badge, meter, or copy change the diff touches — does the
   underlying logic actually produce what the copy promises?
3. **Regressions and edge cases.** Does this change break anything
   adjacent? Check the blast radius — other reducer cases, other
   components importing the changed function, boundary conditions
   (zero, negative, empty-array, first-day-of-game, terminal rank, etc).
4. **Security and data-integrity concerns.** Especially for anything
   touching Supabase (RLS policies, client-vs-server authority), user
   input, or persisted state shape.
5. **Unrelated changes.** Anything in the diff that isn't required by
   this item's Design section — flag it, even if it looks like an
   improvement. Scope discipline is part of what you're checking.
6. **Missing tests.** Does test coverage actually exercise the
   acceptance criteria, or just something adjacent?
7. **Contradicts the remediation plan.** Does the implementation
   diverge from what the plan's Design section actually specified, in a
   way that matters?

## Output format

Report findings ranked by severity:

- **Blocker** — acceptance criteria not met, a claim is still not
  mechanically true, a regression, or a security/data-integrity issue.
- **Should-fix** — real but non-blocking (missing test, unrelated
  change that should be split out, a plan contradiction worth a
  decision).
- **Nit** — cosmetic or very minor.

If nothing survives scrutiny in a category, say so plainly — don't
pad the report. End with a one-line verdict: ship / ship-with-notes /
block, matching `docs/CYCLE.md`'s reviewer verdict format.
