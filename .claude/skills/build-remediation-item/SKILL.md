---
name: build-remediation-item
description: Implement exactly one assigned S1-S9 remediation item from docs/design/REMEDIATION_PLAN_2026-07-23.md — inspect current behavior, make the narrowest fix, add focused tests, run npm test and npm run build, review the full git diff, commit, and stop. Use when the operator assigns a specific S-item (e.g. "build S2") to work on next.
---

# Build one remediation item

You are implementing **exactly one** item from
`docs/design/REMEDIATION_PLAN_2026-07-23.md` (S1 through S9), each of
which answers a specific finding in
`docs/reviews/EXPERT_REPORT_2026-07-23.md`. Read the root `CLAUDE.md`
rules before starting — they govern this whole skill, not just the
highlights repeated below.

## 0. Confirm the assignment

If the operator did not name a specific S-item (S2, S3, ... S9) in this
request, **stop and ask which one** — do not guess or pick "the next one"
yourself. S1 is already shipped and merged to `main`; do not redo it.

## 1. Read before writing

- Read the assigned item's full section in
  `docs/design/REMEDIATION_PLAN_2026-07-23.md` — the problem, the
  proposed design, the acceptance criteria, and which files it names.
- Read the expert-report finding(s) it answers in
  `docs/reviews/EXPERT_REPORT_2026-07-23.md` for the "why."
- Read the **actual current code** of every file the item names before
  assuming what it does. Docs and prior commit messages can be stale.

## 2. Set up the branch

- Confirm you're on `main` with a clean working tree (`git status`).
- Create a new branch for this item only: `fix/s<N>-<short-slug>`
  (e.g. `fix/s2-geopolitical-priceimpact`). Never commit remediation work
  directly to `main`.

## 3. Implement narrowly

- Make the smallest change that satisfies the item's acceptance criteria.
- Touch only the files the item is about. If you notice an unrelated bug
  or scope for a different S-item, note it in the final report — don't
  fix it in this branch.
- No new dependencies, no unrelated refactors, no drive-by cleanups.

## 4. Add focused tests

- Any change to gating logic, pricing, settlement, or other engine/
  reducer behavior needs a test in `test/` (see
  `test/promotionTruth.test.js` for the house style — `node --test`,
  plain `assert`, one file per concern).
- Pure copy/UI-label changes with no logic behind them don't need a new
  test, but double-check there isn't an existing test asserting the old
  copy that now needs updating.

## 5. Verify

- Run `npm test` — every test must pass, not just the new ones.
- Run `npm run build` — must succeed. Remember: a clean build proves
  compilation, not that the feature works. If the change is visible in
  the UI, say so explicitly in your report rather than claiming it's
  verified.

## 6. Review the diff

Before committing, review the full `git diff` and confirm:
- Only files relevant to this item changed.
- No secrets, API keys, or `.env*` files.
- No leftover `console.log`, `debugger`, or commented-out code.
- No generated/build output (`dist/`, etc.) committed.

## 7. Commit and stop

- One commit, imperative mood, referencing the item:
  `fix(engine): wire geopolitical priceImpact into STEP_MARKET (remediation S2)`.
- Do **not** push, merge, deploy, apply a migration, or start another
  S-item. Report back: which item, what changed (files + summary), test
  results, build result, and the commit hash — then stop and wait for the
  operator.
