/**
 * legacyTraders.js — Cross-career memory of retired/bankrupted traders.
 *
 * On retirement or bankruptcy, the current trader is snapshotted into a
 * localStorage roster. Future careers surface these names as:
 *   - CommodTimes mentions ("legend retires" / "returns to the floor")
 *   - "Old colleague" trade idea cards
 *   - Headhunter offers from rival firms invoking their legacy
 *
 * Storage is local-only (no backend yet). Selection picks deterministically
 * from the roster excluding the current player so a trader doesn't bump
 * into themselves.
 */

const STORAGE_KEY = 'commodex_legacy_traders'
const MAX_ROSTER = 50

// ─── Persistence ────────────────────────────────────────────────────────────

export function loadLegacyTraders() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const arr = JSON.parse(raw)
    return Array.isArray(arr) ? arr : []
  } catch { return [] }
}

function saveAll(roster) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(roster.slice(-MAX_ROSTER)))
  } catch (e) {
    console.warn('legacyTraders save failed', e)
  }
}

export function clearLegacyTraders() {
  try { localStorage.removeItem(STORAGE_KEY) } catch {}
}

// ─── Signature commodity (most-traded by trade count) ───────────────────────

export function detectSignatureCommodity(state) {
  const closed = state.closedTrades || []
  if (closed.length === 0) return null
  const counts = {}
  for (const t of closed) {
    const cid = t.commodityId || t.legA || null
    if (!cid) continue
    counts[cid] = (counts[cid] || 0) + 1
  }
  const entries = Object.entries(counts).sort((a, b) => b[1] - a[1])
  return entries[0]?.[0] || null
}

// ─── Save on career end ─────────────────────────────────────────────────────

export function saveLegacyTrader(state, reason, extras = {}) {
  if (!state) return null
  const equity = (typeof state.cash === 'number')
    ? state.cash + computeOpenValue(state)
    : 50_000
  const initial = state.initialCash || 50_000
  const pnl = equity - initial
  const ret = initial > 0 ? pnl / initial : 0
  const closed = state.closedTrades || []
  const wins = closed.filter(t => (t.pnl || 0) > 0).length
  const winRate = closed.length > 0 ? wins / closed.length : 0

  const trader = {
    id: `lg_${Date.now()}_${Math.floor(Math.random() * 1e6)}`,
    name: state.name || 'Trader',
    reason, // 'retirement' | 'bankruptcy'
    finalEquity: Math.round(equity),
    finalReturn: ret,
    daysPlayed: state.daysPlayed || state.dayIndex || 0,
    closedTradeCount: closed.length,
    winRate,
    signatureCommodity: detectSignatureCommodity(state),
    legacyScore: extras.legacyScore ?? null,
    finalRank: state.rank || 'trader',
    firmId: state.firmId || null,
    savedAt: Date.now(),
  }

  const roster = loadLegacyTraders()
  // Don't double-save the same career if it's already in the roster
  if (!roster.some(t => t.name === trader.name && t.savedAt > Date.now() - 60_000)) {
    roster.push(trader)
    saveAll(roster)
  }
  return trader
}

function computeOpenValue(state) {
  let v = 0
  for (const p of state.positions || []) {
    const px = state.prices?.[p.commodityId] ?? p.entryPrice ?? 0
    const qty = p.quantity ?? p.qty ?? 0
    v += Math.abs(px * qty)
  }
  return v
}

// ─── Selection ──────────────────────────────────────────────────────────────

// Pick a legacy trader excluding the current player's name. Optional seed
// makes the choice deterministic per call site.
export function pickLegacyTrader(currentName, seed = Date.now()) {
  const roster = loadLegacyTraders()
  const pool = roster.filter(t => (t.name || '').toLowerCase() !== (currentName || '').toLowerCase())
  if (pool.length === 0) return null
  const idx = Math.abs(Math.floor(seed)) % pool.length
  return pool[idx]
}

// Pick a legacy trader whose signature commodity matches the given id.
export function pickLegacyTraderByCommodity(currentName, commodityId, seed = Date.now()) {
  const roster = loadLegacyTraders()
  const pool = roster.filter(t =>
    t.signatureCommodity === commodityId &&
    (t.name || '').toLowerCase() !== (currentName || '').toLowerCase()
  )
  if (pool.length === 0) return null
  return pool[Math.abs(Math.floor(seed)) % pool.length]
}

// ─── Content generators ─────────────────────────────────────────────────────

const RETIRED_HOOKS = [
  '{name}, the {sig} specialist who retired with a {ret} run, was spotted in Geneva last week — sources say they\'re consulting for a sovereign fund.',
  'Veteran trader {name} — best known for a {ret} career on the {sig} desk — was inducted into the COmodex roll of honour overnight.',
  '"{name} called this market five years ago," one Geneva PM noted at the Energy Risk awards. "Worth re-reading what they wrote then."',
  'Memo making the rounds: {name}, who finished their career with a {ret} return on a heavy {sig} book, has come out of retirement to advise.',
]

