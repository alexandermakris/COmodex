// careerBalance.mjs - the career ladder's BALANCE harness (developer tool).
//
//   npm run audit:career-balance               default run, about two minutes
//   npm run audit:career-balance -- --quick    a smoke run, well under a minute
//   npm run audit:career-balance -- --full     more careers, classes and start days (several minutes)
//   npm run audit:career-balance -- --json=out.json   also write every number to a file
//   npm run audit:career-balance -- --strict   exit 1 if an expectation below is WATCH
//   npm run audit:career-balance -- --only=timing,seats,stays,careers
//
// This is NOT a unit test and is never run by `npm test`. The unit tests prove
// the ladder does what it says. This asks a different question: is it still a
// GOOD ladder? It plays fixed, deterministic yardstick players (scripts/
// careerBalance/strategies.mjs) through the real reducer, across several seeds,
// several NPC cohort classes (one per save slot) and several market start days,
// and reports how far each gets. Run it before and after any change to the rank
// table (cohortPromotion.js), the peer-group model (careerCohort.js), the
// objectives, the seat chances or the mandate, and compare. A number moving is
// information, not failure; the EXPECTATIONS block at the end flags only the
// few things that should hold whatever the tuning (idle players never climb,
// seat waits stay inside their guarantee, objectives always help...).
//
// Read scripts/careerBalance/README.md for what every table means.

import fs from 'node:fs'
import { loadStore, loadEngine, closeStore, deterministicNewCareer } from './testHelpers/loadStore.mjs'
import { STRATEGIES, createPlayer } from './careerBalance/strategies.mjs'

// ── options ─────────────────────────────────────────────────────────────────
const args = process.argv.slice(2)
const flag = (name) => args.includes(`--${name}`)
const opt = (name) => (args.find(a => a.startsWith(`--${name}=`)) || '').split('=')[1]
const MODE = flag('full') ? 'full' : flag('quick') ? 'quick' : 'default'
const only = opt('only') ? opt('only').split(',') : ['timing', 'seats', 'stays', 'careers']
const PLAN = {
  quick:   { careers: 3, careerYears: 6, stayClasses: 2, stayOffsets: [0, 600],           seatSims: 5_000,   stayDays: 700 },
  default: { careers: 6, careerYears: 10, stayClasses: 3, stayOffsets: [0, 600],          seatSims: 20_000,  stayDays: 800 },
  full:    { careers: 12, careerYears: 10, stayClasses: 6, stayOffsets: [0, 400, 900, 1500], seatSims: 100_000, stayDays: 900 },
}[MODE]
const START_OFFSETS = [0, 400, 900]             // market start days for the full careers
const SEED_BASE = 1_600_000_000_000

// ── the engine, from the same module graph as the store ─────────────────────
const { newCareer, reducer } = await loadStore()
const CP = await loadEngine('/src/engine/cohortPromotion.js')
const CC = await loadEngine('/src/engine/careerCohort.js')
const MAND = await loadEngine('/src/engine/mandate.js')
const PNL = await loadEngine('/src/engine/pnl.js')
const OBJ = await loadEngine('/src/engine/dayStep/progressionStep.js')
const DAY = await loadEngine('/src/engine/dayResolve.js')
const PRNG = await loadEngine('/src/engine/prng.js')
const RANKS = await loadEngine('/src/engine/ranks.js')
const { COHORT_PROMOTION, getPromotionStatus, seatChance, maxSeatWaitReviews } = CP
const { mulberry32 } = PRNG
const LADDER = RANKS.RANK_IDS.filter(id => COHORT_PROMOTION[id])          // graduate .. vp
const ALL_RANKS = RANKS.RANK_IDS
const deps = { reducer, getMandate: MAND.getMandate, mulberry32 }
const REVIEW = CC.COHORT_REVIEW_DAYS
const THESIS = 'Inventories should draw on refinery demand through the next print.'

// ── small helpers ───────────────────────────────────────────────────────────
const median = (a) => { const b = [...a].sort((x, y) => x - y); return b.length ? b[Math.floor(b.length / 2)] : null }
const quantile = (a, p) => { const b = [...a].sort((x, y) => x - y); return b.length ? b[Math.min(b.length - 1, Math.floor(p * b.length))] : null }
const mean = (a) => a.length ? a.reduce((x, y) => x + y, 0) / a.length : null
const pad = (v, n) => String(v ?? '-').padEnd(n)
const rpad = (v, n) => String(v ?? '-').padStart(n)
const pct = (num, den) => den ? `${Math.round(100 * num / den)}%` : '-'
const results = { mode: MODE, plan: PLAN }
const expectations = []
const expect = (ok, what, detail = '') => expectations.push({ ok, what, detail })
const heading = (t) => console.log(`\n${'='.repeat(78)}\n${t}\n${'='.repeat(78)}`)

