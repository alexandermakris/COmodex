# Next-level features

Ten concrete features that would meaningfully elevate COmodex. Each one
makes the game *more played*, not just cleverer. Mix of sizes; deliberate
mix of solo-deepening and social-driving moves.

---

## 1. The Catalyst Calendar — anticipation infrastructure

**Pitch.** A visible calendar of upcoming market catalysts — CPI prints,
OPEC meetings, USDA WASDE reports, FOMC decisions, weather windows,
earnings — that the player learns to position around. The single most
under-leveraged tool in a trading sim is the calendar. Today, days roll
but nothing builds. Make the next two weeks of catalysts a permanent
top-bar widget. The player sees "OPEC meeting Wed", "CPI Thu", "weather
window Friday" before they sit down — and starts trading *toward*
events, not around them.

**Mode(s).** Career, Leagues, Competitions.

**Why it matters.**
- *Player:* Turns each day from isolated to part of an arc. Builds
  real positioning intuition — *the* skill in commodities trading.
- *Society:* Educational signal that's genuinely earned. Sponsors love
  this — it's the most "this is a real trading desk" surface.

**Size.** Medium.

**Depends on.** Existing `CatalystCalendar.jsx` component. The data
side needs a real schedule of recurring catalysts per commodity.

**Inspired by.** Football Manager's fixture list. Hades' room-ahead
preview. Real trading desks.

**First iteration (MVP).**
- Top-bar widget showing the next 5 days of catalysts.
- Hover/click reveals which commodities each catalyst affects most.
- Player can pin one to "I'm watching this" — gets a notification card
  in the morning brief the day it fires.

---

## 2. The Sunday Power Rankings — weekly auto-commentary

**Pitch.** Every Sunday at 7pm UK time, every active league
auto-generates a 200-word "Power Rankings" post in the voice of an
imagined FT commentator. Top 3, biggest mover, biggest blow-up, role
MVPs of the week, one quote-style line per. Rendered both as in-app
content and as a polished shareable image. **The single highest-leverage
social moment in the product**, costing nothing per week once shipped.

**Mode(s).** Leagues primarily; Competitions in a lighter form.

**Why it matters.**
- *Player:* The thing they screenshot and post to Discord. The post
  itself becomes inside-joke fuel. The mode finally has heat between
  Friday reveals.
- *Society:* Free acquisition. Every shared image is recruitment.

**Size.** Medium.

**Depends on.** Existing league scoring data; the Friday reveal
infrastructure for image export.

**Inspired by.** ESPN NFL Power Rankings. The Athletic. OSM's
weekend round-up.

**First iteration (MVP).**
- One template per "slot" (top, mover, blow-up, role MVPs).
- Voice: clipped, FT-style, lightly sardonic. *Not* corporate.
- Image export uses the same card system as the Friday reveal.

---

## 3. The Daily Mission — the Wordle hook

**Pitch.** Every day, every player gets one daily mission — a single,
specific, achievable goal that takes 5 minutes to complete. *"Today:
catch a +3% move on natgas without buying calls."* *"Today: hold a
position into the OPEC meeting."* *"Today: close three trades, all
profitable."* Completion gives a cosmetic badge for that day. Streaks
chain. **The 11pm-on-the-tube hook**: open the app, hit the daily,
close it, sleep.

**Mode(s).** Career, Leagues, Tycoon. (Competitions skipped — it has
its own structure.)

**Why it matters.**
- *Player:* The smallest possible reason to open the app on a busy
  day. Streaks are the most reliable retention mechanic ever invented.
- *Society:* Daily active rate is the metric a sponsor cares about
  most. This is the lever.

**Size.** Medium.

**Depends on.** Existing `DailyMission.jsx` (already in the
codebase). Mission data pool needs to grow to ~80 missions.

**Inspired by.** Wordle. Duolingo streaks. Hades' daily contracts.

**First iteration (MVP).**
- One mission per day, deterministic per player (your seed × date).
- Streak counter visible on main menu. Badge per completion.
- Streak break = no penalty, just a quiet reset. Don't be cruel.

---

## 4. The Trade Replay — end-of-session highlight

**Pitch.** At the end of every session, if the player closed at least
one notable trade, the app replays it cinematically. Price chart
re-animates the trade timeline. A voice-over caption appears: *"You
bought crude at $87.20, held through the OPEC meeting, and closed at
$89.40 for a +$2,500 gain. Three commenters at the time thought it
was a fade. You disagreed."* End-of-session becomes a beat, not a
fade-to-black.

**Mode(s).** Career primarily; lighter form in Leagues and Competitions.

