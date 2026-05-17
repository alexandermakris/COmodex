# Critic pass — 80 mode improvements

A second-look critique, written after the lead-designer pass shipped its
first wave (30 commodities, 10 cities, themed Leagues, Friday reveal,
Tycoon rivals + scandals, Competitions skeleton, Eras, daily missions
with streaks, expanded achievements). The substrate is now thick.
The play around it isn't yet.

This document is the next 20 moves per mode. It does not repeat the ten
features in `FEATURES.md`. It does not propose backend, monetisation, or
changes to the four-mode model.

---

## 1. Career

### Honest critique

- **Linear runs, repeating wallpaper.** Eras now randomise the backdrop,
  but minute-to-minute Day 80 still looks like Day 8. There is no
  *fork*, no defection, no mid-run pivot. A career is a corridor with
  promotions painted on the walls. Slay the Spire knows that a run
  needs forks; COmodex's runs don't have any.
- **A kitchen-sink daily loop.** `DailyLoop.jsx` is 1,824 lines and
  imports forty-plus panels. The player faces eight cards before a
  trade. Mentors Notebook, Faction Panel, Regulatory Arc, Rumour Mill,
  Forecast Game, Hot Take — each is a good idea solo, but together
  they're an unreadable dashboard. Less surface, more depth, fewer
  decisions per day, more weight per decision.
- **The 30 commodities are mostly wallpaper.** The player trades
  three. The other 27 are background colour. Without a reason to
  rotate — a specialist mastery loop, a city-bound commodity floor,
  an event that *forces* engagement with copper this week — they
  decorate a chart they never click.
- **Cities are postcards.** Ten cities are listed; the experience in
  each is structurally identical. The world is described, not played.
  Singapore should *feel* like 7am to 11pm. Houston should *feel*
  like a refinery skyline. Today they are tags on a save slot.
- **Retirement is a dead-end, not a finale.** The player hits Partner
  and the stage empties. There is no curtain call, no memoir, no
  artefact. The deepest mode in the product is the one with the
  thinnest payoff at the end.

### 20 suggestions

1. **Career Forks.** Every ~50 days, a Slay-the-Spire-style fork:
   stay, defect, go solo, quit, transfer. Cross-mode: Career. **M.**
   Forks make every run a different shape, the single biggest
   replayability lever. *Steals from Slay the Spire act forks.*

2. **The Trading Memoir.** At retirement, the game stitches your
   career into a 12-page exportable PDF — opening trade, biggest win,
   biggest blow-up, MD letters, era backdrop, named rivals. **M.**
   Retirement becomes an artefact you screenshot to the group chat,
   not a fade-to-black. *Steals from Spotify Wrapped.*

3. **City-specific gameplay rules.** Singapore: overnight events fire
   twice as often. Geneva: compliance audits bite. Houston: weather
   carries more weight. Lagos: sanctions risk on every trade. Cross-mode:
   Career, Leagues. **L.** Ten cities finally feel like ten worlds, not
   ten labels. *Steals from Civilization's civ uniques.*

4. **Multi-year time-skip at milestones.** At a major promotion, offer
   "skip three years" with a generated newspaper recap. Career compresses
   into decades, the way the genre wants it to. **S.** Lets the player
   feel time across a career instead of accumulating clicks. *Steals
   from Stardew Valley's year transitions, Football Manager skip.*

5. **The Cold Call.** Random mornings, an anonymous voice-only caller
   gives you a market tip. Source unknown. Real or trap. **M.** The
   "do I trust this" mechanic is the most novelistic moment in a
   trading game — and free, just text. *Steals from noir, Phantom
   Doctrine.*

6. **The Mentor Tree.** At retirement, choose a junior from your
   cohort to inherit your style. Your next run can reference them
   appearing as a rival or a market mover years later. **M.** A
   reason to play *another* career — your previous self lives on.

7. **Named recurring rivals across years.** A single NPC tracks you
   across the run, shows up at the right city at the right meeting,
   gets a CommodTimes profile when they beat you. Today's
   RivalLeaderboard is abstract — pick *one* and make them human.
   **M.** *Steals from Hades' Theseus.*

