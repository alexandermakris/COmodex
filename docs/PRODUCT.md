# COmodex — Product Spec

The source of truth for what COmodex is, who plays it, and how its modes
fit together. Read this before specifying any new mode-level feature.

This document is product-only. For code structure, see `ARCHITECTURE.md`.
For workflow / build conventions, see the root `CLAUDE.md`.

---

## What COmodex is

A commodity trading simulation built by the Exeter Commodity Trading
Society. Members sign in, build a trading career, and compete with
friends across a season. Six months of play; one trophy at the end.

The product is one platform with **four distinct game modes** —
two solo, two multiplayer.

---

## The four modes

|              | **Solo (private)** | **Multiplayer (others join)** |
| ------------ | ------------------ | ----------------------------- |
| **Long-form**| **Career**         | **Leagues**                   |
| **Short-form**| **Tycoon**        | **Competitions**              |

Each mode answers a different need. Members don't have to pick one —
they can use all four in parallel.

---

### 1. Career — solo, long-form

**The pitch.** Build a trading career from intern to head of trading.
Your own market, your own story. No leaderboards.

- **Audience.** Players who want to learn the craft without pressure.
  The default landing mode for first-timers.
- **Who joins.** Only you. Career is private. No one else sees your
  market or your portfolio.
- **Market.** Random seed per run; nobody else trades these prices.
- **Pacing.** Player-controlled. Advance days as fast as you want.
- **Saves.** Multiple save slots — players can run several careers
  in parallel.
- **Win condition.** None. Career is an open-ended story. Promotions
  and city moves are the rhythm; retirement is the bookend.

**What this mode is for:** practice, exploration, and the kind of
trading sandbox where mistakes are cheap.

---

### 2. Tycoon — solo, short-form (idle / ambient)

**The pitch.** Run a firm instead of a seat. Hire traders, allocate
capital, watch the money tick.

- **Audience.** Members who want to think like a head of desk, not a
  junior trader. Also: players who want a low-attention idle mode they
  check in on once a day.
- **Who joins.** Only you. Tycoon is also private.
- **Pacing.** Real-time elapsed earnings. The firm keeps trading while
  you're away; when you return, you see a "while you were away" delta.
- **Saves.** One firm per player. (May expand if there's demand for
  multiple firms.)
- **Win condition.** None. Tycoon is open-ended — grow AUM, hire
  better traders, expand into more products.

**What this mode is for:** the ambient, low-friction check-in. The
mode you open between lectures.

---

### 3. Leagues — multiplayer, long-form (OSM-style)

**The pitch.** A private trading league with your friends, your
society, or your cohort. Season-long. One winner.

This is the social heart of the product. Modeled on Online Soccer
Manager (OSM).

- **Audience.** Members who want to compete with people they know.
  The Exeter CTS society league lives here.
- **Who joins.** Invite-only. League host (the player who created the
  league) generates an invite link; people with the link join until
  the host hits "Start season".
- **Market.** **Each league has its own market seed**, drawn at
  league creation. Every member of the league trades the same prices.
  Different leagues have different markets.
- **Pacing.** **Date-locked.** Players can only advance as many days
  as have passed in real life since the season started. If today is
  day 14 of the season, you've played at most 14 trading days.
- **Roster.** **Locks at season start.** No late joiners after the
  host hits "Start season". Players who want to play but missed the
  cutoff route to Competitions or solo Career, or wait for the next
  season.
- **Season length.** **Host's choice at creation**: 4 weeks, 8 weeks,
  12 weeks, or academic year (Sep → March, for society-scale leagues).
- **Multiple leagues per player.** A player can be in N leagues
  simultaneously. Each league is a separate career save (separate
  cash, separate trades, separate equity). The player's dashboard
  shows all their active leagues; they pick which to play in this
  session.
- **Win condition.** Highest equity at season end.
- **End of season.** Winner declared. Host can spin up a new season
  with the same roster (rolling) or close the league.

**The Exeter Cup** is the year-end winner of the Exeter CTS league —
one specific (large) instance of this mode. Not a separate mode.

**What this mode is for:** the season-long social competition that
gives the platform its narrative arc.

---

### 4. Competitions — multiplayer, short-form

**The pitch.** Weekly themed contests. Anyone on the platform can
join. Sponsored ones drop here.

- **Audience.** Members who want a quick, contained competition. Also:
  members who missed a league roster cutoff. Also: sponsored brand
  surfaces.
