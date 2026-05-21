# Career — 50 big suggestions

*Ambitious, actionable ideas to make Career mode great. Each is substantial enough to be a build target on its own — none are pure tweaks. Grouped by area; numbered for reference.*

---

## §1 — Make the cohort feel alive (8 ideas)

The single biggest gap right now. The cohort sidebar shows names + equity but the NPCs are silent. These ideas turn the cohort from a leaderboard into a room.

**1. NPC voice — mid-day flash messages.**
Sarah, Marcus, Eleni occasionally pop a one-line message in the trading desk: *"Sarah just closed copper +8% — she's flying"* / *"Marcus shook his head when you sized up that crude position."* Fire at trade-close moments + random low-frequency events. ~6 lines per cohort member, keyed on personality.

**2. Cohort head-to-head history.**
Each NPC tracks a rolling record vs the player. "You've beaten Sarah 14 of the last 20 quarters." Surface in expand-on-click of the cohort sidebar. Adds emotional weight: this isn't a stranger, it's a longstanding rival.

**3. Formal rivalry arcs.**
When you and a cohort member are within 3% equity for 4+ consecutive quarters, the MD declares a formal quarterly bet. "First to +10% this quarter takes a paid trip to Geneva. Both signed." Resolves cinematically.

**4. NPC trade timing per personality.**
Cowboys enter at open (volatile equity curves). Quants trade at 11am (smoother). Family-Office types hold for days (equity steady). Currently all NPCs tick uniformly — wiring per-personality timing makes them feel distinct.

**5. Cohort gossip.**
Once a week, a cohort member says something about another cohort member. "Eleni doesn't trust Sarah's metrics — heard her say so at lunch." "Marcus thinks the MD favours Tom." Shipping a small gossip engine creates the social texture of a real desk.

**6. NPC life events.**
A cohort member gets engaged. Another's dad dies. One quits to start a fund. Fires rarely (every 2-3 game-years per NPC) as a story moment that affects their performance for a quarter. Makes them feel mortal.

**7. The cohort moves together.**
On big market events the *whole* cohort wins or loses with you. Reinforces "we're in this together" feeling. Currently each NPC is independent — adding cross-correlation creates collective wins/losses you can talk about.

**8. Lunch + drinks invitations.**
Once a week a cohort member invites you to lunch. Small text scene (3 dialogue choices), affects relationship. Over 5 game-years this builds a real history with each cohort member. Cheap to implement, huge for narrative continuity.

---

## §2 — Per-rank content (each rank feels different) (8 ideas)

Right now every rank is the same trading desk with bigger numbers. These ideas make each rank carry unique content.

**9. Intern coffee runs.**
Every morning at Intern rank, pick which MD to bring coffee to. Different MDs give different relationship boosts + occasional inside tip. Two-tap morning ritual that's only at the Intern rank.

**10. Graduate / Analyst research projects.**
At Analyst rank, the desk assigns you a 5-day deep-dive on a commodity ("Write the desk's memo on Q3 copper outlook"). You pick angle + cite data; reward is a knowledge stat bump + the memo appears in the firm's archive.

**11. Junior Trader: first client call.**
The first time a real LP gets put on the phone with you. Scripted scene with 3 dialogue choices that sets the lifetime sentiment of that LP toward you. Memorable career moment that only happens once.

**12. Trader: client portfolio assignment.**
At Trader rank, you get one named LP as your direct contact. Their quarterly happiness depends on your performance. Their sentiment is visible in the sidebar.

**13. Senior Trader: mentor selection.**
At Senior rank, you pick a Junior cohort member to mentor. Their performance over the next 2 years is partially attributed to you (bonus pool implication + mentoring stat). Forces you to identify talent.

**14. VP / Desk Lead: boardroom monthly meeting.**
Once a month at VP+, attend the board meeting: read 3 slides, vote on a firm decision (hire / expand / cut). Your votes track your judgment over time + affect firm direction.

**15. Partner: write the year-end letter.**
At Partner rank, you actually *compose* the firm's annual letter to LPs. Pick a tone (proud/measured/blunt) and choose which results to highlight. The letter exports as a real PDF.

**16. Each rank gets a nicer office.**
Visual progression — intern at the hot desk; Junior gets a permanent seat; Trader gets a window; Senior gets a half-pod; VP gets a corner office; Partner has the named office with their plaque on the door. Visible in the office floor view.

---

## §3 — Daily-ritual hooks (Career-specific dopamine) (5 ideas)

Online has the Daily Contest. Tycoon has click-to-claim. Career needs its own.

