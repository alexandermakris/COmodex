# Development Cycle

How work gets done on COmodex. This is the operating manual for the
multi-Claude workflow.

---

## Roles

| Role            | Where it runs                                | What it does                                |
| --------------- | -------------------------------------------- | ------------------------------------------- |
| **Operator**    | Browser chat with Claude                     | Writes briefs, decides merges, runs cycle   |
| **Builder**     | Terminal Claude in a worktree                | Implements one task on its branch           |
| **Reviewer**    | Terminal Claude in a worktree                | Verifies a builder's branch cold            |
| **Planner**     | Plan subagent spawned by the Operator        | Post-merge: suggests next 2-3 tasks         |
| **You**         | Anywhere                                     | Approves, pastes prompts, runs merges       |

**Why separate roles matter:**

- **Operator and Reviewer must be separate Claude sessions** with no
  shared context — that's what keeps reviews honest.
- **Planner must be a separate Plan subagent** (fresh context, no
  memory of previous cycles) — that's what keeps suggestions unbiased
  by what just shipped. The Planner reads the repo cold each time.

---

## The cycle

```
┌─────────────────────────────────────────────────────────────────┐
│                                                                 │
│   1. You: "I want X" (or accept Planner's pitch from prev cycle)│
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
│  12. Operator spawns Planner (fresh subagent) → gets 2-3 task   │
│      nominations for what to build next                         │
│      ↓                                                          │
│  13. Operator weighs Planner's pitch against backlog → picks    │
│      next task (Planner is advisory, not authoritative)         │
│      ↓                                                          │
│  14. Loop                                                       │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

The feedback investments are **steps 11 and 12**. Step 11 (learn)
makes the docs richer so the next cycle's brief is shorter. Step 12
(plan) brings in fresh perspective so the next cycle's *direction*
isn't biased by what just shipped. Together: velocity compounds AND
the work stays strategically aimed.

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

If nothing new came out of the cycle, skip the doc update. But if you
skip it three cycles in a row, something is wrong — either tasks are
too small, or learnings are slipping through.

## After learn: the plan step

Once the docs are updated, the operator spawns a **Planner** (a Plan
subagent) to suggest what to build next. The Planner reads the repo
cold — it doesn't see the operator's chat history, the last builder
brief, or the reviewer's verdict. That isolation is what makes its
suggestions valuable: it's not anchored to what just shipped.

Planner prompt template (the operator runs this after each merge):

```
You are a Planner for COmodex, a React/Vite commodity trading
simulation. Read these files cold:
- CLAUDE.md (orientation)
- docs/PRODUCT.md (the 4-mode product spec)
- docs/BACKLOG.md (current backlog)
- git log --oneline -10 (recent shipped work)

Based on what's actually in the repo right now (not what's in the
backlog — actually look at the code), recommend the next 2-3 tasks
to build. For each task:
- One-sentence rationale tied to product or risk
- Which mode/area it lives in
- Rough size (small / medium / large)
- Whether it depends on anything not yet shipped

Bias toward: features that unblock the brochure's promises;
tech-debt that's about to compound; gaps the Operator might miss
because they're too close to the work. Do not write briefs — just
nominate tasks.

Output: a short markdown list of 2-3 task pitches. Plain prose, no
emojis.
```

The Planner returns nominations. The operator weighs them against
their own judgment and the current backlog. The operator decides
what to build next — the Planner is advisory, not authoritative.

If the Planner's suggestions reveal genuine gaps, add them to
`docs/BACKLOG.md` so they're persisted across cycles. Don't trust
the Planner's memory — it has none.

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