8. **One-shot decision cards with permanent consequence.** "Take six
   months in Tokyo to learn Asian markets." Real cost: a P&L gap.
   Real reward: Asian commodities become your edge for the rest of
   the run. **M.** *Steals from Disco Elysium thoughts.*

9. **The Black Book that does something.** Today `BlackBookModal` is
   cosmetic. Make it mechanical: NPCs you've burned won't pass you
   tips; loyalties unlock cheaper brokerage; secrets unlock trade
   pre-warning. **M.** Memory turns the world into a network.
   *Steals from Disco Elysium's Whirling-in-Rags.*

10. **Mid-run Era shifts.** Eras pick at run-start today. Let one shift
    mid-run — "stagflation begins in year three", "the green decade
    ends". The run gets a second act, free. **M.** *Steals from
    Civilization era transitions.*

11. **Whisper rumours that lie.** A NPC tells you "Saudi cuts
    Tuesday." 70% true, 30% wrong. Source credibility matters.
    Today's RumourMill is decorative; make it adversarial. **M.**

12. **Office layout that progresses.** Your seat moves as you rank:
    corner-of-the-floor as an intern, near-the-window as a senior,
    the corner office as a partner. A felt spatial reward.
    Cross-mode: Career, Tycoon (reuses spatial idea). **M.** *Steals
    from Stardew farm growth.*

13. **Career epithets.** Every ten achievements unlock a moniker —
    *The Copper King, The Weather Trader, The Ice Hand* — worn on
    your profile and used in CommodTimes copy. **S.** A reason to
    chase achievements you don't already have.

14. **MD trust meter that gates real things.** High trust unlocks
    bigger book size, off-piste mandates, mentor letters. Low trust
    triggers limit cuts and watchlist alerts. **M.** Today's MD
    interactions are flavour; make them a system. *Steals from
    Persona social links, stripped of homework.*

15. **The Hostile Takeover Year.** Once per career, your firm gets
    acquired or restructured. Forced relocation, new MD, new boss,
    your book gets transferred. **M.** Disruption is content; today
    a career is too placid. *Steals from FM board takeovers.*

16. **Themed career runs.** Run setup adds optional themes —
    *1985 Plaza Accord, the Climate Decade, Late Cold War.* Different
    NPCs, headlines, commodities, even music. Six themes = six games.
    **L.** *Steals from Hades' Heat tiers and Slay the Spire daily
    climbs.*

17. **The "Trade I Should Have Done" Sunday card.** Every Sunday, a
    short card surfaces one trade you didn't take that would have
    paid. Not punitive; written like a Sunday Times comment piece.
    **S.** *Steals from Stardew's daily TV.*

18. **Trade obituaries in CommodTimes.** When a position blows up,
    the in-game paper writes a two-line obituary. *"The copper
    short, June 4 – July 12. Survived by the hope of a Chinese
    stimulus that never came."* **S.** Dark humour is content.
    *Steals from Dwarf Fortress death descriptions.*

19. **A 90-second Friday paper, just for you.** A real read — your
    week, in CommodTimes voice, on one page, exportable as image.
    Generic news is wallpaper; *your* news is identity. **M.**
    *Steals from The Athletic.*

20. **Career heirloom slots.** A retired career bequeaths one tangible
    thing to the next: a contact, a Black Book entry, a city
    relationship, an unused mandate. The fourth run begins inside the
    third. **M.** *Steals from Hades' Mirror.*

---

## 2. Tycoon

### Honest critique

- **The firm is still a number that goes up.** Rivals and scandals
  shipped; the spine moved from "AUM clicker" to "AUM clicker with
  press." It's better. It isn't *a firm.* No strategy, no geography,
  no boardroom, no succession. The dramatic surface increased; the
  dramatic *structure* didn't.
- **`OfficeView` and `OfficeFloor` are dashboards.** Twenty-five
  hundred lines of information density. None of it animates. None of
  it speaks. The office is a spreadsheet wearing a chart's clothing.
- **Every firm runs identically.** Two players' tycoons would be
  statistically distinguishable but mechanically twins. No founder
  trait teeth, no commodity restrictions, no strategy slots. Tycoon's
  variance is in the random seed, not the player's choices.
