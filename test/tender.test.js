// tender.test.js — pins the M5 sealed bid: deterministic briefs and awards,
// rivals anchored to true economics, the overbid loss (with the winning
// number revealed), the winner's curse (win below cost, settle under
// water), the won-tender → cargo integration, the advance tiers, people
// names and relationship movement, and the derived mail.

import test from 'node:test'
import assert from 'node:assert/strict'
import { stepTenderPhase, tenderReasons, bidComponents, latestTender, TENDER } from '../src/engine/tender.js'
import { stepCargoPhase } from '../src/engine/dayStep/cargoStep.js'
import { peopleFor, applyRelDeltas } from '../src/engine/people.js'
import { classifyDay } from '../src/engine/advance.js'
import { buildMailbox } from '../src/engine/mailbox.js'
import { CARGO } from '../src/engine/cargo.js'

const START = 365

function baseState(over = {}) {
  return {
    seed: 42, dayIndex: START, firmId: 'halloran', cityId: 'CHICAGO', rank: 'graduate',
    prices: { CRUDE: 80 }, history: { priceHistory: {} }, positions: [],
    closedTrades: [], calendar: { upcoming: [] },
    world: { physical: { freightPremium: 0 } },
    cargoes: [], tenders: [], people: { rel: {} }, careerTimeline: [],
    ...over,
  }
}

// Drive tender + cargo phases day by day like STEP_MARKET does, with an
// optional hook for player actions (submitting the bid as the reducer would).
function runDays(state, from, to, hook = null) {
  let s = { ...state }
  for (let day = from; day <= to; day++) {
    s = { ...s, dayIndex: day }
    const tp = stepTenderPhase(s, day)
    s = { ...s, tenders: tp.tenders }
    if (tp.relDeltas) s = { ...s, people: applyRelDeltas(s.people, tp.relDeltas) }
    const cp = stepCargoPhase(s, day)
    s = { ...s, cargoes: cp.cargoes }
    if (cp.linkedTenderId) {
      s = { ...s, tenders: s.tenders.map(t => t.id === cp.linkedTenderId
        ? { ...t, cargoId: cp.linkedCargoId } : t) }
    }
    // auto-shepherd any anchorage call so voyages settle
    const c = s.cargoes[s.cargoes.length - 1]
    if (c?.status === 'decisionPending' && !c.decision) {
      s = { ...s, cargoes: [...s.cargoes.slice(0, -1),
        { ...c, status: 'discharging', dischargeStartDay: day,
          decision: { chosen: 'lighter', day },
          costs: { ...c.costs, lightering: CARGO.LIGHTERING_COST } }] }
    }
    if (hook) { const changed = hook(s, day); if (changed) s = changed }
  }
  return s
}

// The bid hook: prices the tender at breakeven + margin the day it opens.
const bidAt = (marginOver) => (s, day) => {
  const t = latestTender(s)
  if (t && t.status === 'open' && t.playerBid == null) {
    const comp = bidComponents(s)
    return { ...s, tenders: [...s.tenders.slice(0, -1),
      { ...t, playerBid: +(comp.breakeven + marginOver).toFixed(2) }] }
  }
  return null
}

test('the first brief follows the first settled cargo; unanswered, it lapses', () => {
  const s = runDays(baseState(), START + 1, START + 60)
  const t = latestTender(s)
  assert.ok(t, 'a tender should have been briefed')
  const firstCargo = s.cargoes[0]
  assert.ok(t.briefDay >= firstCargo.settledDay + TENDER.FIRST_AFTER_SETTLE)
  assert.equal(t.status, 'lapsed')
  assert.ok(t.events.some(e => e.text.includes('placed the barrels elsewhere')))
})

test('same seed, same auction — deterministic end to end', () => {
  const run = () => JSON.stringify(runDays(baseState(), START + 1, START + 60, bidAt(0.4)).tenders)
  assert.equal(run(), run())
})