function freshCareer(seedNow, slot) {
  let s = deterministicNewCareer(newCareer, { name: 'Balance', identity: 'disciplined', slot: null, seedId: 'balance' },
    { dateNow: seedNow, random: 0.42 })
  s = reducer({ ...s, slot }, { type: 'START_DAY' })
  return s
}
function oneDay(st) {
  let real = st
  const queue = [...DAY.scheduledEventsForToday(st)]
  const shock = DAY.rollShock(st)
  if (shock) queue.push(shock)
  for (const ev of queue) {
    let r
    try { r = ev.apply(st, DAY.eventRngFor(st, ev)) } catch { continue }
    real = reducer(real, { type: 'APPLY_EVENT', result: r, source: ev.id })
  }
  return reducer(reducer(real, { type: 'STEP_MARKET' }), { type: 'START_DAY' })
}
const confirm = (st) => reducer(st, { type: 'CONFIRM_PROMOTION', rank: st.pendingPromotion.id, rankLabel: st.pendingPromotion.label })

// Put the player at `rank` from today, with a class formed at their trading equity.
function placeAtRank(s, rank, { seat = false, equity = null } = {}) {
  const day = s.dayIndex
  s = { ...s, rank, lastPromotionDay: day, positions: [], pendingPromotion: null, cohortSlotOpen: seat, cohortSeatFailures: 0, closedTrades: [], externalCash: 0 }
  s.mandate = MAND.rankMandateFloor(rank, s)
  if (equity != null) { s.cash = equity; s.initialCash = equity }
  s.careerCohort = CC.freshCohort(s, PNL.getTradingEquity(s))
  s.rankObjectives = OBJ.generateRankObjectives(s)
  return s
}
// Trading profit big enough to finish ahead of the whole class (used only by the timing section).
function dominate(s) {
  const best = Math.max(...s.careerCohort.members.filter(m => !m.isPlayer).map(m => m.equity))
  const gap = best * 1.5 - PNL.getTradingEquity(s)
  return gap > 0 ? { ...s, cash: s.cash + gap } : s
}

// ── 1. earliest promotion timing ────────────────────────────────────────────
function earliest(rank, withObjectives) {
  let s = placeAtRank(freshCareer(SEED_BASE, 1), rank, { seat: true })
  s = dominate(s)
  if (withObjectives) {
    const n = OBJ.RANK_OBJECTIVES[rank].find(o => o.type === 'thesis_count').target
    s.closedTrades = Array.from({ length: n }, (_, i) => ({ id: `t${i}`, openedAtRankId: rank, openedDay: s.lastPromotionDay + 1, exitDay: s.lastPromotionDay + 8, pnl: 100, reasoning: THESIS }))
  }
  s.rankObjectives = OBJ.generateRankObjectives(s)
  const start = s.dayIndex
  for (let i = 0; i < 1500; i++) {
    s = dominate(oneDay(s))
    if (s.pendingPromotion) return s.dayIndex - start
  }
  return null
}
function sectionTiming() {
  heading('1. EARLIEST PROMOTION (best case: far ahead of the class, a seat open)')
  console.log('days after entering the rank. "with objectives" = every rank objective done as early as the game allows.')
  console.log(`${pad('rank', 10)}${rpad('tenure', 9)}${rpad('reviews', 9)}${rpad('earliest', 10)}${rpad('w/ obj.', 9)}${rpad('saved', 8)}   formula check`)
  const rows = []
  for (const rank of LADDER) {
    const cfg = COHORT_PROMOTION[rank]
    const normal = earliest(rank, false), accel = earliest(rank, true)
    const formula = Math.max(cfg.minTenureDays, cfg.consecutiveReviews * REVIEW)
    rows.push({ rank, tenure: `${cfg.minTenureDays}/${cfg.acceleratedTenureDays}`, reviews: `${cfg.consecutiveReviews}/${cfg.acceleratedReviews}`, normal, accel, saved: normal - accel, formulaOk: normal === formula })
    console.log(`${pad(rank, 10)}${rpad(rows.at(-1).tenure, 9)}${rpad(rows.at(-1).reviews, 9)}${rpad(normal, 10)}${rpad(accel, 9)}${rpad(normal - accel, 8)}   ${normal === formula ? 'matches the table' : `DIFFERS from table (${formula})`}`)
  }
  const tot = (k) => rows.reduce((a, r) => a + r[k], 0)
  console.log(`whole ladder: ${tot('normal')} days (${(tot('normal') / 365).toFixed(1)} years)  |  with objectives ${tot('accel')} days (${(tot('accel') / 365).toFixed(1)} years)`)
  results.timing = rows
  expect(rows.every(r => r.accel != null && r.normal != null && r.accel < r.normal), 'objectives shorten the earliest promotion at EVERY rank', rows.map(r => `${r.rank} -${r.saved}`).join(', '))
  expect(rows.every(r => r.formulaOk), 'earliest promotion matches max(tenure, reviews x 60 days)')
}

