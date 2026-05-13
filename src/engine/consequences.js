// Consequence engine. Every situation card outcome, every trade, every major
// decision writes to a persistent log. The log is queried by:
//   - the morning brief (at least one reference every 3 days)
//   - situation card eligibility (certain cards only fire when flags are set)
//   - MD memos (references recent actions)
//   - CommodTimes articles (gossip column)
//   - character mood
//
// Consequences decay over time. Major decisions (insider info, catastrophic
// loss, career-defining trade) get permanent=true and never decay.

export const CONSEQUENCE_KINDS = {
  CARD:         'card',          // situation card choice
  TRADE_WIN:    'trade_win',
  TRADE_LOSS:   'trade_loss',
  MD_APPROVAL:  'md_approval',
  MD_DISAPPROVE:'md_disapprove',
  COMPLIANCE:   'compliance',
  NEGOTIATION:  'negotiation',   // from onboarding
  RANK_UP:      'rank_up',
  AMBIENT:      'ambient'
}

// Weight function: newer events weigh more. Decays linearly over `halfLife` days,
// then tapers to 0 at 60 days unless permanent.
export function weight(consequence, currentDay) {
  if (consequence.permanent) return 1.0
  const age = currentDay - consequence.day
  if (age < 0) return 0
  if (age >= 60) return 0
  // Half-life 10 days: weight = max(0, 1 - age/30) roughly
  return Math.max(0, 1 - age / 30)
}

// Create a consequence object from an event.
export function makeConsequence({
  kind, day, text, severity = 1, tags = [], permanent = false,
  source = null, linkedId = null
}) {
  return {
    id: `c-${day}-${Math.floor(Math.random()*1e6)}`,
    kind, day, text, severity, tags, permanent, source, linkedId,
    createdAt: Date.now()
  }
}

// Classify a card effect into a consequence.
export function consequencesForCardChoice(card, choice, day) {
  const eff = choice.effect
  const list = []
  // Base: always record the card outcome
  list.push(makeConsequence({
    kind: CONSEQUENCE_KINDS.CARD,
    day,
    text: eff.log || `${card.title}: ${choice.label}`,
    tags: [card.id, ...(eff.intel ? [eff.intel.commodity] : [])],
    source: card.id
  }))
  // MD relationship shifts
  if (eff.md && Math.abs(eff.md) >= 2) {
    list.push(makeConsequence({
      kind: eff.md > 0 ? CONSEQUENCE_KINDS.MD_APPROVAL : CONSEQUENCE_KINDS.MD_DISAPPROVE,
      day,
      text: eff.md > 0
        ? `MD noted your dedication: ${eff.log || card.title}`
        : `MD was unimpressed by: ${eff.log || card.title}`,
      severity: Math.abs(eff.md),
      permanent: Math.abs(eff.md) >= 4,
      source: card.id
    }))
  }
  // Compliance flag = major decision, permanent
  if (eff.flag?.key === 'complianceWarning') {
    list.push(makeConsequence({
      kind: CONSEQUENCE_KINDS.COMPLIANCE,
      day,
      text: `Compliance concern logged following: ${eff.log || card.title}`,
      severity: eff.flag.value,
      permanent: true,
      tags: ['compliance','regulator']
    }))
  }
  return list
}

export function consequenceForTradeClose(trade, day) {
  const big = Math.abs(trade.pnl) > 5000
  return makeConsequence({
    kind: trade.pnl >= 0 ? CONSEQUENCE_KINDS.TRADE_WIN : CONSEQUENCE_KINDS.TRADE_LOSS,
    day,
    text: trade.pnl >= 0
      ? `${trade.commodityId} ${trade.direction} closed +$${Math.round(trade.pnl).toLocaleString()}`
      : `${trade.commodityId} ${trade.direction} closed −$${Math.round(Math.abs(trade.pnl)).toLocaleString()}`,
    severity: Math.min(5, Math.floor(Math.abs(trade.pnl) / 2000)),
    tags: [trade.commodityId, 'trade'],
    permanent: Math.abs(trade.pnl) > 15000,  // career-defining
    linkedId: trade.id
  })
}

export function consequenceForNegotiation(day) {
  return makeConsequence({
    kind: CONSEQUENCE_KINDS.NEGOTIATION,
    day,
    text: 'Showed confidence in salary negotiation at hiring.',
    permanent: true,
    tags: ['onboarding','hartwell']
  })
}

export function consequenceForRankUp(day, rankLabel) {
  return makeConsequence({
    kind: CONSEQUENCE_KINDS.RANK_UP,
    day,
    text: `Promoted to ${rankLabel}.`,
    permanent: true,
    severity: 3,
    tags: ['rank','milestone']
  })
}

