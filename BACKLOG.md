# COMMODEX — Slice Hardening Backlog

One list, six categories. During hardening we fix **BUG / PACING / UX /
VISUAL / GAME DESIGN** only; **FUTURE** waits, however tempting.
The objective is not "add more COMMODEX" — it is **make the COMMODEX we
already built feel great for 13 weeks.**

Founder playtest feedback lands here first, categorized, before anything is
fixed.

## BUG
- [x] Vite mid-session re-optimize (504 "Outdated Optimize Dep") on lazy
      routes — leaflet/three added to `optimizeDeps.include` (vite.config.js).
- [ ] Session tape display rounds the close to 2dp while the store carries
      4dp (e.g. 100.15 shown vs 100.1485 stored) — cosmetic drift on the
      final tick; show 4→2dp consistently or annotate.

## PACING  (post-audit state: 17 stops / 91 days, avg 5.4d apart)
- [x] EIA no longer stops a flat book weekly — held-exposure only, plus a
      first-Wednesday monthly rhythm on crude desks.
- [x] Cargo interrupts twice per uneventful voyage (anchorage call + settle);
      nomination/berth/sail are inbox-only.
- [x] Tender interrupts at brief + award only; lapses are mail.
- [x] Trips interrupt at invite (+ leaves-tomorrow if unanswered) + homecoming;
      arrivals and assignment beats are inbox texture.
- [ ] Review the two click-heavy pairs from the audit run (cargo beat
      followed next-day by first-Wednesday EIA: days 35→36 and 63→64) after
      founder playtest — possibly suppress the monthly EIA stop when the
      previous day already stopped.
- [ ] Month-end mark: currently unconditional (3/quarter). Consider skipping
      when the month had no realised trades AND no cargo/tender activity.

## UX
- [x] **Founder finding #1: the slice was invisible at rest.** The DESK hub
      predated M4–M7 — no trace of the live cargo, tender clock, travel
      seat or review on the one screen the player stares at, so the systems
      only existed behind stop cards. Fixed: THE LIVE DESK chips on the
      ADVANCE tile (cargo status, tender deadline, seat held, review
      countdown), hot-bordered when a decision is waiting.
- [ ] StopCard with multiple reasons shows one context door; consider one
      door per reason kind when stacked (see audit day 72: settle + brief).
- [ ] After QUARTER_ACK the player lands on the DESK; consider landing on
      CAREER so the timeline entry is visible.
- [ ] Inbox unread badge grows fast now that voyage/trip texture is
      mail-first — consider mark-all-read or grouping by thread.

## VISUAL
- [ ] MarketSession lockout state: the disabled GO LONG/SHORT buttons could
      read "POSITIONING CLOSED" inline rather than only in the phase line.
- [ ] TripPage assignment skyline (dock cranes) is thinner than the Cushing
      tank farm — one more pass when playtest confirms the screen earns it.
- [ ] CityPage competitor pins at low zoom can overlap in dense districts
      (Geneva Rue du Rhône cluster).

## GAME DESIGN
- [ ] Annual review predates the slice: it should read the YEAR the way
      QuarterReview reads the quarter (cargo record, tenders, travel, cast),
      and fold the Q4 verdict into it explicitly.
- [ ] careerMarket (mid-career job market) still has its dead-end offer
      pipeline — stage-3 offers never switch firms. Fix or gate the door.
- [ ] The sleeve (bookSize) widens but maxPositions never does below rank
      thresholds — decide whether WIDENED should also grant a slot.
- [ ] Tender cadence (28d) vs cargo cadence (12d post-settle) can stack two
      obligations in the same week — acceptable tension or schedule-aware?

## FUTURE  (not during hardening)
- Gas chain → Singapore recruitment re-opens; grains → Chicago/São Paulo;
  metals → Shanghai. One `sliceGraduateFirms` widening per ecosystem.
- W3 geographic career identity (per-city people/desks/atmosphere) with the
  mobility systems that make it matter.
- PLAY windows for other prints (WASDE, gas storage) once their desks have
  slice-grade content.
- Event pins on the world globe (real event geography).
- Deterministic shared-seed competition mode (university leagues).
- Per-firm intel profiles (assets/offices change what the firm sees).
