# CLAUDE.md

COmodex is a React/Vite commodity-trading simulation with three modes —
Career (solo), Leagues (private multiplayer seasons), Competitions
(short-form open contests). Full product spec: `docs/PRODUCT.md`.

## Architecture

- **Stack:** React 18, Vite, Tailwind, Supabase (auth + Postgres),
  Framer Motion, Recharts, D3-geo/topojson.
- **Layout:** `src/state/` (the reducer, `store.jsx`, being decomposed
  into `src/engine/dayStep/*` phase functions), `src/engine/` (pure
  logic, no React), `src/modes/` (Leagues, Competitions — one folder
  per multiplayer mode), `src/components/` (shared UI + the flat
  Career-mode surface), `src/data/` (static configs).
- **Run dev:** `npm run dev` → http://localhost:5173. Needs
  `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY` in `.env.local` (see
  `.env.example`; gitignored, doesn't propagate to new worktrees).

## Current objective

Ship a stable, polished, **demo-ready** build of Commodex, produce a
trailer explaining the product, and present both to Kostas Bintas.
Judge every task against: does this help or hurt that demo?

## Source of truth

- `docs/design/REMEDIATION_PLAN_2026-07-23.md` — what's broken, what's
  fixed, what's next. Read before any remediation work; don't re-derive
  priorities from scratch.
- `docs/reviews/EXPERT_REPORT_2026-07-23.md` — the audit the plan answers.
- `docs/BACKLOG.md` / `docs/CYCLE.md` — the fuller backlog and the
  heavier multi-worktree operator/builder/reviewer cycle, where it
  still applies.

## Governing product principle

> If the player can see it, it must be mechanically true.

Every visible number, claim, or promotion must be backed by real game
logic. No cosmetic promises the engine doesn't keep.

## Commands

- Test: `npm test` (runs `node --test` over `test/*.test.js`)
- Build: `npm run build` (`vite build`)
- **There is no lint or typecheck command configured in this repo.**
  Don't invent one; don't assume `npm run lint` exists.

## Working rules

1. Inspect existing behavior (read the code, run the app if the change
   is UI-visible) before editing anything.
2. Make the smallest scoped change that satisfies the task. Don't widen
   scope — note unrelated bugs instead of fixing them inline.
3. Add focused tests for any change to important logic (P&L, equity,
   promotion gates, market events, options pricing, multiplayer state).
4. Run `npm test` and `npm run build` before considering anything done.
   A passing build is not sufficient proof for UI-visible changes —
   verify in the browser too.
5. Review the full `git diff` before committing. Know exactly what's
   in the commit.

## Hard rules — never

- Never commit secrets, `.env`/`.env.local` files, credentials, build
  output (`dist/`), or other unnecessary large/generated files.
- Never modify Supabase production services, deploy Edge Functions, or
  apply migrations without explicit human approval.
- Never merge to or push directly to `main` without explicit human
  approval. Work on a feature branch.
- Never start a second remediation item after finishing the one you
  were assigned. Stop and report instead.

## Stop and report

Stop and ask a human when a task requires a product decision, a
credential, or a production action (Supabase config, deploys,
migrations, domain/DNS, anything touching real money or real users).
Don't guess.