// Query helpers

export function activeConsequences(log, currentDay, limit = 10) {
  return log
    .map(c => ({ ...c, w: weight(c, currentDay) }))
    .filter(c => c.w > 0)
    .sort((a, b) => b.w * (b.severity || 1) - a.w * (a.severity || 1))
    .slice(0, limit)
}

export function mostRecentOfKind(log, kind, currentDay) {
  return log
    .filter(c => c.kind === kind && weight(c, currentDay) > 0)
    .sort((a, b) => b.day - a.day)[0] || null
}

export function hasFlag(log, tag) {
  return log.some(c => c.tags?.includes(tag))
}

// Phrased lead-in for morning brief. Returns null if nothing relevant.
export function briefConsequenceLine(log, currentDay, rng = Math.random) {
  const active = activeConsequences(log, currentDay, 6)
  if (!active.length) return null
  const pick = active[Math.floor(rng() * Math.min(active.length, 3))]
  switch (pick.kind) {
    case 'md_approval':
      return `Your dedication on ${describeSource(pick)} did not go unnoticed.`
    case 'md_disapprove':
      return `The MD still remembers ${describeSource(pick)}. The desk is quieter than usual.`
    case 'compliance':
      return `Compliance are watching more closely following the flag from ${daysAgo(pick, currentDay)} days ago.`
    case 'trade_win':
      return `The desk still refers to that ${pick.text.split(' ')[0]} trade — small wins get noticed.`
    case 'trade_loss':
      return `Following last week's position, the desk has been quieter than usual.`
    case 'negotiation':
      return `Hartwell caught your eye this morning. You suspect he remembers your negotiation.`
    case 'rank_up':
      return `The promotion is settling in. Expectations lift accordingly.`
    default:
      return null
  }
}

function describeSource(c) {
  if (c.source) return `the "${prettify(c.source)}" matter`
  return c.text
}

function daysAgo(c, currentDay) {
  return Math.max(1, currentDay - c.day)
}

function prettify(id) {
  return id.replace(/^[a-z]\d+$/, m => m).replace(/_/g, ' ')
}

// Character mood derivation
export function deriveMood({ energy, recentPnL, log, currentDay }) {
  if (energy < 25) return 'exhausted'
  if (energy < 40) return 'tired'
  const recent = activeConsequences(log, currentDay, 6)
  const bigLoss = recent.find(c => c.kind === 'trade_loss' && c.severity >= 2 && currentDay - c.day < 7)
  const bigWin = recent.find(c => c.kind === 'trade_win' && c.severity >= 2 && currentDay - c.day < 7)
  const rankUp = recent.find(c => c.kind === 'rank_up' && currentDay - c.day < 5)
  if (rankUp) return 'determined'
  if (bigLoss && (!bigWin || bigLoss.day > bigWin.day)) return 'anxious'
  if (bigWin && (!bigLoss || bigWin.day > bigLoss.day)) return 'confident'
  if (recentPnL > 2000) return 'confident'
  if (recentPnL < -2000) return 'anxious'
  return 'focused'
}

// Random character thought (first person), weighted by state.
const THOUGHTS = {
  focused: [
    "Three weeks here and I still don't know anyone's name on the floor above.",
    "The charts never lie. People do. Keep the ratio right.",
    "Another day. Another open.",
    "Worth remembering: nobody said this was going to be fair."
  ],
  confident: [
    "Feels like the tape is finally speaking my language.",
    "Don't get cocky. But also: nice.",
    "That was a good one. I'll take it.",
    "The MD actually looked at me today. That counts."
  ],
  anxious: [
    "That trade was a mistake. I knew it when I made it.",
    "I keep replaying the exit. Too early? Too late?",
    "The loss isn't the problem. The pattern is.",
    "Sleep would help. So would a win."
  ],
  exhausted: [
    "I haven't seen the sun in a week.",
    "My coffee is cold. Has been for an hour.",
    "Tomorrow I rest. Or at least think about resting.",
    "Reading the same Bloomberg note for the fourth time."
  ],
  tired: [
    "Long week. The desk feels heavier than usual.",
    "The afternoon slump. Two more hours.",
    "One more meeting and I'm going home."
  ],
  determined: [
    "New rank. New book. Pay attention.",
    "The promotion is not the finish line.",
    "Bigger size. Same discipline.",
    "Everyone's watching now. Good."
  ]
}

export function pickThought(mood, rng = Math.random) {
  const pool = THOUGHTS[mood] || THOUGHTS.focused
  return pool[Math.floor(rng() * pool.length)]
}