- **The 10 cities never appear.** Tycoon takes place in *one* office.
  The world map exists in Career; Tycoon ignores it. The single most
  efficient lever — let firms open a Geneva office — is unused.
- **The session has no scene.** Open Tycoon, look at numbers, close
  Tycoon. The return screen is now cinematic, which is the right move.
  The middle of the session isn't. Hires + ticker + AUM is not a
  game loop; it's an inspection.

### 20 suggestions

1. **Strategy Slots.** Pick 2–3 from Macro, Spreads, Volatility, Index
   Arb, Distressed. Each draws different traders, attracts different
   incidents, performs in different regimes. Tycoon-specific. **M.**
   *Steals from Football Manager tactics.*

2. **Geographic expansion.** Open offices in cities. Each unlocks a
   commodity complex, a local rival, a regional press cycle. The map
   from Career finally pays for itself here. Cross-mode: Tycoon, ties
   to [city-specific gameplay] above. **L.** *Steals from FM
   continental expansion.*

3. **Founder traits with teeth.** Pick one trait at founding that
   *disables* a system. *"I don't hire Etonians" — Henry Pemberton
   blacklisted. "I don't trade China" — Shanghai shut.* Constraints
   make runs distinct. **M.** *Steals from Slay the Spire
   ascensions.*

4. **The Boardroom Cinematic.** Quarterly, a 30-second board scene.
   One pointed question. Three multiple-choice answers. Direction
   set. **M.** A felt decision four times a year does more than
   400 micro-decisions per day. *Steals from Crusader Kings 3
   council scenes.*

5. **The Annual Founder's Letter.** A one-paragraph multiple-choice
   letter the player "writes" each year to imagined investors.
   Saved permanently. Year-on-year diary; exportable image. **M.**
   *Steals from Buffett shareholder letters.*

6. **Rival firms with running histories.** RivalLeaderboard is static;
   make rivals *develop*. They expand, they hire, they blow up, they
   win awards. Their CommodTimes profile competes with yours every
   year. **L.** *Steals from Civilization opponent civs.*

7. **The Industry Scandal Year.** Once a year a rival firm blows up
   publicly. Ignore, poach their team, buy their book, short their
   flagship trade. A single defining mid-year card. **M.** *Steals
   from Margin Call.*

8. **Trader personality conflicts.** Hires have temperaments. Hire a
   star, alienate the rest. Fire the alpha, their second-best quits
   in solidarity. **M.** *Steals from OSM squad chemistry, Hades'
   family dynamics.*

9. **Press tier ladder.** Reputation tiers — *Stealth, Notable,
   Watched, Headline, Infamous.* Higher tier unlocks bigger LP
   conversations (mandates, not investors — keep distinct from the
   LP feature) and bigger press disasters. **M.** *Steals from
   Watch_Dogs notoriety.*

10. **Succession after Year 5.** Your founder ages. Pick a successor
    from your bench. The game continues as them; your firm has a
    history now. **L.** *Steals from CK3 dynasties.*

11. **Tycoon scene-of-the-day.** Each return, the firm plays out a
    30-second scene — a phone argument by the coffee machine, a
    trader showing you a chart, a journalist at the door. Drama as
    daily loop. **M.** *Steals from Persona daily-life
    cutscenes.*

12. **The Pivot Year.** Once per firm life, change your entire
    strategy. Pay six months of underperformance. Earn a new
    identity. **M.** The firm has a second act available.

13. **Firm reputation epithets.** Milestones rename your firm in
    headlines — *Greycliff Capital, the Quiet Compounder; Greycliff
    Capital, the Crisis Specialist; Greycliff Capital, the
    Wildcatter.* Reputation as label. Cross-mode: cousin of [Career
    epithets]. **S.**

14. **Industry Awards Night.** An annual cinematic. Risk-Adjusted
    Performance, Up-and-Comer of the Year, Maverick of the Year,
    Lifetime Achievement. Win or watch a rival win. **S.** *Steals
    from Ballon d'Or, F1 driver-of-the-year.*

15. **Trader Hall of Fame.** Fired and retired traders persist in a
    Hall page — trade record, peak P&L, defining call, exit
    circumstance. Firm history accretes. **M.** *Steals from OSM
    legends.*

