---
name: demo-readiness-audit
description: Read-only audit of the Kostas Bintas demo journey — walks the guest/auth entry, market dashboard, commodity detail, a simulated trade, portfolio impact, promotion/progression payoff, multiplayer/competition claims, and the career/learning experience, looking for broken buttons, contradictory copy, loading failures, and visible mock functionality. Use before a demo or trailer recording. Never edits code — reports a priority-ranked blocker list.
---

# Demo readiness audit — read-only

You are assessing whether the live demo journey for Kostas Bintas would
survive contact. **Do not edit any code file during this audit** — this
produces a report, not a fix. (If you spot an obvious one-line fix
while auditing, name it in the report; don't take it.)

## Method

Start the dev server (via the preview tool, not raw Bash) and actually
click through the journey below in the browser — don't infer from
reading code alone. A component that looks wired can still fail at
runtime.

## Journey to walk

1. **Guest or auth entry** — does the front door work without a real
   account? Does magic-link/password auth make sense? Any dead-end
   before reaching the app?
2. **Market dashboard** — does it load real data, or a frozen/mock
   snapshot? Do prices move on the timescale the copy implies?
3. **Commodity detail + market movement** — pick 2-3 commodities. Does
   detail data match the dashboard? Do price moves reflect an actual
   underlying event/driver, or look arbitrary?
4. **A simulated trade** — open a position. Does confirmation, fill
   price, and position state all make sense together?
5. **Portfolio impact** — does the trade actually move equity, P&L,
   the portfolio view? Or does the number sit static while the trade
   "happened"?
6. **Promotion / progression payoff** — if progression is visible
   (rank, objectives, cohort standing), is it mechanically real per the
   governing principle, or a meter that doesn't gate anything?
7. **Multiplayer or competition claims** — anything the copy claims
   about Leagues/Competitions (leaderboards, sponsorship, "Certified"
   results) — is it real, or does it silently fall back to mock/local
   data a sharp viewer would catch?
8. **Career / learning experience** — does the narrative thread (briefs,
   MD reactions, career arc) hang together across a few days of play,
   or fall apart quickly?
9. **General breakage sweep** — broken buttons (click everything
   reachable from the surfaces above), contradictory copy (two places
   disagreeing about the same fact), loading states that never resolve,
   and any visibly-mock functionality (Lorem ipsum, "TODO", placeholder
   numbers) a viewer would notice on a screen share.

## Output

A short, priority-ranked list:

- **Trailer-blocking** — would visibly break or embarrass a recorded
  trailer; fix or cut from the trailer script before recording.
- **Demo-blocking** — fine for a trailer (scripted/edited) but would
  break live if Kostas clicks the "wrong" thing; needs either a fix or
  an explicit note to the presenter about what to avoid clicking.
- **Cosmetic** — worth fixing if time allows, not a blocker.

For each item: what's broken, where (file/route), and what a viewer
would actually see.