**17. Today's tip from your mentor.**
One-line edge each morning ("R. Hartwell thinks copper bottoms today"). If you act on it within 24h and it pays, small reward. Right ~60% of the time. Creates a daily action loop tied to relationship-building.

**18. Cohort prediction market.**
Each morning bet a small amount on whether Sarah outperforms you today. Right/wrong shifts your personal-wealth chip. Creates daily anticipation around the cohort.

**19. Daily desk gossip.**
A one-line rumour from the desk each morning ("apparently Russia's loosening grain quotas — wheat bearish"). Right ~60% of time. Player can act on it. Creates the "did you read the wire?" energy of a real desk.

**20. Daily judgment question.**
"What would the partners do?" — multiple-choice ethics/judgment scenario each morning. Right answer = decision stat. Tracks your judgment over the run.

**21. Daily one-trade challenge.**
Like the Online daily contest but in your firm's pool. One trade, one chance, scored vs cohort. Builds your Career profile + a parallel Career-only leaderboard.

---

## §4 — Trading mechanics depth (5 ideas, ~7 sub-items)

Right now Career trading is open/close long/short. Real desks live in spreads, basis, calendar, options.

**22. Spread trades.**
WTI/Brent calendar spread. Soy/corn ratio. Gold/silver ratio. Per-firm spread pairs unlock based on commodityPool. Different risk profile from outright — rewards macro thinking.

**23. Basis trades.**
Houston physical vs NYMEX paper. Singapore palm oil vs Rotterdam. Per-city basis pairs unlocked at firm-appropriate ranks. Creates a "physical trader" identity for Geneva/Houston players.

**24. Options actually wired.**
The Senior+ unlock for options exists in the rank table but isn't implemented. Build the calls/puts modal + payoff visualizer + pricing engine.

**25. Calendar spreads + seasonality.**
Long Dec, short Jan in NatGas during winter. Spring spread in heating oil. Creates a seasonal trading pattern that good players exploit.

**26. Position-sizing visualizer.**
Drag a slider to size; see ±1σ / ±3σ payoff curves update live. Visual feedback on risk that makes the sizing decision *feel* like risk management.

**27. Stop-loss UI improvement.**
Drag the stop on the price chart; see live worst-case dollar impact. Currently stop-loss is a number input — making it visual changes the relationship to risk.

**28. Trade journal with weekly grading.**
Auto-fills with your last 5 trades + asks you to grade them on a Sunday. *"Was that a thesis trade or did you chase the tape?"* Pattern detection over time surfaces in Mentor's Notebook.

---

## §5 — Cities + the world matter mechanically (5 ideas)

Phase 6 added regulator + market hours + COL + local events. These build on that.

**29. Per-city annual events.**
Houston OTC conference (energy desks get a 2-week event boost). Geneva FT Commodities Summit. London Metals Week. Singapore APAC week. Real-world events that fire once a year and reshape that week's trading.

**30. City commodity boards.**
Houston shows barrel counts on the floor wall. Singapore shows freight rates. London shows LME inventory. Visual texture that varies by city.

**31. Travel between cities.**
At Senior+, take a multi-day trip to another city for a meeting. 3-day trip = relationship +5 with a named LP in that city + Geneva-specific knowledge boost. Costs energy + risk of missing a market move.

**32. Local night-out events.**
Friday: a cohort member invites you for drinks at the local equivalent (London → pub; Houston → BBQ; Singapore → late-night noodles). Multi-choice dialogue + relationship +/-.

**33. Apartment / lifestyle.**
Spend personal wealth on a flat in Mayfair / Highland Park / Marina Bay. Affects mood (small wellbeing boost) + status (cohort gossip mentions it). Bonus pool money now has somewhere to go.

---

## §6 — Career narrative arcs (multi-year stories) (6 ideas)

Tycoon has 4 narrative arcs (Scandal, Succession, Whistleblower, LP Redemption). Career has Bankruptcy + Burnout + Where-Were-You. It needs more.

**34. First Scandal Arc (Career edition).**
At year 3, a junior cohort member is implicated in a front-running scandal. You're called as a witness. 3 choices: defend / cooperate / stay silent. Affects compliance stat + reputation + the junior's fate.

**35. Whistleblower Arc.**
At Senior+, a junior reports that a Senior is misreporting position sizes. You have to decide: investigate / dismiss / escalate. Multi-stage arc that resolves over a quarter.

**36. Recession Arc.**
Every 5-7 game-years, a market crash. The desk has to choose layoffs. *"The MD asks: do we cut Eleni or Tom?"* Hard decision, ripples through cohort for years.