// ── 2. seat waits ───────────────────────────────────────────────────────────
function sectionSeats() {
  heading(`2. SEAT WAIT (${PLAN.seatSims.toLocaleString('en-US')} seeded careers per line, player ready from the earliest day)`)
  console.log('days a player waits for a seat AFTER being ready for everything else. A seat can open before then, so many wait 0.')
  console.log(`${pad('rank', 8)}${pad('route', 11)}${rpad('mean', 6)}${rpad('median', 8)}${rpad('p90', 6)}${rpad('p99', 6)}${rpad('max', 6)}${rpad('bound', 7)}${rpad('no wait', 9)}`)
  const seedRng = mulberry32(777)
  const seeds = Array.from({ length: PLAN.seatSims }, () => Math.floor(seedRng() * 4294967296) >>> 0)
  const rows = []
  for (const rank of LADDER.filter(r => COHORT_PROMOTION[r].slotOpenPerYear != null)) {
    const cfg = COHORT_PROMOTION[rank], idx = ALL_RANKS.indexOf(rank), g = maxSeatWaitReviews(rank)
    for (const [route, E] of [['normal', Math.max(cfg.minTenureDays, cfg.consecutiveReviews * REVIEW)], ['objectives', Math.max(cfg.acceleratedTenureDays, cfg.acceleratedReviews * REVIEW)]]) {
      const waits = []
      for (const seed of seeds) {
        let open = false, failures = 0, openedAt = null
        for (let i = 1; i < 80 && !open; i++) {
          const day = i * REVIEW, ready = day >= E
          if (mulberry32((seed + idx * 131 + i * 7919) >>> 0)() < seatChance(rank, failures, 0)) { open = true; openedAt = day }
          else if (ready) failures++
        }
        waits.push(Math.max(E, openedAt) - E)
      }
      const bound = (Math.ceil(E / REVIEW) * REVIEW - E) + g * REVIEW
      const row = { rank, route, mean: Math.round(mean(waits)), median: median(waits), p90: quantile(waits, 0.9), p99: quantile(waits, 0.99), max: Math.max(...waits), bound, noWait: pct(waits.filter(w => w === 0).length, waits.length) }
      rows.push(row)
      console.log(`${pad(rank, 8)}${pad(route, 11)}${rpad(row.mean, 6)}${rpad(row.median, 8)}${rpad(row.p90, 6)}${rpad(row.p99, 6)}${rpad(row.max, 6)}${rpad(bound, 7)}${rpad(row.noWait, 9)}`)
    }
  }
  results.seats = rows
  expect(rows.every(r => r.max <= r.bound), 'no seat wait ever exceeds its guaranteed bound', rows.map(r => `${r.rank}/${r.route} ${r.max}<=${r.bound}`).join(', '))
}