16. **Founder burnout meter.** A real exhaustion stat the player
    manages. Sabbatical years, vacation slots, the option to take a
    quarter off and let the firm run blind. Burnout is content.
    **M.** *Steals from Stardew exhaustion mechanic.*

17. **Approve/Veto trade queue.** Each session, your traders queue
    five proposed trades. You approve, veto, or modify size.
    Approval rate becomes their morale; veto rate becomes risk
    discipline. **M.** *Steals from FM transfer recommendations.*

18. **The Founding Cinematic, extended.** Today's FounderCinematic is
    short. Make it a five-minute novella — co-founder dispute, seed
    investor choice, naming, monogram. The first ten minutes of a
    Tycoon should be *your* origin story, not a fade-in. **M.**

19. **"While I Was Away" trades.** Sometimes when you return, one of
    your traders made a defining call without you. Read it as a card.
    Pride or rage. **M.** *Steals from Out of the Park Baseball's
    autopilot moments.*

20. **The Firm Crest.** At founding, the player picks/customises a
    monogram, a Latin motto, a founding city, a logo colourway.
    Appears in press, on leaderboards, on every sponsor wrapper.
    **S.** Identity costs nothing and pays everywhere. *Steals
    from Football Manager club crest.*

---

## 3. Leagues

### Honest critique

- **Friday is loud. Monday to Thursday is silent.** The reveal is a
  real moment now; the four days leading up to it have no narrative
  pressure. The week needs a build, not just a climax.
- **The mode doesn't reward being in a league with friends.** All the
  social interaction lives outside the app (Discord, WhatsApp).
  Inside the app, you can see who's ahead and you can read the
  Friday reveal. There is no *prompted* texture between members —
  no public commitments, no rivalries, no side bets, no agreement
  on rules. Leagues is a leaderboard with a digest, not yet a
  *world the friend group inhabits*.
- **Hosts have almost no surface to shape the season.** A host picks a
  theme at creation and then becomes a passive scorer. The defining
  decision of running a league should be *the host's house rules*.
- **Every league ends and disappears.** No trophy room, no rolling
  champion, no compound history. Season N+1 forgets season N.
- **Late and trailing players have no comeback path.** You're behind
  on Day 14, you're behind on Day 84. There's no Mario-Kart blue
  shell, no mid-season shock window, no public catch-up tool that
  isn't punitive.

### 20 suggestions

1. **The Monday Lockbox.** Every member commits one public Trade of the
   Week on Monday. Locked. Friday reveal includes a Best Lockbox Call
   award. **M.** A public commitment changes the friend group's
   incentives — and gives the week a spine. *Steals from NFL pick'em.*

2. **The League Constitution.** Hosts write a one-paragraph season
   manifesto enforced mechanically — *"This season trades only
   metals" / "No options".* House rules with teeth. **M.** *Steals
   from Magic: the Gathering format restrictions.*

3. **Crystal Ball commits.** At season start, every member commits to
   three macro predictions for season-end. *"WTI > $90." "Copper
   negative." "Coffee outperforms sugar."* Revealed at finale. **M.**
   *Steals from FT's January prediction columns.*

4. **The League Photograph.** At season start, an oil-painting-style
   group portrait of all members renders. Hangs in the lobby.
   End-of-season version reflects performance. **M.** A felt
   communal artefact — small, beautiful, sticky. *Steals from
   the brochure's literary tone.*

5. **The League Diary.** Each week, a 200-word in-character column by
   an imagined FT correspondent profiles the league. Names players,
   quotes their week. Distinct from the Power Rankings already in
   `FEATURES.md` — narrative diary, not ranked list. **M.** *Steals
   from The Athletic team diaries.*

6. **Member nicknames the league chooses.** After a member's 5th
   trade, the league votes their trader nickname from a curated list.
   Sticky for the season. **S.** *Steals from NBA nicknames.*

7. **Public position cards (opt-in).** Members can publish their top
   three positions to the league feed. Bragging, fading, copying. The
   social texture of a real trading floor. **M.** *Steals from
   Robinhood's public profiles, with friction.*

8. **Friday Reveal as theatre.** Today's digest is informational. Make
   it theatrical — frame-by-frame categories, anticipation cuts,
   "and-the-winner-is" beats, a 90-second viewing experience two
   friends watch together on Discord. **M.** *Steals from NFL Red
   Zone cutaways and award shows.*

