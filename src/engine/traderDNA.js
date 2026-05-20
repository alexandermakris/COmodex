// traderDNA.js — Meta F3: Trader DNA assessment
//
// Silent measurement of trading behaviour during the first 7 days.
// Produces a 4-axis profile + 1-of-16 archetype label.
//
// Axes (each 0..1):
//   aggressive_vs_defensive  (1 = aggressive)
//   contrarian_vs_consensus  (1 = contrarian)
//   macro_vs_technical       (1 = macro)
//   patient_vs_frequent      (1 = patient)

const KEY = 'commodex_trader_dna_v1'

const ARCHETYPES = [
  // index = bits: aggressive(1)<<3 | contrarian<<2 | macro<<1 | patient
  'The Sleepy Index Hand',         // 0000: defensive consensus technical frequent
  'The Patient Technician',        // 0001: defensive consensus technical patient
  'The Macro Steadyhand',          // 0010
  'The Macro Tortoise',            // 0011
  'The Contrarian Day-Trader',     // 0100
  'The Patient Contrarian',        // 0101
  'The Macro Contrarian',          // 0110
  'The Sage',                      // 0111
  'The Cowboy',                    // 1000
  'The Disciplined Bull',          // 1001
  'The Macro Sprinter',            // 1010
  'The Long-Horizon Macro Bet',    // 1011
  'The Contrarian Cowboy',         // 1100
  'The Patient Renegade',          // 1101
  'The Macro Contrarian Cowboy',   // 1110
  'The Legend',                    // 1111
]

function read() {
  try { return JSON.parse(localStorage.getItem(KEY) || 'null') } catch { return null }
}
function write(state) {
  try { localStorage.setItem(KEY, JSON.stringify(state)) } catch {}
}

// Observe a trade close. Caller passes a small payload — we update
// the running tallies.
//   { sizePct: 0..1, durationDays, signedReturnPct, wasConsensus, wasCatalyst }
export function observeTrade(payload) {
  const cur = read() || {
    n: 0,
    sumSize: 0,
    sumDuration: 0,
    sumConsensus: 0,
    sumCatalyst: 0,
    started_at: Date.now(),
  }
  cur.n += 1
  cur.sumSize       += payload.sizePct        || 0
  cur.sumDuration   += payload.durationDays   || 0
  cur.sumConsensus  += payload.wasConsensus   ? 1 : 0
  cur.sumCatalyst   += payload.wasCatalyst    ? 1 : 0
  write(cur)
  return cur
}

export function readDNA() {
  return read()
}

// Compute the 4-axis profile + archetype. Falls back to a neutral
// profile if there aren't enough trades yet.
export function computeProfile() {
  const cur = read()
  if (!cur || cur.n < 1) {
    return null
  }
  const avgSize = cur.sumSize / cur.n
  const avgDuration = cur.sumDuration / cur.n
  const consensusRate = cur.sumConsensus / cur.n
  const catalystRate = cur.sumCatalyst / cur.n

  const aggressive  = Math.min(1, avgSize * 2.5)
  const contrarian  = 1 - consensusRate
  const macro       = catalystRate
  const patient     = Math.min(1, avgDuration / 7)

  const bits =
    (aggressive > 0.5 ? 8 : 0)
    | (contrarian > 0.5 ? 4 : 0)
    | (macro > 0.5 ? 2 : 0)
    | (patient > 0.5 ? 1 : 0)
  const archetype = ARCHETYPES[bits]

  return {
    axes: { aggressive, contrarian, macro, patient },
    archetype,
    n: cur.n,
    ready: cur.n >= 7,
  }
}

export function resetDNA() {
  try { localStorage.removeItem(KEY) } catch {}
}
