# COmodex — Product Spec

The source of truth for what COmodex is, who plays it, and how its modes
fit together. Read this before specifying any new mode-level feature.

This document is product-only. For code structure, see `ARCHITECTURE.md`.
For workflow / build conventions, see the root `CLAUDE.md`. For the
prioritized work plan, see `docs/BACKLOG.md`.

---

## What COmodex is

A commodity trading simulation built by the Exeter Commodity Trading
Society. Members sign in, build a trading career, and compete with
friends across a season. Six months of play; one trophy at the end.

The product is one platform with **three distinct game modes** — one
solo, two multiplayer.

---

## The three modes

| Mode             | Audience                          | Multiplayer? | Cadence              |
| ---------------- | --------------------------------- | ------------ | -------------------- |
| **Career**       | Solo players learning the craft   | No           | Long-form, open-ended |
| **Leagues**      | Friend groups, the Exeter CTS league | Invite-only | Season-long (4w–academic year) |
| **Competitions** | Anyone on the platform, sponsors  | Open         | Short-form (~7 days) |

Members don't have to pick one — they can use all three in parallel.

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
trading sandbox where mistakes are cheap. Career is where a member
goes when they want to play for an hour and not think about anyone
else's score.

---

### 2. Leagues — multiplayer, long-form (OSM-style)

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

### 3. Competitions — multiplayer, short-form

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

1. **Solo vs. multiplayer split.** Career is private (nobody joins).
   Leagues + Competitions are multiplayer (others join).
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

## Removed from scope

Documenting cuts so future contributors don't reintroduce them by
mistake.

- **Tycoon mode** *(cut 2026-06-18).* A solo idle/ambient firm-management
  mode where the player runs a desk rather than trades a seat. Cut for
  scope reasons: the audits at `docs/design/MASTER_ANALYSIS.md` showed
  Tycoon was the most over-built and under-cohered mode — polished
  surface, shallow simulation, sixteen-plus read-only sidebar panels,
  no shared state with Career, and a hard expansion ceiling. The
  three-mode product (Career / Leagues / Competitions) is what
  COmodex ships. The Tycoon code is scheduled for deletion per
  `docs/BACKLOG.md` item 12. The brochure's "Run a firm" surface is
  retired with the mode.

---

## Pricing

- **£20 annual membership**, one fee. Includes every event, workshop,
  contest, and full platform access.
- **Prize pool** funded by membership + sponsorship. Pays out across:
  - Competition prizes — top finishers each week share a pool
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
- **Skill-based matchmaking for Leagues.** Eventually, suggest league
  sizes/leagues based on the player's solo Career experience? Default:
  no, host runs the show.
- **Sponsored contests storage model.** Materialise as `leagues` rows
  on first join, or keep `sponsored_templates` separate with a parallel
  `competition_entries` table? Recommendation: separate. Decide before
  more code lands.
- **Prize payouts.** Cash via Stripe, vouchers, in-kind sponsor items?
  Needs a committee decision before sponsor outreach.

---

## What this means for the code

The code today does not yet match this spec. Three specific gaps
matter most:

- **Leagues mode** silently violates locked decisions #4 (roster locks
  at start) and #6 (host picks duration). The code hardcodes
  `start_at = now + 60s` and offers `1/3/7/14/30/90` day windows. The
  Exeter CTS academic-year season cannot run on the current
  implementation. This is `BACKLOG.md` item 3 — the highest-stakes
  fix in the document.
- **Competitions mode** has its engine and nine hand-authored scenarios
  built, but the mode is unreachable from any menu. The route was
  deleted from `App.jsx` during an earlier merger. This is `BACKLOG.md`
  item 7.
- **The sponsor scorecard** — the load-bearing artifact of the
  sponsorship pitch — does not exist in any form. This is `BACKLOG.md`
  item 6.

See `BACKLOG.md` for the full prioritized work plan and
`docs/design/MASTER_ANALYSIS.md` for the audit evidence behind these
gaps.

---

*Last updated: 2026-06-18. Tycoon mode was cut from scope on this
date; three-mode product is canonical. When product decisions change,
update this file first, then announce the change in CLAUDE.md so
future builders see it.*