9. **The Side Bet.** Two members wager a cosmetic on a directional
   call. *"Loser changes their avatar to a duck for a week."* Side
   bets log permanently in league history. **M.** *Steals from MTG
   side games and poker prop bets.*

10. **The Rival of the Week.** Every Monday, the system pairs two
    members as rivals based on similar equity and opposite recent
    direction. Their P&L delta carries the week's sub-storyline.
    **M.** *Steals from OSM derby weeks.*

11. **The Comeback Trade.** A member down >$25k can use one
    "double-down" — leverage on the next trade is amplified, openly.
    The league sees it. Drama over despair. **M.** *Steals from
    Mario Kart's catch-up logic.*

12. **The Trophy Room.** Every league has a permanent room of past
    champions, engraved with one stat each. Visible to all members.
    Year 2 begins "defending the Hartwell Cup". **M.** *Steals from
    OSM cabinet, Football Manager trophy room.*

13. **The Recurring Season.** When a season closes, members opt back
    in for "same league, new market". Trophies compound. Returning
    rivalries are louder than fresh ones. **S.** *Steals from FM
    save continuity.*

14. **Three season badges per league.** The system (or host) sets
    three season-specific challenges — *Coffee Master, Crude Bear,
    Calm Hand.* Earnable, worn on profile, expire with the season.
    **S.** *Steals from Path of Exile season challenges.*

15. **The Sunday Talk Show.** A short generated text "podcast"
    between two NPC pundits debating the league's week. Lightly
    funny, occasionally cruel, exportable as an image. **M.**
    *Steals from ESPN First Take, parodied.*

16. **Mid-season swap window.** One day per season, members can swap
    one open position with another member by mutual consent. The
    trade-the-trade meta-game. **M.** *Steals from fantasy football
    trades.*

17. **The League Newspaper.** A one-page weekly aggregation of the
    league's members' CommodTimes headlines — your friends' FT, with
    members named. **M.** *Steals from The Athletic local edition.*

18. **The Final Hour.** Final 24 hours of the season, each member
    gets one 5x-leverage final trade. The most-watched moment of
    the league. Two friends in a Discord call. **M.** *Steals from
    NFL final two minutes.*

19. **Host Town Hall.** Mid-season, the host triggers a 5-minute "open
    floor" — members nominate one quote-style line *(picked from
    options, not free text)* to publish to a shared bulletin. No
    toxicity, full social texture. **M.** *Steals from FIFA Pro
    Clubs taunts, curated.*

20. **The Defector.** Once per season, a member can publicly switch
    their entire portfolio to mirror another member's positions. A
    league-wide event. *"Sarah just copied James."* Friendship and
    betrayal play out in public. **M.** *Steals from old-school
    pirate-flag stratagems.*

---

## 4. Competitions

### Honest critique

- **Three formats is a start, not a library.** Standard, All-In, LMS
  exist. The mode lives or dies on format proliferation; today's
  three feel like a demo, not a season's worth. Without 12+ formats
  by autumn, the player runs out of reasons by week four.
- **Cross-competition meaning doesn't exist yet.** Today's
  Competitions is "play a week, see a leaderboard, close the tab".
  No streaks, no career-comp record, no encyclopaedia of your past
  entries. *Last week didn't matter to this week.*
- **Onboarding the format is the friction point.** New players
  default to Standard because the format card is two lines. They
  miss the formats that make Competitions interesting. The format
  itself needs theatre.
- **The 7-day cadence is the only cadence.** Some weeks the player
  has 90 seconds; some weeks they have an hour. A single
  duration-of-play model misses both populations.
- **The sponsor wrapper is invisible.** Brochure says branded
  competitions live here. There is no surface today for a sponsor
  brand page, no scorecard artefact, no sponsor-defined constraint
  set. The single largest commercial opportunity in the product is
  the least-built surface.

### 20 suggestions

1. **Constraint Formats.** *Long-only week. No-energy week. Minimum
   five trades. Single-commodity week.* Each constraint is a format
   slot. Library grows weekly at near-zero cost. **M.** *Steals from
   MTG draft formats.*