const BANKRUPT_HOOKS = [
  '{name} is back on the floor after a {ret} blow-up two years ago. The new fund is leaner, the conviction is reportedly higher.',
  '"{name} took the lessons and built a quieter book," a former colleague told CommodTimes. "Don\'t underestimate someone who has already lost everything once."',
  'Industry whisper: {name}, who blew up their last book on a {sig} overweight, has resurfaced at a Singapore prop shop.',
  'The {sig} desk at a mid-tier firm has hired {name} — a name some on the floor remember from a painful margin call several seasons ago.',
]

function fmtRet(ret) {
  if (!Number.isFinite(ret)) return '—'
  const sign = ret >= 0 ? '+' : ''
  return `${sign}${(ret * 100).toFixed(0)}%`
}

function pick(arr, seed) {
  return arr[Math.abs(Math.floor(seed)) % arr.length]
}

export function buildLegacyArticle(trader, dayIndex) {
  if (!trader) return null
  const hooks = trader.reason === 'retirement' ? RETIRED_HOOKS : BANKRUPT_HOOKS
  const text = pick(hooks, dayIndex * 7 + (trader.id?.length || 0))
    .replace('{name}', trader.name)
    .replace('{sig}', trader.signatureCommodity || 'commodities')
    .replace('{ret}', fmtRet(trader.finalReturn))

  const headline = trader.reason === 'retirement'
    ? `${trader.name} returns to the conversation`
    : `${trader.name} resurfaces after the blow-up`

  return {
    id: `legacy-${trader.id}-${dayIndex}`,
    day: dayIndex,
    dateLabel: `Day ${dayIndex}`,
    headline,
    section: 'Careers',
    body: text,
    excerpt: text.slice(0, 200),
    importance: 2,
    relatedCommodity: trader.signatureCommodity,
    relatedEventSource: 'legacy_trader',
    byline: 'CommodTimes Careers Desk',
    tags: ['careers', 'legacy', trader.reason],
  }
}

// Returns a colleagueIdea-shaped object voiced by a legacy trader.
const LEGACY_REASONS = [
  'I traded {sig} for fifteen years. The setup right now reminds me of {year}. Trust me on this one.',
  'You wouldn\'t know it from looking, but the carry on {sig} is the cleanest I\'ve seen in a decade. Old hand says: take the trade.',
  '{sig} is where I made my career. The flow this week feels like the leadup to a real move. Size it small but take it.',
  'The reason I retired with money in the bank: when {sig} sets up like this, you don\'t talk yourself out of it.',
]

const LEGACY_YEARS = ['2008', '2014', '2020', '2022']

export function buildLegacyColleagueIdea(trader, dayIndex, fallbackCommodity = null) {
  if (!trader) return null
  const sig = trader.signatureCommodity || fallbackCommodity || 'CRUDE'
  const reasonTemplate = pick(LEGACY_REASONS, dayIndex)
  const reasoning = reasonTemplate
    .replace('{sig}', sig)
    .replace('{year}', pick(LEGACY_YEARS, dayIndex * 3))

  // Direction biased by whether the legacy ran a successful career.
  const direction = trader.finalReturn >= 0
    ? (dayIndex % 2 === 0 ? 'long' : 'short')
    : (dayIndex % 2 === 0 ? 'short' : 'long')

  return {
    charName: `${trader.name} (legacy)`,
    commodity: sig,
    direction,
    reasoning,
    confidence: trader.reason === 'retirement' ? 70 : 55,
    sizePct: 5,
    day: dayIndex,
    isLegacy: true,
    legacyId: trader.id,
  }
}

// Returns a headhunterOffer-shaped object invoking the legacy trader.
const HEADHUNTER_PITCHES = [
  '{firmName} is rebuilding their {sig} desk in the wake of {legacy}\'s exit. They want you to fill the seat — and the comp reflects it.',
  'Three former colleagues of {legacy} are at {firmName} now. They\'ve been asking about you. The terms are real.',
  '{firmName} lost {legacy} to retirement and never replaced the bench. They\'ve made a serious offer to bring you across.',
]

export function buildLegacyHeadhunterOffer(trader, firm, currentSalary) {
  if (!trader || !firm) return null
  const salaryBump = 1.3 + Math.random() * 0.3
  const newSalary = Math.round((currentSalary ?? 40000) * salaryBump / 1000) * 1000
  const pitch = pick(HEADHUNTER_PITCHES, Date.now())
    .replace('{firmName}', firm.name)
    .replace('{sig}', trader.signatureCommodity || 'commodities')
    .replace('{legacy}', trader.name)

  return {
    firmId: firm.id,
    newSalary,
    pitch,
    isLegacy: true,
    legacyId: trader.id,
  }
}