// ── 3. isolated rank stays ──────────────────────────────────────────────────
// Start a yardstick player AT a rank with a seat open, and see whether the class lets them through.
const STAY_PLAYERS = ['coin_flip', 'trend_half', 'trend_full']
function runStay(strategy, rank, seedNow, slot, offset, days) {
  let s = freshCareer(seedNow, slot)
  for (let i = 0; i < 40 + offset; i++) s = oneDay(s)
  // A player at VP has long since outgrown the book; elsewhere equity sits a little under it.
  const book = MAND.rankMandateFloor(rank, s).bookSize
  s = placeAtRank(s, rank, { seat: true, equity: rank === 'vp' ? Math.round(4 * book) : Math.max(50_000, Math.round(0.4 * book)) })
  const player = createPlayer(strategy, seedNow, deps)
  const start = s.dayIndex
  const reviews = []
  let last = 0, promoted = null
  for (let d = 0; d < days && promoted == null; d++) {
    s = player.step(s)
    s = oneDay(s)
    if (s.careerCohort.reviewsHeld > last) {
      const me = CC.rankedCohort(CC.liveCohort(s)).find(r => r.isPlayer)
      reviews.push({ inBand: me.position <= COHORT_PROMOTION[rank].topN && me.return > 0 })
      last = s.careerCohort.reviewsHeld
    }
    if (s.pendingPromotion) promoted = s.dayIndex - start
  }
  return { promoted, reviews }
}
function sectionStays() {
  const n = PLAN.stayClasses * PLAN.stayOffsets.length
  heading(`3. ONE RANK AT A TIME (${n} stays per cell: ${PLAN.stayClasses} NPC classes x ${PLAN.stayOffsets.length} market start days, up to ${PLAN.stayDays} days each)`)
  console.log('band = share of desk reviews the player finished inside the promotion band.  promoted = stays that ended in a promotion.')
  console.log(`${pad('rank', 10)}${STAY_PLAYERS.map(p => rpad(p, 32)).join('')}`)
  const rows = []
  for (const rank of LADDER) {
    const cells = {}
    for (const strat of STAY_PLAYERS) {
      const stays = []
      for (const off of PLAN.stayOffsets) for (let c = 0; c < PLAN.stayClasses; c++) {
        stays.push(runStay(strat, rank, SEED_BASE + c * 13_700_000_000 + off * 7, c + 1, off, rank === 'vp' ? Math.max(PLAN.stayDays, 1500) : PLAN.stayDays))
      }
      const rv = stays.flatMap(x => x.reviews), got = stays.filter(x => x.promoted != null)
      cells[strat] = { band: rv.length ? Math.round(100 * rv.filter(x => x.inBand).length / rv.length) : null, promoted: got.length, of: stays.length, medianDays: median(got.map(x => x.promoted)) }
    }
    rows.push({ rank, ...cells })
    console.log(`${pad(rank, 10)}${STAY_PLAYERS.map(p => { const c = cells[p]; return rpad(`${c.band ?? '-'}% band, ${c.promoted}/${c.of} promoted, ${c.medianDays ?? '-'}d`, 32) }).join('')}`)
  }
  results.stays = rows
  const flip = rows.map(r => r.coin_flip)
  expect(flip.every(c => c.promoted / c.of <= 0.5), 'a coin-flipper is promoted from no rank in more than half of stays', rows.map(r => `${r.rank} ${r.coin_flip.promoted}/${r.coin_flip.of}`).join(', '))
  expect(rows.slice(2).every(r => r.coin_flip.promoted === 0 || r.coin_flip.promoted / r.coin_flip.of <= 0.1), 'a coin-flipper essentially never gets through Junior and above')
}