2. **The Daily Format.** Beside the 7-day formats, a single-day
   speedrun. 30 minutes of play, ranked leaderboard, archived. The
   ultimate low-friction entry. **M.** *Steals from Wordle's
   one-and-done cadence.*

3. **Pairs Draft.** Pre-comp draft: four commodities revealed, you
   pick two, you can only trade those for seven days. Scarcity as
   skill. **M.** *Steals from Hearthstone Arena.*

4. **The Volatility Cup.** Score isn't equity — it's Sharpe ratio.
   Gamblers punished, calm hands rewarded. **S.** A counterweight
   to All-In's risk-on flavour.

5. **The Drawdown Cup.** Sorted ascending by peak-to-trough drawdown,
   minimum total return required to qualify. Defensive trading made
   glamorous. **S.**

6. **The Bidding Format.** At entry, each player bids their final
   equity. Closest-to-bid wins a side prize; biggest absolute wins
   the main. Two-axis competition; loss-aversion rewarded. **M.**
   *Steals from The Price Is Right.*

7. **Bracket Tournament.** 16 players seeded into head-to-head P&L
   races across four days. Single-elimination. Sweet 16, Final Four,
   final. **M.** *Steals from March Madness.*

8. **The Curse Card.** At start, each player draws a secret curse —
   *"no gold," "must stop out at -3%," "must close every Tuesday."*
   Others can guess yours from your trades. **M.** *Steals from
   Slay the Spire daily climbs.*

9. **The Fantasy Trader Draft.** Each player drafts three NPC traders
   who automate the trading. You pick the team; the engine plays.
   A fantasy-football reading of the genre. **L.** *Steals from
   fantasy football.*

10. **Headline Drops.** During a 7-day comp, a fresh fake headline
    fires every six hours. First profitable trade on its commodity
    earns a Reaction badge. Speed-as-skill. **M.**

11. **The Mirror Match.** Everyone trades the same scenario; at end
    you're paired with the player who picked the opposite direction
    and scored against their delta. **M.**

12. **Themed Branded Weeks.** Each comp gets a one-paragraph editorial
    and a sponsor surface — *"Bloomberg Inflation Week", "Climate
    Week", "Energy Crisis Week".* The commercial-ready format.
    **M.** *Steals from NPR sponsored programming.*

13. **Personal Streaks.** Entered 4 weeks running = "Steady Hand".
    Top quartile three times running = "Hot Streak". No penalty for
    breaks. **S.** *Steals from NYT Games streaks.*

14. **Predict-the-Winner side game.** Before each comp, every entrant
    picks a winner from a shortlist. A separate prediction ladder.
    The non-trader's hook. **M.**

15. **The Mulligan.** Once per comp, a player rewinds the last 24
    hours — positions held, prices reset. Limited resource; the
    late-comp tactical decision. **M.** *Steals from Hades' god
    mode, MTG mulligans.*

16. **The Comp Pass.** Cosmetic-only season meta-layer — entering
    comps fills a pass with avatar items, profile borders, monogram
    flourishes. Free, no monetisation. **M.** *Steals from
    Fortnite's pass structure, stripped of payment.*

17. **The Comp Encyclopaedia.** A permanent gallery of every comp the
    player entered: format, scenario, finish, the player's one-line
    take. The personal diary of their casual hours. **S.** *Steals
    from the Pokédex.*

18. **Co-op Format.** Two players link up at draft, share one $50k
    pot, split P&L. Forced communication, forced trust. **M.**
    *Steals from It Takes Two.*

19. **The Open Champion.** The year's highest cumulative
    Comp-leaderboard performer gets named *Open Champion of
    COmodex*, a society-wide article and a permanent profile badge.
    **M.** *Steals from golf majors and FIDE world titles.*

20. **The Curator Slot.** Each Sunday, a different society senior
    picks the next week's format + scenario + sponsor theme. The
    society runs the mode; the product becomes a ritual. **M.**
    *Steals from RuPaul's lipsync curators and radio guest DJs.*

---

*Last updated 2026-05-17. The lead designer's earlier work shipped the
first wave; this is the second-pass map. Push back hard. The four
mode-weakness diagnoses are the load-bearing claim — if they're wrong,
the 80 suggestions are off-target.*
