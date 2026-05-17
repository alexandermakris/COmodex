import { incidentDamageMultiplier } from './difficulty.js'

// Incident pool — rare scandal/event cards that fire while the player is
// away. Each fires at most once per offline catch-up. On return, the player
// is presented with a card that demands one choice. Each choice has a clear,
// deterministic consequence on AUM, prestige, and (later) hire quality.
//
// Consequences shape:
//   { aumPct?: number, aumFlat?: number, prestige?: number, hireQualityNudge?: number, line: string }
// aumPct is applied as state.aum *= (1 + aumPct). aumFlat is added.
// hireQualityNudge is reserved for a future hire-roll bias (tracked on state).

export const INCIDENTS = [
  {
    id: 'rogue_trader',
    title: 'Rogue trader incident',
    body: 'A junior on the metals desk blew through risk limits overnight. They were up £6m before lunch, down £14m by close. The desk wants to know what we do with them.',
    tone: 'bad',
    choices: [
      {
        key: 'fire',
        label: 'Fire on the spot',
        outcome: {
          aumFlat: -250_000,
          prestige: 2,
          hireQualityNudge: 0,
          line: 'Marched out by security before the markets re-opened. The desk got the message.',
        },
      },
      {
        key: 'coach',
        label: 'Coach them through it',
        outcome: {
          aumFlat: -120_000,
          prestige: 4,
          hireQualityNudge: 1,
          line: 'Three weeks under a senior. The street heard we kept them — talent likes that.',
        },
      },
      {
        key: 'promote',
        label: 'Promote them — they were nearly right',
        outcome: {
          aumFlat: -400_000,
          prestige: -6,
          hireQualityNudge: -1,
          line: 'Bold call. The compliance officer resigned the next morning.',
        },
      },
    ],
  },
  {
    id: 'regulator_visit',
    title: 'Regulator at the door',
    body: 'The FCA called. They want to walk through the floor and look at three weeks of trade tickets. Polite, but not optional.',
    tone: 'bad',
    choices: [
      {
        key: 'cooperate',
        label: 'Cooperate fully',
        outcome: {
          aumFlat: -180_000,
          prestige: 6,
          line: 'Two days of inconvenience. They left with a clean note in the file.',
        },
      },
      {
        key: 'lawyer',
        label: 'Lawyer up',
        outcome: {
          aumFlat: -650_000,
          prestige: 0,
          line: 'Sleeves of paperwork. The bill is brutal, but the file is sealed.',
        },
      },
      {
        key: 'stonewall',
        label: 'Stonewall',
        outcome: {
          aumFlat: -90_000,
          prestige: -12,
          hireQualityNudge: -1,
          line: 'They left frustrated. Word travels. Two LPs called this morning.',
        },
      },
    ],
  },
  {
    id: 'journalist',
    title: 'A journalist is asking questions',
    body: 'A Bloomberg reporter is writing about boutique commodity shops. They want a quote on our copper book and "the rumour" about the founder.',
    tone: 'mixed',
    choices: [
      {
        key: 'comment',
        label: 'Give them a clean quote',
        outcome: {
          prestige: 5,
          line: 'Two paragraphs, on the record, no surprises. The desk got name-checked.',
        },
      },
      {
        key: 'decline',
        label: 'Decline politely',
        outcome: {
          prestige: 0,
          line: 'No comment. They printed anyway, but it was vague.',
        },
      },
      {
        key: 'leak',
        label: 'Leak a counter-story',
        outcome: {
          prestige: -8,
          aumFlat: -50_000,
          line: 'It worked on the cover, but two PMs figured out it was us. The trust is gone.',
        },
      },
    ],
  },
  {
    id: 'wunderkind_poach',
    title: 'A rival is trying to take our wunderkind',
    body: 'One of our best young traders just had a coffee with a head-hunter. The number on the napkin was real, and it was bigger than ours.',
    tone: 'bad',
    choices: [
      {
        key: 'counter',
        label: 'Counter-offer hard',
        outcome: {
          aumFlat: -300_000,
          prestige: 3,
          hireQualityNudge: 1,
          line: 'They stayed. The whole floor heard about the bump — quietly motivating.',
        },
      },
      {
        key: 'let_go',
        label: 'Let them walk',
        outcome: {
          prestige: -5,
          hireQualityNudge: -1,
          line: 'They left on Friday. The desk lost two more in the following month.',
        },
      },
    ],
  },
  {
    id: 'lp_redemption',
    title: 'LP redemption after a drawdown',
    body: 'A large LP saw the monthly note and called. They want their capital back inside thirty days. The fund document says we can fight it.',
    tone: 'bad',
    choices: [
      {
        key: 'take_hit',
        label: 'Take the hit, wire it back',
        outcome: {
          aumPct: -0.04,
          prestige: 2,
          line: 'Painful but clean. The street respects a fund that pays without drama.',
        },
      },
      {
        key: 'fight',
        label: 'Invoke the gate clause',
        outcome: {
          aumFlat: -180_000,
          prestige: -6,
          line: 'The LP escalated. Two more sent the same letter the following week.',
        },
      },
    ],
  },
]

export function incidentById(id) {
  return INCIDENTS.find(x => x.id === id) || null
}

export function rollIncident(rng = Math.random) {
  return INCIDENTS[Math.floor(rng() * INCIDENTS.length)]
}

// Apply a chosen outcome to firm state. Used by the engine's resolveIncident.
// Returns next state — does not mutate. aumFlat is scaled by the difficulty
// tier so a £250k rogue trader at seed stage becomes a £20m blow-up at titan
// stage. Same probability, bigger stakes.
export function applyIncidentOutcome(state, outcome) {
  const next = { ...state }
  if (typeof outcome.aumPct === 'number') {
    const delta = next.aum * outcome.aumPct
    next.aum = +(next.aum + delta).toFixed(2)
    next.cash = +(next.cash + delta).toFixed(2)
  }
  if (typeof outcome.aumFlat === 'number') {
    const scale = incidentDamageMultiplier(next.aum || 0)
    const scaled = outcome.aumFlat * scale
    next.aum = +(next.aum + scaled).toFixed(2)
    next.cash = +(next.cash + scaled).toFixed(2)
  }
  if (typeof outcome.prestige === 'number') {
    next.prestige = (next.prestige || 0) + outcome.prestige
  }
  if (typeof outcome.hireQualityNudge === 'number') {
    next.hireQualityBias = (next.hireQualityBias || 0) + outcome.hireQualityNudge
  }
  return next
}