// ── 4. whole careers ────────────────────────────────────────────────────────
function runCareer(strategy, seedNow, slot, offset, days) {
  let s = freshCareer(seedNow, slot)
  for (let i = 0; i < offset; i++) s = oneDay(s)
  s = placeAtRank(s, 'graduate')
  const player = createPlayer(strategy, seedNow, deps)
  const start = s.dayIndex
  const reached = { graduate: 0 }
  const reviews = []
  let last = 0
  for (let d = 0; d < days && s.rank !== 'partner'; d++) {
    s = player.step(s)
    s = oneDay(s)
    if (s.careerCohort.reviewsHeld > last) {
      const me = CC.rankedCohort(CC.liveCohort(s)).find(r => r.isPlayer)
      reviews.push({ rank: s.rank, inBand: me.position <= COHORT_PROMOTION[s.rank].topN && me.return > 0 })
      last = s.careerCohort.reviewsHeld
    }
    if (s.pendingPromotion) {
      const to = s.pendingPromotion.id
      s = confirm(s)
      reached[to] = s.dayIndex - start
      last = s.careerCohort.reviewsHeld
    }
  }
  return { finalRank: s.rank, reached, reviews, wealth: PNL.getPlayerEquity(s), trading: PNL.getTradingEquity(s) }
}
function sectionCareers() {
  const days = Math.round(PLAN.careerYears * 365)
  heading(`4. WHOLE CAREERS (${PLAN.careers} per player: NPC classes 1..${PLAN.careers}, market start days cycling ${START_OFFSETS.join('/')}, ${PLAN.careerYears} years each)`)
  const rows = []
  for (const strat of Object.keys(STRATEGIES)) {
    const careers = Array.from({ length: PLAN.careers }, (_, i) => runCareer(strat, SEED_BASE + i * 13_700_000_000, i + 1, START_OFFSETS[i % START_OFFSETS.length], days))
    const reachedBy = (rank) => careers.filter(c => c.reached[rank] != null || c.finalRank === rank).length
    const row = { strategy: strat, careers: careers.length, final: {}, reached: {}, medianDay: {}, band: {} }
    for (const c of careers) row.final[c.finalRank] = (row.final[c.finalRank] || 0) + 1
    for (const r of ALL_RANKS) {
      row.reached[r] = reachedBy(r)
      const d = careers.map(c => c.reached[r]).filter(x => x != null)
      row.medianDay[r] = r === 'graduate' ? 0 : median(d)
    }
    for (const r of LADDER) {
      const rv = careers.flatMap(c => c.reviews).filter(x => x.rank === r)
      row.band[r] = rv.length ? Math.round(100 * rv.filter(x => x.inBand).length / rv.length) : null
    }
    row.maxWealthVsTrading = Math.max(...careers.map(c => c.wealth - c.trading))
    rows.push(row)
  }
  console.log('careers that REACHED each rank (out of the total), and the median day they got there:')
  console.log(`${pad('player', 13)}${ALL_RANKS.slice(1).map(r => rpad(r.slice(0, 7), 13)).join('')}`)
  for (const r of rows) console.log(`${pad(r.strategy, 13)}${ALL_RANKS.slice(1).map(k => rpad(`${r.reached[k]}/${r.careers} @${r.medianDay[k] ?? '-'}`, 13)).join('')}`)
  console.log('\nshare of desk reviews finished inside the promotion band, by rank (skews high: a stay ends once enough in-band reviews are banked):')
  console.log(`${pad('player', 13)}${LADDER.map(k => rpad(k.slice(0, 7), 9)).join('')}`)
  for (const r of rows) console.log(`${pad(r.strategy, 13)}${LADDER.map(k => rpad(r.band[k] == null ? '-' : r.band[k] + '%', 9)).join('')}`)
  console.log('\nwhere each career ended:')
  for (const r of rows) console.log(`${pad(r.strategy, 13)}${Object.entries(r.final).map(([k, v]) => `${k} x${v}`).join('  ')}`)
  results.careers = rows
  const by = Object.fromEntries(rows.map(r => [r.strategy, r]))
  expect(by.idle.final.graduate === by.idle.careers, 'an idle player (bonuses collected) never leaves Graduate', JSON.stringify(by.idle.final))
  expect(!['senior', 'vp', 'partner'].some(k => (by.coin_flip.final[k] || 0) > 0), 'a coin-flipper never reaches Senior', JSON.stringify(by.coin_flip.final))
  expect((by.trend_full.reached.trader || 0) >= by.trend_full.careers / 2, 'a full-size trend follower reaches Trader in at least half of careers (the ladder is not closed)', `${by.trend_full.reached.trader}/${by.trend_full.careers}`)
  expect((by.trend_full.reached.partner || 0) / by.trend_full.careers <= 0.75, 'Partner is not automatic for the strongest yardstick', `${by.trend_full.reached.partner || 0}/${by.trend_full.careers}`)
  expect(rows.every(r => r.maxWealthVsTrading >= 0), 'bookkeeping: wealth never trails trading equity (bonuses sit outside performance)')
}

// ── run ─────────────────────────────────────────────────────────────────────
const t0 = Date.now()
console.log(`COMMODEX career balance harness  |  mode: ${MODE}  |  sections: ${only.join(', ')}`)
console.log('Deterministic: the same code gives the same numbers. Compare runs before and after a ladder change.')
if (only.includes('timing')) sectionTiming()
if (only.includes('seats')) sectionSeats()
if (only.includes('stays')) sectionStays()
if (only.includes('careers')) sectionCareers()

heading('EXPECTATIONS (guard-rails that should hold whatever the tuning; not unit tests)')
for (const e of expectations) console.log(`${e.ok ? 'OK   ' : 'WATCH'}  ${e.what}${e.detail ? `\n         ${e.detail}` : ''}`)
const watch = expectations.filter(e => !e.ok)
console.log(`\n${watch.length ? `${watch.length} expectation(s) need a look.` : 'All expectations hold.'}  (${Math.round((Date.now() - t0) / 1000)}s)`)

results.expectations = expectations
if (opt('json')) { fs.writeFileSync(opt('json'), JSON.stringify(results, null, 2)); console.log(`wrote ${opt('json')}`) }
await closeStore()
if (flag('strict') && watch.length) process.exit(1)
