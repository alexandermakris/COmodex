# Dead-Code Audit

This document lists every `.jsx`/`.js` file under `src/` whose basename appears
in no other source file (excluding the file itself). It was produced by
walking `src/`, then for each candidate running `grep -r <basename> src/
--include="*.jsx" --include="*.js"` plus a check against `index.html` and
`vite.config.js`. Entry points (`src/main.jsx`, `src/App.jsx`) and all files
loaded via `React.lazy(() => import(...))` from `App.jsx` are alive and were
excluded. Use this as the single source of truth before any future cleanup
cycle.

**Special case:** `src/components/quicklife/CharacterCreation.jsx` is **alive**
— it is imported by `PlayerProfileSetup.jsx`. Do not list it as dead.

## Candidate dead files

| Path | Last touched | Guess at why it's dead |
| --- | --- | --- |
| `src/components/quicklife/LifestylePanel.jsx` | 2026-05-13 | Legacy quicklife scaffold; flagged dead in `CLAUDE.md`. Deleted in this cycle. |
| `src/components/BlackBookModal.jsx` | 2026-05-13 | Senior-rank "personal book" feature, never wired into any parent. Scaffold not yet hooked up. |
| `src/components/CareerForkScreen.jsx` | 2026-05-13 | Promotion-milestone specialisation chooser; comment says "Triggered when state.pendingCareerFork is non-null" but no route or parent references it. Likely awaiting integration. |
| `src/components/HowToPlay.jsx` | 2026-05-13 | Top comment is literally integration instructions ("Add to App.jsx: …", "Add to BottomNav…"). Never actually wired up. |
| `src/components/MacroThesisPanel.jsx` | 2026-05-13 | Multi-commodity macro-thesis tracker. Standalone scaffold, no parent imports it. |
| `src/components/MondayMeetingScreen.jsx` | 2026-05-13 | Weekly MD-review blocking screen tied to `state.mondayMeeting`; the trigger state isn't referenced anywhere else either. Orphaned scaffold. |
| `src/components/NegotiationModal.jsx` | 2026-05-13 | 3-turn salary-negotiation dialogue intended to replace a single "Negotiate" button; never adopted by onboarding or the salary-review screens. |
| `src/components/SessionDebrief.jsx` | 2026-05-13 | End-of-session debrief panel; appears superseded by `DayCloseSummary.jsx` / `EventDebrief.jsx`. |

All candidates use `export default function <SameName>()`, so the basename
search reliably covers every import — there are no aliased re-exports to
worry about.

## Confirmed safe to delete now

- `src/components/quicklife/LifestylePanel.jsx` — explicitly called out as
  dead in `CLAUDE.md` ("anti-patterns" #4). Deleted in this commit.

## Needs human review before deletion

The following files are unreferenced today, but each one looks like an
in-progress feature scaffold rather than a clearly-superseded artefact. A
human should confirm intent (delete vs. wire up) before removing.

- `src/components/BlackBookModal.jsx`
- `src/components/CareerForkScreen.jsx`
- `src/components/HowToPlay.jsx`
- `src/components/MacroThesisPanel.jsx`
- `src/components/MondayMeetingScreen.jsx`
- `src/components/NegotiationModal.jsx`
- `src/components/SessionDebrief.jsx`

*Audit run: 2026-05-14 on branch `chore/dead-code-audit`.*
