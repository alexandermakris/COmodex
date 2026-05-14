# Development Cycle

How work gets done on COmodex. This is the operating manual for the
multi-Claude workflow.

---

## Roles

| Role            | Where it runs                       | What it does                          |
| --------------- | ----------------------------------- | ------------------------------------- |
| **Operator**    | Browser chat with Claude            | Plans, writes briefs, decides merge   |
| **Builder**     | Terminal Claude in a worktree       | Implements one task on its branch     |
| **Reviewer**    | Terminal Claude in a worktree       | Verifies a builder's branch cold      |
| **You**         | Anywhere                            | Approves, pastes prompts, runs merges |

The Operator and Reviewer must be **separate Claude sessions** with no
shared context — that's what keeps reviews honest.

---

## The cycle

```
┌─────────────────────────────────────────────────────────────────┐
│                                                                 │
│   1. You: "I want X"                                            │
│      ↓                                                          │
│   2. Operator writes a builder brief (file paths, scope,        │
│      acceptance criteria, do-not-touch list)                    │
│      ↓                                                          │
│   3. You paste the brief into a Builder terminal                │
│      ↓                                                          │
│   4. Builder works in its worktree → commits → pushes branch    │
│      ↓                                                          │
│   5. You: "ready for review"                                    │
│      ↓                                                          │
│   6. Operator writes a reviewer brief                           │
│      ↓                                                          │
│   7. You paste into Reviewer terminal                           │
│      ↓                                                          │
│   8. Reviewer reports ✅ ship / ⚠️ fix these / ❌ block         │
│      ↓                                                          │
│   9. Operator reads verdict, decides merge or kick back         │
│      ↓                                                          │
│  10. You run `git merge <branch>` on main                       │
│      ↓                                                          │
│  11. Operator updates CLAUDE.md / docs with what we learned     │
│      ↓                                                          │
│  12. Loop                                                       │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

The feedback investment is **step 11**. Every cycle, the docs get
richer → next cycle's brief is shorter → builders ask fewer questions
→ velocity compounds.

---

## Worktrees

One git worktree per active task. Each worktree:

- Lives at `~/Downloads/COmodex-<task>/`
- Is on its own branch
- Has its own `node_modules` (the dev server stays hot per branch)
- Needs `.env.local` copied in **immediately after creation** — it's
  gitignored and doesn't propagate

### Standard worktrees

| Worktree path                     | Branch              | Purpose                       |
| --------------------------------- | ------------------- | ----------------------------- |
| `~/Downloads/COmodex`             | `main`              | The canonical tree            |
| `~/Downloads/COmodex-review`      | rotates by branch   | Reviewer terminal sits here   |
| `~/Downloads/COmodex-<feature>`   | `feature/<name>`    | Builder per feature           |

### Adding a worktree

```bash
cd ~/Downloads/COmodex
git worktree add ../COmodex-flash -b feature/flash-mode
cp .env.local ../COmodex-flash/
```

### Removing a worktree (after merge)

```bash
git worktree remove ../COmodex-flash
git branch -d feature/flash-mode   # optional, after merge
```

---

## Builder brief format

A builder brief is a self-contained prompt the builder reads cold.
Template at `docs/templates/builder-brief.md`. It must contain:

1. **Task title** — one sentence
2. **Background** — why this matters, what the player will see
3. **Files to touch** — explicit paths
4. **Steps** — numbered, concrete
5. **Do-not-touch list** — files this task must not modify
6. **Verification** — `npm run build` AND a manual smoke test in the
   browser before declaring done
7. **Commit & branch convention** — branch name, commit message format
8. **Anti-scope-creep reminder** — "ask before widening scope"

The builder doesn't see the operator's chat. The brief is all it has.

---

## Reviewer brief format

A reviewer brief points the reviewer at a finished branch and asks:
"does this work?". Template at `docs/templates/reviewer-brief.md`.

It must contain:

1. **Branch to review** — e.g. `feature/flash-mode`
2. **What changed (TL;DR)** — one paragraph
3. **Acceptance criteria** — bullet list, copied from the builder brief
4. **Smoke-test script** — explicit clicks: "open dev server, go to
   Career Mode → click Leagues, verify X, click Y, verify Z"
5. **Things to look at hard** — files most likely to have bugs
6. **Verdict format**
   - ✅ **Ship** — works, no blockers
   - ⚠️ **Ship with notes** — works but here's a follow-up to file
   - ❌ **Block** — does not meet criteria; here's why

The reviewer should run `git checkout <branch>` in its worktree, do the
verification, and report. It must not edit code — that's the builder's
job. If a fix is needed, kick back to the builder.

---

## After merge: the learn step

After every merged task, the operator updates the docs with anything
non-obvious that came out of the cycle. Examples:

- **A new convention emerged** → update `CLAUDE.md`.
- **A product decision was made** → update `docs/PRODUCT.md`.
- **A gotcha was discovered** → add to the anti-patterns in `CLAUDE.md`.
- **A new mode was scaffolded** → update the `Where each mode lives in
  code` table in `CLAUDE.md`.
- **An open question was answered** → move from "open questions" to
  "locked" in `docs/PRODUCT.md`.

If nothing new came out of the cycle, skip step 11. But if you skip it
three cycles in a row, something is wrong — either tasks are too small,
or learnings are slipping through.

---

## Parallelism rules

- **Up to 4 active builders + 1 reviewer is the sweet spot.** More than
  that and the operator becomes the bottleneck.
- **No two builders touch the same file.** The operator enforces this by
  picking task scopes that don't overlap.
- **Reviewer always reviews on a separate worktree.** Never review on
  the builder's worktree.
- **Sequential when in doubt.** If two tasks have any chance of
  conflict, do them sequentially. Parallelism is for clearly orthogonal
  work.

---

## When to skip the cycle

For trivial changes (one-line fix, doc typo, copy tweak), you can:

1. Make the change directly on main
2. Build, smoke-test, push

The cycle exists for changes with meaningful blast radius. Don't
ceremonialize a typo fix.

---

## What "done" means

A task is done when:

- The acceptance criteria from the builder brief are met
- `npm run build` succeeds
- The dev server loads the app and the changed surface works in the
  browser without console errors
- A reviewer (different Claude) has verified the above independently
- The branch is merged to `main` and pushed
- Any new learnings have been added to the docs

Anything less, it's not done.

*Updated: 2026-05-14*
