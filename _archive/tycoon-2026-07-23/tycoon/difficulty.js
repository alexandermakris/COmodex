// Difficulty tiers — Tycoon gets HARDER as the firm grows.
// Big AUM means more eyes, tighter mandates, bigger blow-ups, and rivals
// that hunt you instead of ignore you. Every gameplay system that scales
// with size reads through here so the curve stays consistent.

export const TIERS = [
  { key: 'seed',      label: 'Seed',      min: 0,             max: 10_000_000 },
  { key: 'boutique',  label: 'Boutique',  min: 10_000_000,    max: 50_000_000 },
  { key: 'midmarket', label: 'Mid-market',min: 50_000_000,    max: 200_000_000 },
  { key: 'major',     label: 'Major',     min: 200_000_000,   max: 500_000_000 },
  { key: 'titan',     label: 'Titan',     min: 500_000_000,   max: 1_000_000_000 },
  { key: 'colossus',  label: 'Colossus',  min: 1_000_000_000, max: Infinity },
]

export function difficultyTier(aum = 0) {
  for (let i = TIERS.length - 1; i >= 0; i--) {
    if (aum >= TIERS[i].min) return TIERS[i]
  }
  return TIERS[0]
}

// Multiplier applied to an LP's base drawdown threshold. Lower = tighter.
// Karlsson's 8% becomes 6% at colossus tier, matching the brief.
export function ddThresholdMultiplier(aum) {
  const k = difficultyTier(aum).key
  return {
    seed:      1.00,
    boutique:  0.95,
    midmarket: 0.90,
    major:     0.85,
    titan:     0.80,
    colossus:  0.75,
  }[k]
}

// Multiplier applied to incident £ damage (aumFlat). 1 at seed, up to 80x at
// colossus so a £500k rogue trader becomes a £40m one. Probability stays the
// same — only stakes change.
export function incidentDamageMultiplier(aum) {
  const k = difficultyTier(aum).key
  return {
    seed:       1,
    boutique:   3,
    midmarket: 10,
    major:     30,
    titan:     50,
    colossus:  80,
  }[k]
}

// How often rival firms actively target you (poach attempts, mimic bets,
// press campaigns). Multiplies the per-minute roll for hostile-rival events.
export function rivalAggressionMultiplier(aum) {
  const k = difficultyTier(aum).key
  return {
    seed:      0.5,   // mostly ignored
    boutique:  1.0,
    midmarket: 1.5,
    major:     2.0,
    titan:     3.0,
    colossus:  4.0,   // you have a target on you
  }[k]
}

// Cadence of regulator visits. Returns minimum days between visits at this
// tier — at colossus, regulators are basically resident.
export function regulatorIntervalDays(aum) {
  const k = difficultyTier(aum).key
  return {
    seed:      Infinity,  // beneath notice
    boutique:  Infinity,
    midmarket: 365,
    major:     180,
    titan:     90,
    colossus:  60,
  }[k]
}