**Why it matters.**
- *Player:* Re-frames trades as *moments* rather than line items.
  Builds the player's identity as a *trader* with a story.
- *Society:* Shareable. "Trade of the day" becomes a screenshot
  format the friend group passes around.

**Size.** Medium.

**Depends on.** Existing trade history. Chart animation library
(`recharts` can do this).

**Inspired by.** Hades' end-of-run summary. NBA highlight reels.
Strava's "your fastest mile" replays.

**First iteration (MVP).**
- One trade per session — the largest absolute P&L move.
- 4-second chart animation + 2-line voice-over caption.
- Generates as a static image too for sharing.

---

## 5. Named LPs + Redemption Pressure — Tycoon's first real act

**Pitch.** Tycoon today has AUM but no investors. Replace abstract
AUM with **named limited partners** — Ravensford Endowment, the
Karlsson Family Office, Atlas Macro Fund of Funds — each with a
mandate, a personality, a redemption threshold. A 10% drawdown costs
you Atlas. A 30% gain wins you Hartwell. The firm has a *cap table*
the player can see, fight for, lose. **Tycoon's missing dramatic
layer.**

**Mode(s).** Tycoon only.

**Why it matters.**
- *Player:* Gives Tycoon real stakes. AUM-as-number becomes
  AUM-as-relationships. Decisions about risk become decisions about
  who you'll lose.
- *Society:* The most credible-feeling Tycoon mechanic. Sponsors
  (Trafigura, Glencore, Marlin Capital) recognise this — it's how
  real firms operate.

**Size.** Large.

**Depends on.** Existing `firmEngine.js`. Needs a new `lps.js` data
table.

**Inspired by.** Disco Elysium's named NPCs with interior lives.
Football Manager's board confidence system. The real LP-GP relationship
in trading houses.

**First iteration (MVP).**
- 8 LPs to start, each with name, allocation, mandate, drawdown
  threshold, personality blurb.
- LP redemption letter screen on threshold breach (a card the player
  responds to).
- LP joining letter when prestige + returns clear a bar.

---

## 6. The Society Page — auto-generated player profiles

**Pitch.** Inside the in-game CommodTimes newspaper, generate a weekly
"Society Page" that profiles a random society member — the player or a
fictional NPC — in the voice of a Bloomberg Markets profile. "Aiden
Walsh, 22, has been the surprise of the Maths Department League this
season. From a $50k start, he's built $128k through three contrarian
copper trades…" Real-sounding, lightly novelistic, image-exportable.

**Mode(s).** Career, Leagues. Cross-mode.

**Why it matters.**
- *Player:* Sees themselves written about. Identity locks in. The
  novelistic tone (Vision doc) gets a regular surface.
- *Society:* Every profile is a share artefact. The recruitment
  story becomes "you appear in the in-game FT."

**Size.** Medium.

**Depends on.** Existing CommodTimes infrastructure. Profile
generator engine.

**Inspired by.** Bloomberg Markets profiles. *The Athletic's*
mid-week long-reads. *Disco Elysium*'s in-world journalism.

**First iteration (MVP).**
- One profile per week per active player, when they hit a milestone.
- Six templates: comeback, hot streak, blowup, contrarian win,
  rookie standout, retiring legend.
- Exportable as image with the result-card system.

---

## 7. Mid-Season Shock Events — Leagues

**Pitch.** At a league's midpoint, the host gets to drop **one of three
shock events** on the entire league. *"Hormuz blockade — crude
+18% over 4 days."* *"Surprise Fed cut — gold spikes, dollar
collapses."* *"Chinese property contagion — copper -22% over 5 days."*
League members vote on which. Whichever wins fires for everyone equally.
Equalizer for stragglers. Drama for everyone. The midpoint becomes a
mini-Super-Bowl.

**Mode(s).** Leagues.

**Why it matters.**
- *Player:* Comeback paths. The trailing player isn't dead at week 4;
  the shock might reshape standings.
- *Society:* The "remember when copper collapsed in our league" moment
  becomes a story friends tell.

**Size.** Medium.

**Depends on.** League framework. The Eras event system (shock event
templates already exist).

**Inspired by.** Civilization's random events. Bobble football's
mid-season transfers. Football Manager's January window.

**First iteration (MVP).**
- 12 shock templates across themes (energy, metals, agri, macro,
  geopolitical).
- Host vote UI; majority wins; shock fires next day.
- Special post-shock newspaper article framing the moment.

---

## 8. Historical Replay Competitions — wire existing UI

**Pitch.** The `HistoricalScenarioScreen` already exists for solo
Career. **Wire it into Competitions** as a new format. A weekly
historical contest: October 2008, March 2020, May 2010 (Flash Crash),
March 2022 nickel squeeze. Real headlines. Real moves. Real lessons.
Members compete to trade history; the result is auto-shareable as
"how I would have done in the Lehman week."