- **Who joins.** Open. Anyone signed into the platform can hit "Join
  Competition" and enter. No invite required.
- **Market.** Each competition has a fixed seed — everyone in this
  contest trades the same market.
- **Pacing.** Date-locked, like Leagues. Competition has a fixed start
  date and a fixed duration (typically 7 days).
- **Career.** **Fresh sandbox.** Every entrant starts with $50,000.
  Your league career and your Career save are untouched. Each
  competition is self-contained.
- **Roster.** Open until the start date; possibly capped (e.g. first
  500 entries). Once the competition starts, no new entries.
- **Win condition.** Highest equity at competition end.
- **Sponsor wrapper.** Sponsored competitions get: a sponsor brand
  page, sponsor-defined commodity focus or constraints, a
  personalised scorecard for top finishers that the sponsor signs
  off on (the artefact a member can attach to a job application).
- **Cadence.** Weekly committee-run themed contests + occasional
  sponsor drops.

**What this mode is for:** weekly engagement, low commitment,
sponsor surface.

---

## Locked product decisions

These are decided. Don't relitigate without strong reason.

1. **Solo vs. multiplayer split.** Career + Tycoon are private (nobody
   joins). Leagues + Competitions are multiplayer (others join).
2. **Leagues are private only.** There is no global auto-rank.
   Members must be in a league (created by them or someone they know)
   to play Leagues mode.
3. **Each league has its own market.** No shared "global season".
4. **Leagues roster locks at season start.** Late joiners route to
   Competitions instead.
5. **Multiple leagues per player.** Each league is an independent
   career save.
6. **Season length is host's choice.** 4 / 8 / 12 weeks or academic
   year.
7. **Competitions are a separate mode from Leagues.** Fresh $50k
   sandbox, open to all, fixed short duration. Your league careers
   are untouched.
8. **Sponsored events live inside Competitions**, not Leagues.

---

## Pricing

- **£20 annual membership**, one fee. Includes every event, workshop,
  contest, and full platform access.
- **Prize pool** funded by membership + sponsorship. Pays out across:
  - Flash (Competition) prizes — top finishers each week share a pool
  - Monthly Leagues prize — best performer each month
  - The Exeter Cup — year-end headline prize + trophy + dinner

(Implementation of the prize-payout flow is later — start without it.)

---

## Open questions (not blocking, decide when relevant)

- **Onboarding to Exeter CTS league.** Does signing up with an
  `@exeter.ac.uk` email auto-invite? Or does every new member get a
  shared invite link from a Discord/Instagram link?
- **Inter-society Cup.** Brochure mentions opening the Cup to other
  UK trading societies next year. Likely a Competition variant (one
  inter-society contest) rather than a new mode.
- **League max size.** Hard cap (e.g. 50)? Soft warning ("works best
  with 10-30 members")? Unlimited?
- **Mid-season league chat / messaging.** Does a league have a chat
  surface, or is Discord the social layer? (Recommendation:
  Discord, until we have evidence we need in-app chat.)
- **Sponsor scorecard format.** PDF? Shareable URL? Auto-emailed?
  Downloadable from inside the competition view? (Decide once the
  first sponsor is signed.)
- **Tycoon expansion.** Is Tycoon ever multiplayer (e.g. firms
  compete by AUM)? Default: stays solo.
- **Skill-based matchmaking for Leagues.** Eventually, suggest league
  sizes/leagues based on the player's solo Career experience? Default:
  no, host runs the show.

---

## What this means for the code

The current code state (post-`leagues-refactor` merge) implements an
older model where one global "competition career" is auto-created
per calendar year. That model is no longer correct.

**The next Leagues refactor** must:
- Drop the auto-create-global-career flow
- Add a league creation UI: name, size, duration, start date, market
  seed (auto or host-chosen)
- Add a league join flow: invite link → preview league → confirm
- Store one career save per league, keyed by league ID
- Surface "My leagues" on the Leagues entry: list of active leagues
  with their standings and the player's rank in each
- Surface "Create league" and "Join league" as the primary actions
  (not "Enter Season")

**Competitions mode** (to be built) is structurally similar to a
league season but: open-roster, fresh $50k per entrant, short
fixed duration, no league-membership requirement.

See `BACKLOG.md` for the prioritized work plan.

---

*Last updated: 2026-05-14. When product decisions change, update
this file first, then announce the change in CLAUDE.md so future
builders see it.*