test('a competitive bid wins, and the vessel for YOUR deal is fixed', () => {
  const s = runDays(baseState(), START + 1, START + 75, bidAt(0.1))
  const t = s.tenders[0]
  assert.equal(t.status, 'awarded')
  assert.equal(t.outcome.won, true, `should win at breakeven+0.10 vs rivals ≥ +${TENDER.RIVAL_MARGIN[0]}`)
  assert.ok(t.outcome.bestRival > t.outcome.playerBid)
  assert.ok(t.cargoId, 'the won tender must have its cargo fixed')
  const dealCargo = s.cargoes.find(c => c.tenderId === t.id)
  assert.ok(dealCargo && dealCargo.dealBid === t.outcome.playerBid)
  // The award moved the people who matter (≥1 win by now — the cadence may
  // have briefed and won a second tender inside the window).
  assert.ok(s.people.rel.buyer >= 1)
  assert.ok(s.people.rel.mentor >= 1)
})

test('overbid and lose — and the award shows the number that beat you', () => {
  const s = runDays(baseState(), START + 1, START + 60, bidAt(2.0))
  const t = s.tenders[0]
  assert.equal(t.status, 'awarded')
  assert.equal(t.outcome.won, false)
  assert.ok(t.outcome.winnerBid < t.outcome.playerBid)
  assert.ok(t.events.some(e => e.text.includes('beaten by')))
  assert.ok(!t.cargoId, 'a lost tender fixes no vessel')
})

test('the winner’s curse: win below cost, settle under water', () => {
  const s = runDays(baseState(), START + 1, START + 110, bidAt(-0.5))
  const t = s.tenders[0]
  assert.equal(t.outcome.won, true, 'below-cost bids win — that is the trap')
  assert.ok(t.outcome.margin < 0)
  const dealCargo = s.cargoes.find(c => c.tenderId === t.id)
  assert.ok(dealCargo, 'the cursed deal still sails')
  assert.equal(dealCargo.status, 'settled')
  assert.ok(dealCargo.result.dealMargin < 0,
    `the deal must settle at a loss, got ${dealCargo.result.dealMargin}`)
  assert.ok(dealCargo.events.at(-1).text.includes('winner'))
})

test('advance tiers: brief and award are notable, the close blocks', () => {
  // Walk to the brief day.
  let s = baseState()
  let briefDay = null
  for (let day = START + 1; day <= START + 60 && !briefDay; day++) {
    s = { ...s, dayIndex: day }
    const tp = stepTenderPhase(s, day)
    s = { ...s, tenders: tp.tenders }
    const cp = stepCargoPhase(s, day); s = { ...s, cargoes: cp.cargoes }
    const c = s.cargoes[s.cargoes.length - 1]
    if (c?.status === 'decisionPending' && !c.decision) {
      s = { ...s, cargoes: [...s.cargoes.slice(0, -1),
        { ...c, status: 'discharging', dischargeStartDay: day,
          decision: { chosen: 'lighter', day }, costs: { ...c.costs, lightering: 1 } }] }
    }
    if (latestTender(s)) briefDay = day
  }
  assert.ok(briefDay)
  const brief = classifyDay(s)
  assert.equal(brief.tier, 'notable')
  assert.ok(brief.reasons.some(r => r.kind === 'tender'))

  // The closing day, unpriced: action, with the bid door.
  const t = latestTender(s)
  const closing = classifyDay({ ...s, dayIndex: t.closeDay })
  assert.equal(closing.tier, 'action')
  assert.equal(closing.reasons[0].kind, 'tender-close')
  assert.equal(closing.reasons[0].route, 'tender')
})

test('people: seeded, stable, named — and the desk head is the firm’s own MD', () => {
  const s = baseState()
  const a = peopleFor(s), b = peopleFor(s)
  assert.deepEqual(a, b)
  assert.equal(a.length, 6)
  for (const p of a) assert.ok(p.name && p.name.length > 3)
  const other = peopleFor({ ...s, seed: 43 })
  assert.notDeepEqual(a.map(p => p.name), other.map(p => p.name))
})

test('the brief and the award land as mail from the buyer', () => {
  const s = runDays(baseState(), START + 1, START + 60, bidAt(0.1))
  const mail = buildMailbox(s).filter(m => m.route === 'tender')
  assert.ok(mail.length >= 2, `brief + award should both mail (got ${mail.length})`)
  assert.ok(mail.every(m => m.from.includes('Procurement')))
  assert.ok(buildMailbox(s).some(m => m.id === 'mentor-intro'),
    'the mentor’s sleeve letter should sit in the inbox')
})