**37. M&A Arc.**
Your firm gets acquired by a larger firm. You choose: stay (new culture, new cohort half-refresh) / transfer / take the package and become a Founder.

**38. Love-story arc.**
You meet someone at a market event. Multi-month dating sub-plot. Marriage decision affects relocation, risk tolerance, mood. (Sensitive — needs a respectful design pass; opt-in via Trader Profile setting.)

**39. Health-scare arc.**
Burnout escalates to a forced sabbatical with a real reason (mild heart attack, panic attack at the desk). 3-month off-screen rest, then you come back at slightly lower stats but with a long-term perspective shift.

---

## §7 — Long-term progression + retirement (4 ideas)

The 12-15 game-year arc deserves a long-term sense of accumulation.

**40. Cohort alumni rivalry pool.**
When a cohort member leaves your firm (managed out, transfer, promotion-to-other-firm), they enter the named-rivals pool. You can encounter them at industry events, compete against them in Online leagues, or face them as your firm's competitor when they make Senior somewhere else.

**41. Decade-end cohort half-refresh.**
At year 10 of your career, half the cohort refreshes — older members retire, new juniors arrive. You become one of the "elder" cohort members for the new generation. This is real banking — cohorts naturally turn over and you become the senior they're competing against.

**42. Retirement archetype plaques.**
At retirement, the Hall of Fame entry is keyed on your *path*, not just your final rank:
- "The Conservative who made Partner at Geneva, 14 years"
- "The Cowboy who blew up at VP, year 8"
- "The Founder who left at year 6 and built a £200M boutique"
- "The Lifer who stayed Senior at Hartwell for 18 years and trained 12 juniors"
Distinct plaques mean distinct victory conditions.

**43. Career memoir extended export.**
F4 already exports a memoir. Extend to include: full cohort history (who was with you when, who left when), every firm + every city, every named promotion moment, top 10 trades with thesis, top LP relationship arcs. A real shareable career artefact.

---

## §8 — Cross-mode + social (4 ideas)

Career currently exists in isolation from Online + Tycoon. The crossover is high-leverage.

**44. Real-player cohort slot.**
1 of the 5 NPC cohort members is replaced with another COmodex player at the same firm at the same rank. Their quarterly score uses their actual Career P&L. *"@kayla from Exeter CTS is in your cohort."* When you beat them, the chat lights up.

**45. Cohort members in Online leagues.**
When a former cohort member transfers out, they show up in your Online leagues with a special badge: *"You worked with Sarah at Hartwell — she's playing the Exeter Cup this week."*

**46. Cross-mode achievement.**
"The Triple Crown" — Career Partner + Online league win + Tycoon firm built. Unique badge + visual treatment on Profile.

**47. Mentor's Notebook → PDF + Discord share.**
F4 export exists but only locally. Add a Discord share + a public-link mode so cohort members can read each other's notebooks. The wire becomes the desk.

---

## §9 — UI / UX (3 ideas)

**48. Unified "Career command centre" view.**
Currently cohort sidebar / promotion status / transfer offers / partner arcs / cross-training / founder offer are 6 separate panels. Add a tabbed "command centre" view that lets the player open one full-screen surface with all the v2 mechanics at once. Sidebars become the at-a-glance; command centre is the deep dive.

**49. Career timeline visual layer.**
F6 Career Timeline Scrubber exists. Extend with the cohort layer: vertical track per cohort member showing promotion days, manage-out moments, transfers. Your career as a horizontal swimlane vs theirs.

**50. Profile page Career visual.**
Profile page exists but the Career section is minimal. Add a Career-specific section: era × firm × cohort timeline, all promotions, all transfers, biggest career-defining trade, mentor (your former MD), legacy (your protégés).

---

## How I'd order shipping

**If you want emotional payoff fast:**
1, 2, 5, 8 (cohort comes alive — the centrepiece) → 17, 19 (daily ritual hooks) → 42 (retirement plaques) → 48 (command centre)

**If you want mechanical depth fast:**
9-16 (per-rank content) → 22-27 (trading mechanics) → 34, 35 (narrative arcs)

**If you want the crossover power:**
44, 45, 46 (real-player cohort + cross-mode achievements)

**My single-favourite item:** **#1 (cohort voice).** The cohort is the centrepiece of v2. Making it talk is the multiplier on everything else. ~3 days of work, transforms how the game *feels*.

---

*50 ideas. Some are 1-day wins. Some are weeks of work. None are tweaks. Pick what you want to ship next.*
