// Multi-day macro events with phases.
// Some market events play out over 5-7 days with distinct narrative beats.
// Phase 0: Expectation build / rumour
// Phase 1: Leak / pre-positioning signal
// Phase 2: Official announcement
// Phase 3: Follow-through / aftermath
//
// These are stored as activePhasedEvent in state and resolved day-by-day.

export const PHASED_EVENTS = [
  {
    id: 'phased_opec_emergency',
    title: 'Emergency OPEC Summit',
    weight: 0.012,   // chance per day to trigger (if no active phased event)
    eligible: s => !s.consumedShockIds?.includes('phased_opec_emergency'),
    phases: [
      {
        day: 0,
        title: 'OPEC Rumours Circulate',
        text: 'Whispers out of Vienna: a special session has been called. No official word yet, but swap desks are moving crude higher. The positioning has begun.',
        varDelta: { geo: 0.5, opec: 2 },
        priceImpact: { CRUDE: 0.008 },
        log: 'OPEC: Emergency summit rumours — crude bid'
      },
      {
        day: 2,
        title: 'Summit Confirmed — Agenda Leaked',
        text: 'Vienna has confirmed the meeting. Sources close to the Saudi delegation suggest a meaningful cut is on the table. Desks are getting long.',
        varDelta: { opec: 4 },
        priceImpact: { CRUDE: 0.018 },
        log: 'OPEC: Summit confirmed — cut expected'
      },
      {
        day: 4,
        title: 'OPEC Announces Cut',
        text: 'It\'s confirmed. 1.2mb/d production cut, effective next quarter. OPEC members presented a united front at the press conference. Crude gaps higher on the open.',
        varDelta: { opec: 8, geo: 1.5 },
        priceImpact: { CRUDE: 0.045 },
        log: 'OPEC: 1.2mb/d cut announced — crude rallies hard'
      },
      {
        day: 6,
        title: 'Markets Digest the OPEC Decision',
        text: 'The initial move has extended. Refiners are scrambling to secure crude. Gasoline crack spreads are widening. The follow-through is real.',
        varDelta: { refinery: 4, eia: -2 },
        priceImpact: { CRUDE: 0.012, NATGAS: 0.005 },
        log: 'OPEC: Post-announcement follow-through continues'
      }
    ]
  },
  {
    id: 'phased_fed_pivot',
    title: 'Federal Reserve Policy Shift',
    weight: 0.008,
    eligible: s => !s.consumedShockIds?.includes('phased_fed_pivot'),
    phases: [
      {
        day: 0,
        title: 'Fed Chair Signals Concern',
        text: 'In an off-schedule speech, the Fed Chair flagged "evolving risks to the inflation outlook." Markets are interpreting this as the first hint of a pivot. Gold is bid.',
        varDelta: { realRate: -0.3, inflation: 0.2 },
        priceImpact: { GOLD: 0.012, COPPER: 0.005 },
        log: 'Fed: Chair signals concern — pivot speculation begins'
      },
      {
        day: 2,
        title: 'FOMC Minutes Released',
        text: 'Minutes from the last meeting show a sharp division. Several members voted for a pause. The dollar weakens. GOLD extends higher. Positioning is building fast.',
        varDelta: { realRate: -0.5, usd: -1.5, cbBuying: 15 },
        priceImpact: { GOLD: 0.018, COPPER: 0.010 },
        log: 'FOMC: Minutes show pivot debate — dollar weakens'
      },
      {
        day: 4,
        title: 'Fed Rate Decision',
        text: 'The FOMC holds rates but signals a cut within two meetings. Real rates fall sharply. GOLD prints a six-month high. The dollar sells off broadly.',
        varDelta: { realRate: -1.2, usd: -3, cbBuying: 25 },
        priceImpact: { GOLD: 0.035, COPPER: 0.018 },
        log: 'Fed: Rate hold + cut signal — GOLD hits six-month high'
      },
      {
        day: 6,
        title: 'Markets Reprice for a Dovish Fed',
        text: 'Real money is rotating out of bonds and into hard assets. GOLD continues to grind higher. Industrial metals follow. The new rates environment is settling in.',
        varDelta: { inflation: 0.3, cbBuying: 10 },
        priceImpact: { GOLD: 0.008, COPPER: 0.012, WHEAT: 0.005 },
        log: 'Fed: Hard asset rotation continues post-pivot'
      }
    ]
  },
  {
    id: 'phased_china_stimulus',
    title: 'China Major Stimulus Package',
    weight: 0.010,
    eligible: s => !s.consumedShockIds?.includes('phased_china_stimulus'),
    phases: [
      {
        day: 0,
        title: 'Beijing Hints at Stimulus',
        text: 'The State Council has convened an emergency session. Traders are speculating on the scale of stimulus. Copper futures tick up on the Shanghai overnight.',
        varDelta: { pmi: 1.5, infra: 3 },
        priceImpact: { COPPER: 0.015 },
        log: 'China: Stimulus hints — copper bid in Asia'
      },
      {
        day: 2,
        title: 'Infrastructure Spending Confirmed',
        text: 'Beijing announces a 2tn yuan infrastructure package targeting rail, power grid and housing. The copper market is moving. LME copper gaps up at open.',
        varDelta: { pmi: 3, infra: 8, indDemand: 4 },
        priceImpact: { COPPER: 0.028, NATGAS: 0.008 },
        log: 'China: 2tn yuan infrastructure — copper surges'
      },
      {
        day: 4,
        title: 'PMI Data Confirms Recovery',
        text: 'Manufacturing PMI jumps to 53.2. The stimulus is hitting faster than expected. Industrial metals extend their rally. Crude also benefits on stronger demand expectations.',
        varDelta: { pmi: 2.5, indProd: 5, indDemand: 6 },
        priceImpact: { COPPER: 0.015, CRUDE: 0.010 },
        log: 'China: PMI 53.2 — industrial demand surge confirmed'
      }
    ]
  }
]

// Get all phased events eligible to trigger today.
// Returns null if state already has an active phased event.
export function rollPhasedEvent(state) {
  if (state.activePhasedEvent) return null
  const rng = Math.random()
  let cumulative = 0
  for (const ev of PHASED_EVENTS) {
    if (!ev.eligible(state)) continue
    cumulative += ev.weight
    if (rng < cumulative) return ev
  }
  return null
}

// Get the current phase card for the active phased event.
// Returns null if no active event or no phase due today.
export function currentPhasedPhase(state) {
  const active = state.activePhasedEvent
  if (!active) return null
  const ev = PHASED_EVENTS.find(e => e.id === active.eventId)
  if (!ev) return null
  const daysSinceStart = state.dayIndex - active.startDay
  // Find the next phase to show (phases ordered by day offset)
  const phase = ev.phases.find(p => p.day === daysSinceStart)
  return phase ? { ...phase, eventId: active.eventId, phaseIndex: ev.phases.indexOf(phase), totalPhases: ev.phases.length } : null
}

// Check if the phased event has completed (all phases delivered).
export function phasedEventComplete(state) {
  const active = state.activePhasedEvent
  if (!active) return false
  const ev = PHASED_EVENTS.find(e => e.id === active.eventId)
  if (!ev) return true
  const daysSinceStart = state.dayIndex - active.startDay
  const lastPhaseDay = Math.max(...ev.phases.map(p => p.day))
  return daysSinceStart > lastPhaseDay
}
