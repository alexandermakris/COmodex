# CLAUDE.md

COmodex is a React/Vite commodity-trading simulation: a solo career sim,
invite-only private leagues, and short-form open competitions. It's a
standalone product with its own minimal identity ("Raw Materials ·
Refined") — formerly an Exeter CTS society artefact, debranded on
2026-07-23. Do not reintroduce Exeter branding in UI copy.

This file is auto-loaded into every Claude Code session in this repo —
read it before touching code. For stack details, run commands, folder
conventions, and the anti-patterns/gotchas we've hit before, see
[docs/ENGINEERING_NOTES.md](docs/ENGINEERING_NOTES.md) — that content
didn't go away, it just isn't auto-loaded every session anymore.

## Why we're here

We're working through a prioritized remediation plan to bring COmodex to a
polished, demo-ready state for **Kostas Bintas**. The work is scoped as
items **S1 through S9**, each answering a specific finding from an
independent audit. S1 is done (merged to `main`).

**Sources of truth for this work:**
- [docs/reviews/EXPERT_REPORT_2026-07-23.md](docs/reviews/EXPERT_REPORT_2026-07-23.md) — the audit findings
- [docs/design/REMEDIATION_PLAN_2026-07-23.md](docs/design/REMEDIATION_PLAN_2026-07-23.md) — the fix for each finding, sequenced S1–S9

Read the relevant S-item section in the remediation plan — and the
expert-report finding it answers — before writing any code.

## The governing rule

> **If the player can see it, it must be mechanically true.**

Every visible number, meter, badge, or claim in the UI must correspond to
a real, wired mechanic. If a surface promises something the engine
doesn't do, that's the bug — fix the wiring or remove the promise; never
leave the two disagreeing.

## How to work a remediation item

1. **Inspect before editing.** Read the actual current implementation of
   the affected surface(s) — component, reducer case, engine module —
   before assuming what it does. Docs and commit messages can go stale;
   code is the truth.
2. **Keep the change narrowly scoped** to the one assigned S-item. Note
   unrelated bugs or scope for other items — don't fix them inline.
3. **Add focused tests** for any logic change (reducer behavior, engine
   calculations, gating conditions). Pure copy changes don't need new
   tests; anything that changes what promotes/prices/settles/gates does.
4. **Run `npm test` and `npm run build`** before considering the item
   done. Both must pass. A passing build only proves compilation, not
   that the feature works.
5. **Review the full `git diff`** before committing. Confirm: no
   unrelated files, no secrets, no `.env*` files, no debug code
   (`console.log`, commented-out blocks), no generated/build output.
6. **Never commit secrets or `.env` files.**
7. **Never merge, deploy, apply a Supabase migration, or modify a
   production service without explicit operator approval.** Committing to
   a feature branch is fine; anything touching shared/production state
   is not.
8. **Stop after completing the assigned item.** Report what changed, test
   and build results, and the commit hash. Don't start the next S-item in
   the same session unless explicitly asked.

*Last updated: 2026-07-25 — lean setup for the S1–S9 remediation push
toward the Kostas Bintas demo.*
