# Progress Log — completion pass

Newest first. One entry per shipped unit of work on `feat/fable-completion`.

---

## Build Wave 2 relaunch — five parallel agents, 5/5 (2026-07-07)

Commits fff15c4, ef39317, 61bee44, d92f03c, 4f8dd4a. Combined build
verified; Journal browser-verified via preview harness. Ships:
- RunSetup honesty (only wired modifiers shown, LIVE EFFECT tags),
  Onboarding desk voice + reduced-motion.
- Four ceremonies: tokens, laconic voice, retirement letter cites the
  real career from state.
- Journal desk-note narrative (from trade data), storage-key migration,
  touch targets; Objectives + Glossary pass.
- Hartwell on house tokens with a persistent character voice.
- CommodTimes headline bank ~doubled.
Agent follow-ups: RunSetup still shows emoji glyphs from data files;
industry comeback path is narrative-only (no firm change in reducer);
Journal narrative-log colours closes red regardless of sign.

## Build Wave 2 — died at session close; fragment salvaged (2026-07-07)

Wave 2 (onboarding, DailyLoop, ceremonies, sub-routes, CommodTimes) was
launched 2026-07-05 and died ~3 minutes in when the session closed. Its
one completed edit — DailyLoop one-thing-first brief (left rail folds
behind a Desk intel disclosure during the brief phase) — was coherent,
build-verified, and committed. The remaining Wave-2 scope stays `todo`
in FEATURE_REGISTRY.md. Resume by relaunching a build wave over the
first todos.


## Build Wave 1 — five parallel agents (2026-07-05, later)

Commits 0a8742f, 465c8bd, d8dc4ba, 6453af3, ee71fb9 — five areas built
in parallel by scoped agents (disjoint file ownership), combined build
verified, all browser-verified by the operator agent:

- Roguelite is real: Iron Stomach strips stops, Tight Book halves book
  size; 17 daily missions auto-detect (the retention hook, fixed).
- Historical Scenarios playable end-to-end (2020 Oil Crash verified live).
- Auth: 5s dead-backend timeout, forgot-password, Exeter CTS identity.
- StatsPage: hero/KPI/accordion tiered dashboard.
- MarketsPage: mobile segmented control; App-Store-grade at 375px.

Follow-ups noted by agents: password-recovery deep-link screen
(PASSWORD_RECOVERY event unhandled); thesisGrade is never written
anywhere (pre-existing dead check in missions + achievements);
solo_desk modifier still unwired; day_plus_two mission needs day-open
equity tracking.

## Update — identity pivot (2026-07-05, later)

5. `f4d0078` — TraderMonogram identity system. Operator reviewed the
   avatar gallery and directed: no cartoon avatars on a finance product.
   Monograms (deterministic colour + serif initials) now own all four
   identity surfaces. Illustrated engine retained for in-game fiction
   pending an operator call (see DECISIONS.md).

## Checkpoint — session 1 (2026-07-05)

**Shipped this session (4 commits on `feat/fable-completion`):**

1. `fb77223` — Feature registry (docs/FEATURE_REGISTRY.md, ~90 rows) +
   dev-only `?preview=` harness with an avatar-gallery workbench.
   Tree-shaken from prod (verified absent from dist).
2. `9566642` — Avatar engine: **fixed the SVG id-collision bug** (all
   same-size avatars rendered the first avatar's suit colour — gradient
   ids were keyed by size, now `useId()`), 10-garment wardrobe with
   12 colours + 3 fabric patterns, 6 new hairstyles (afro, bun,
   ponytail, braids, waves, longstraight), 2 new skin tones (honey,
   ebony), modernized eyes (iris ring/pupil/catchlight/lash) and
   glasses (thinner, lens tint). Fully backward-compatible.
3. `b8a3b89` — Builder UI: garment picker with live mini-avatar
   swatches, 6 one-tap Looks presets, "Surprise me" randomizer,
   conditional Fabric/Tie/Shirt sections, **fixed mobile overflow**
   (grid min-content at 375px).
4. (this commit) — registry/progress/decisions doc updates.

**Verification:** every change built clean (`npm run build`) and was
visually verified in the running app via the preview harness, at
desktop and 375px. Hoodie hood-rim and mobile overflow were caught in
the adversarial pass and fixed before commit.

**Before/after:** the character builder went from a single tan-suit
render (colour bug) with 4 wardrobe options to a working 10-garment
wardrobe with patterns, presets, randomize, and inclusive hair/skin
ranges.

**Next up (first `todo`s in the registry):** AuthScreen audit,
MainMenu (Exeter CTS identity + three-door), auth-loading timeout
(BACKLOG 20a), then the Career core-loop items (roguelite wiring,
missions auto-detect).

**Blocked:** sponsor scorecard (RED — PDF pipeline/hosting decision,
see OPEN_QUESTIONS.md when raised).
