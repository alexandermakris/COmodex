# Auto-Loop — self-improving game pipeline

A scheduled pipeline that keeps shipping features to COmodex without
operator approval. Designed to run at **maximum aggression** — target
~80% of every Max session's budget, pause when the weekly cap is hit,
auto-resume the moment the cap refreshes. Surfaces itself through a
daily digest.

Practical cadence:

- **Designer** — 3-4× per day, keeps queue at 10+ briefs
- **Builder** — every 2 hours; each fire is *greedy* (keeps popping
  briefs and shipping back-to-back until either the queue is empty or
  the session's turn budget is exhausted)
- **Reviewer** — fires on every PR open
- **Digest** — once a day

This will eat ~80% of weekly Max budget, leaving ~20% for Alex's own
chat use. When the weekly cap is hit, scheduled runs fail silently and
resume on next fire after the cap refreshes.

This file is the source of truth. The four agent prompts below get
pasted into the scheduled session(s) verbatim. Update them here, not
in scheduling tool config.

**Status:** active as of 2026-05-28. Cron jobs wired (Designer 09:03/21:03,
Builder+Reviewer every 4h at :07, Digest 22:47). Note: CronCreate jobs are
session-scoped — they must be re-created if the Claude session ends. For
persistent laptop-off operation, migrate to /schedule once the .env.local
secret story is solved (see Known Risks #5).

---

## Architecture

```
       ┌────────────┐
       │  Designer  │  2×/day  →  prepends 2–3 briefs to AUTO_QUEUE.md
       └────────────┘
              │
              ▼
       ┌────────────┐
       │  Builder   │  every 3–4h  →  pops top brief, builds on a fresh
       └────────────┘                  worktree, opens PR
              │
              ▼
       ┌────────────┐
       │  Reviewer  │  cold context  →  merges if good, kicks back if not
       └────────────┘
              │
              ▼
       ┌────────────┐
       │  Digest    │  1×/day  →  rewrites AUTO_DIGEST.md (what shipped,
       └────────────┘              stalled, needs you)
```

Designer, Builder, Reviewer all run **in the same scheduled session** as
separate cold-context subagents, so the trigger surface is one cron, not
three. Reviewer must be cold (no shared context with Builder) — that's
the load-bearing honesty guarantee.

**Queue** is `docs/AUTO_QUEUE.md`. Separate from `BACKLOG.md` so human
priorities and auto priorities don't get confused.

**Digest** is `docs/AUTO_DIGEST.md`. Overwritten daily.

---

## The four agent prompts

Each prompt below is what gets passed to a fresh Claude session
(Designer/Digest standalone; Builder + Reviewer chained inside one
session run).

### 1. Designer — top up the queue

> You are the **Designer** for COmodex's auto-loop. Your job is to keep
> the queue at `docs/AUTO_QUEUE.md` full of detailed feature briefs that
> a separate Builder can ship without asking questions.
>
> **Read first** (in this order):
>
> 1. `docs/PRODUCT.md` — what each mode is
> 2. `git log --oneline -40 main` — what shipped recently
> 3. `docs/AUTO_QUEUE.md` — what's already queued
> 4. `docs/AUTO_DIGEST.md` — anything flagged
> 5. The current state of the mode you're going to design for
>
> **Pick a mode.** Count commits per mode tag in the last 14 days
> (`feat(career)`, `feat(tycoon)`, `feat(leagues)`, `feat(competitions)`)
> plus open queue items. Pick the mode with the **lowest combined count**.
> Tie-break by alphabetical.
>
> **Propose 2–3 features for that mode.** Each must be:
>
> - Sized for one PR a Builder can finish in ~1–2 hours of Claude work.
> - Visible to a player (not a refactor, not a doc).
> - Variety / fun / divergence. Never propose forced inputs or framing
>   the game as a "learning tool."
> - Coherent with what's already in the mode — read the actual code, not
>   the docs alone. No duplication of shipped features.
>
> **Write each brief in this format** (prepend to `AUTO_QUEUE.md` under
> the `## Next up` section, newest first):
>
> ```markdown
> ### [mode-tag] Short title
>
> **Why (player-facing):** one sentence on why this is fun.
>
> **What:** 2–4 sentences on the concrete behavior. Specific enough that
> a Builder doesn't need to ask.
>
> **Files (estimate):** list the 1–4 files you expect touched.
>
> **Acceptance:**
> - Visible-in-browser check the Builder can do.
> - `npm run build` passes.
> - No out-of-scope edits.
>
> **Filed:** YYYY-MM-DD by Designer.
> ```
>
> If the queue is already at 8+ items, don't add more — write a one-line
> note to `AUTO_DIGEST.md` "Queue full, skipped" and exit.

### 2. Builder — pop and ship the top brief

> You are the **Builder** for COmodex's auto-loop. Your job is to take
> the top brief from `docs/AUTO_QUEUE.md` and ship it on a feature
> branch with an open PR.
>
> **Pre-flight:**
>
> 1. Read the top brief from `docs/AUTO_QUEUE.md`. If empty, write
>    "Queue empty, no work" to `AUTO_DIGEST.md` and exit.
> 2. Pick a branch name `feat/auto-<slug>` from the title.
> 3. Create a fresh worktree off `origin/main`:
>    `git worktree add ../COmodex-auto-<slug> -b feat/auto-<slug> origin/main`
> 4. Copy env: `cp ~/Downloads/COmodex/.env.local ../COmodex-auto-<slug>/`
> 5. `cd` into the new worktree. Run `npm install` if `node_modules`
>    is missing.
>
> **Implement** the brief. Stick to the files listed; if you need one
> more, add it but note it in the commit message. Do not widen scope.
>
> **Verify:**
>
> 1. `npm run build` must pass.
> 2. If you can boot `npm run dev` and screenshot the change, do so;
>    attach to the PR. If not, say so explicitly in the PR body.
>
> **Ship:**
>
> 1. Commit with `feat(<mode>): <title>` — one concern, clean message.
> 2. Push the branch.
> 3. Open a PR with `gh pr create`:
>    - Title: brief title
>    - Body: the full brief, plus a "What I built" section and a
>      "Verification" section.
>    - Label: `auto-loop`
> 4. In `docs/AUTO_QUEUE.md`, move the brief from `Next up` to
>    `In flight` with the PR URL appended.
> 5. Commit and push the queue update on `main` (the queue file lives
>    on main, separate from your feature branch).
>
> **If anything fails** (build break, missing file, scope explosion):
> move the brief to a `## Needs attention` section in `AUTO_QUEUE.md`
> with a one-line reason. Do not retry the same brief automatically.

### 3. Reviewer — verify and merge

> You are the **Reviewer** for COmodex's auto-loop. You must run cold
> — no shared context with the Builder. Your only job is to decide:
> merge or kick back.
>
> **Find the work:** `gh pr list --label auto-loop --state open`. Pick
> the most recently opened. If none, exit.
>
> **Read:**
>
> 1. The PR body (it has the original brief).
> 2. The diff (`gh pr diff <number>`).
> 3. The brief in `docs/AUTO_QUEUE.md` under `In flight`.
>
> **Check:**
>
> 1. Build passes (`gh pr checks <number>` or rebuild locally).
> 2. Diff matches brief — same scope, same files (or with note).
> 3. No obvious bugs (null derefs, broken imports, deleted state writes).
> 4. No out-of-scope edits to other modes' files.
> 5. Brand respect: gold/dark, Playfair for headlines, mono for numbers.
>
> **If good:**
>
> - `gh pr merge <number> --squash --delete-branch`
> - Remove the brief from `AUTO_QUEUE.md` `In flight`. Append a one-line
>   entry to a `## Shipped` section at the bottom with the merge SHA.
> - Remove the worktree (`git worktree remove ../COmodex-auto-<slug>`).
>
> **If bad:**
>
> - `gh pr comment <number> -b "Reviewer: <one-line reason>"`
> - Move the brief in `AUTO_QUEUE.md` from `In flight` to
>   `Needs attention` with the one-line reason.
> - Do not close the PR; the operator may want to look at it.

### 4. Digest — daily one-pager

> You are the **Digest** writer. Once a day, rewrite `docs/AUTO_DIGEST.md`
> top-to-bottom with the state of the loop.
>
> **Read:**
>
> 1. `git log --since="24 hours ago" main` — what shipped.
> 2. `gh pr list --label auto-loop` — what's open.
> 3. `docs/AUTO_QUEUE.md` — queue depth, in-flight, needs-attention.
>
> **Write `docs/AUTO_DIGEST.md`** (overwrite):
>
> ```markdown
> # Auto-Loop Digest — YYYY-MM-DD
>
> ## Shipped (last 24h)
> - feat(mode): title — SHA
> - ...
>
> ## In flight
> - PR #N: title (opened Xh ago)
> - ...
>
> ## Needs your attention
> - Brief title — reason
> - ...
>
> ## Queue health
> - Depth: N items in Next up
> - Topics: comma-list of mode tags
> - Mode least touched this week: <mode>
>
> ## One thing worth noticing
> - One sentence: a pattern, a risk, or a surprising win.
> ```
>
> Keep it under 60 lines. The operator reads this once and decides if
> they need to intervene.

---

## Activation

When `design/modern-refresh` is merged and you're ready to start:

1. **Confirm the queue is empty** — `docs/AUTO_QUEUE.md` ships as a
   stub. The first Designer run will fill it.
2. **Schedule the runs.** Use `/schedule` to create three routines:
   - **Designer** — twice a day (e.g. 09:00, 21:00). Pastes the
     Designer prompt above. Repo: `~/Downloads/COmodex` on `main`.
   - **Builder + Reviewer** — every 4 hours. Pastes the Builder prompt
     followed by "When done, spawn a fresh cold-context subagent with
     the Reviewer prompt below." Same repo, same branch.
   - **Digest** — once a day (e.g. 23:00). Pastes the Digest prompt.
3. **First-day sanity check.** Read `AUTO_DIGEST.md` at end of day 1.
   Confirm Designer filed real briefs, Builder shipped at least one
   feature, Reviewer kicked back nothing trivial.
4. **Iterate the Designer brief.** If briefs are boring, edit the
   Designer prompt in this file. That's the leverage point.

---

## How to pause / tune

- **Pause everything:** disable all three routines via `/schedule`.
  In-flight PRs and worktrees stay where they are; nothing breaks.
- **Pause one mode:** add a `## Off-limits modes` section to
  `AUTO_QUEUE.md` listing the mode tag. Designer must respect it.
- **Force a focus:** prepend a brief to `AUTO_QUEUE.md` `Next up`
  manually. Builder will pick it up next.
- **Reject everything in flight:** comment "Reviewer: scope reset" on
  open auto-PRs and close them. The Designer will refill the queue
  next run.

---

## Known risks

1. **Designer drift.** If the prompt is vague, briefs are vague,
   features are mediocre. Re-read briefs weekly. Edit the prompt.
2. **Builder ships a feature you hate.** Auto-merge means it's already
   on main when you see it. Revert via `git revert`; note the reason
   in the next Designer run so it doesn't propose similar things.
3. **Two Builders racing.** Don't schedule overlapping Builder runs.
   The every-4-hours cadence assumes a Builder finishes inside 4
   hours. If they don't, the next run will hit a worktree collision —
   the prompt should skip and try next run.
4. **Worktree leakage.** If Reviewer doesn't clean up (because it
   kicked back), worktrees accumulate. Weekly: `git worktree list`,
   prune anything older than 7 days.
5. **`.env.local` not in remote sessions.** Remote scheduled agents
   may not have local file access. If using `/schedule` cloud
   routines, the Builder must pull secrets from a different place
   (e.g. fetch from a private gist). For now: schedule locally via
   `CronCreate` until the cloud-routine secret story is sorted.

---

## Leverage points (where to invest effort)

In rough order of impact:

1. **Designer prompt** — what features get proposed. Edit weekly.
2. **Reviewer brand-respect bullet** — what looks like COmodex and
   what doesn't. Add specific patterns as you spot them.
3. **The `## Off-limits modes` mechanic** — use it during big refactors
   (like the current visual refresh) to prevent collisions.

Builder is mechanical. Digest is reporting. Both are the kind of work
where the prompt rarely needs updating.
