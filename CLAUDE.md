# CLAUDE.md

COmodex is a React/Vite commodity-trading simulation: a solo career sim,
invite-only private leagues, and short-form open competitions.

This file is auto-loaded into every Claude Code session in this repo.

## Stack

- React 18, Vite, Tailwind, Supabase (auth + Postgres), Framer Motion,
  Recharts, D3-geo, topojson.
- **Run dev:** `npm run dev` → http://localhost:5173
- **Build:** `npm run build`
- **Test:** `npm test`
- **Env vars:** `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` in
  `.env.local` (see `.env.example`).

## The three modes

- **Career** — solo, long-form. `src/components/CareerHub.jsx` + ~30
  sub-routes in `src/components/`.
- **Leagues** — invite-only multiplayer seasons. `src/modes/leagues/`,
  Supabase-backed with realtime updates.
- **Competitions** — open short-form contests. `src/modes/competitions/`.

## Folder conventions

```
src/
├── App.jsx        ← top-level routing
├── modes/         ← one folder per multiplayer mode
├── components/    ← shared + Career UI (flat layout)
│   ├── shared/    ← cross-mode components
│   └── auth/      ← auth screens
├── engine/        ← pure logic, no UI, no React imports
├── state/         ← store.jsx, authContext.jsx, playerProfile.js
├── data/          ← static configs
└── utils/         ← small helpers
```

## Gotchas actually hit before

1. **`.env.local` doesn't propagate to new git worktrees.** Copy it in
   manually after `git worktree add`, or the app crashes on mount.
2. **Supabase free-tier projects auto-delete after long inactivity** —
   the URL goes NXDOMAIN and auth hangs when that happens.
3. **A passing `npm run build` only proves compilation.** Always check
   the actual UI in a browser before calling something done.
4. **Career files live flat in `src/components/`, not
   `modes/career/`.** ~30 of them; don't restructure the layout without
   being asked.
5. **Moving a mode into `src/modes/` breaks `../shared/` imports** —
   rewrite them to `../../components/shared/X.jsx`.

## Working here

- Read the actual current code before assuming what it does.
- Run `npm test` and `npm run build` before calling a change done, then
  verify it in the browser.
- Review the full `git diff` before committing — no secrets, no
  `.env*` files, no debug code left behind.
- Functional React components only (class components are fine for error
  boundaries). Tailwind for styling, no CSS modules. No dead code.