**Mode(s).** Competitions; reuses Career's `HistoricalScenarioScreen`.

**Why it matters.**
- *Player:* Educational and dramatic at once. The history of
  commodities is the deepest content the genre has — and free.
- *Society:* Sponsor-killer. *"Trafigura presents: the 2014 Oil Crash
  Week."* Sponsor brand on a historically-meaningful event is the
  cleanest sponsorship pitch in the product.

**Size.** Small (the screen exists; needs Competitions plumbing).

**Depends on.** Existing `HistoricalScenarioScreen.jsx`, the new
Competitions skeleton.

**Inspired by.** "What would you have done in '08" thought-experiments.
Path of Exile's themed seasons. Hades' historical biome variants.

**First iteration (MVP).**
- 3 historical scenarios at launch: Oct 2008, Mar 2020, Mar 2022.
- Each is a 5-day competition with real price data + period headlines.
- Result screen frames "what you did vs what actually happened."

---

## 9. Legacy Traders — your retirees become other players' NPCs

**Pitch.** When a Career retires (via the retirement screen,
bankruptcy, or scandal), the player's trader's name and stats are
saved as a **"legacy trader"**. In future Careers (yours or other
society members'), legacy traders appear as rivals, mentors, or
ghosts — referenced in news articles, appearing in city bars, sending
the new trader headhunter offers. *"R. Hartwell mentioned someone you
might know. She built her career at Sterling Macro before going
private. She's invited you for a drink."* The world feels populated
by past players.

**Mode(s).** Career; cross-society.

**Why it matters.**
- *Player:* Retirement matters. Bankruptcy isn't a fail-state — it's
  content for the next player.
- *Society:* The "wait, my friend's old character is in *my* news
  feed" moment is genuine virality. Hooks the society in tight.

**Size.** Large (needs a shared backend; localStorage won't cut it
once across-society).

**Depends on.** Real backend (Supabase tables for legacy traders).
The retirement / bankruptcy / scandal exit paths already exist.

**Inspired by.** Hades' shade meta-progression. Dwarf Fortress's
legends mode. Football Manager's hall of fame.

**First iteration (MVP).**
- Local-only first: your own retired traders appear in your future runs.
- 3 ways a legacy trader appears: news mention, bar encounter,
  headhunter offer.
- Backend version follows once the localStorage version proves out.

---

## 10. The Trader Tier — lifetime cosmetic prestige

**Pitch.** A single lifetime "Trader Tier" badge that ranks the player
across all modes — Career retirements, Tycoon AUM peaks, League wins,
Competition placements. Five tiers: **Cadet → Trader → Senior → Partner →
Legend**. Purely cosmetic. Shown on profile, on shared cards, on
leaderboards. Decoupled from any in-mode rank ladder, so it can replace
the in-mode rank ladder for Leagues and Competitions without losing
prestige progression.

**Mode(s).** All four (cross-mode).

**Why it matters.**
- *Player:* Long-arc prestige that compounds. Solves the structural
  problem of Leagues/Competitions inheriting Career's rank ladder.
- *Society:* The "who's the legend in our society" answer. The
  president-elect of the trading society has a Trader Tier. The
  fresher doesn't. Hierarchy becomes visible without being gatekeep-y.

**Size.** Medium.

**Depends on.** Lifetime stats aggregator. New cross-mode profile
state. Decouples cleanly from the existing rank engine.

**Inspired by.** Path of Exile's league challenge tiers. CS2 ranks.
*Hades*' Heat system. Strava's lifetime stats.

**First iteration (MVP).**
- Five tiers with named thresholds.
- Profile widget showing current tier and progress to next.
- Drop the rank ladder from Leagues and Competitions immediately; let
  Trader Tier be their only prestige axis.

---

## Where I'd ship first

If you ship two of these this term, the highest-leverage pair is:

1. **The Daily Mission** (#3) — daily retention, ~80 missions of
   content work + a simple ticker UI.
2. **The Sunday Power Rankings** (#2) — weekly social moment, image
   share artefact, free society acquisition.

Both are Medium-size. Together they create a daily *and* a weekly
reason to open the app, neither requires a backend, and both produce
shareable artefacts. The next two would be the **Catalyst Calendar**
(#1) for solo depth and **The Trader Tier** (#10) to fix the
Leagues/Competitions rank-ladder problem.

---

*Push back hard. The order matters; the omissions matter too. What
got left off (real-money prizes, in-app chat, mobile native, push
notifications) was deliberate — none of those are the leverage point.*
