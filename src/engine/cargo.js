// cargo.js — the persistent physical obligation (M4). A crude cargo lives
// for weeks: nominated → berth → loaded → the Atlantic → arrival → discharge
// → outturn → settled. The world keeps moving while it sails, and the chain
// it rides on is the real one (freight from the M2 freight index, the same
// Atlantic transit the chain's own exports take).
//
// Authority (locked): the graduate SHEPHERDS the firm's cargo — delegated
// ops work, not origination. Its economics live on the firm's book, so the
// player's cash/equity are untouched; the consequence is career-shaped
// (voyage result vs budget → the MD's opinion, the timeline, the record).
// The ONE decision the desk delegates is the arrival call — and it blocks
// Advance until made, through classifyDay's action tier, never a new
// interruption system.
//
// The teaching beats emerge, never lecture:
//   demurrage   the vessel waits at anchor and the counter visibly runs
//   laytime     the berth window is a contract term, not a suggestion
//   basis       the cargo's value drifts while the desk's hedge offsets it
//   outturn     what you load is not exactly what you discharge
//
// Deterministic: every roll comes from a hashed rng keyed by (seed, cargo,
// purpose) — no shared streams touched, so the golden master stays green.

import { mulberry32, clamp } from './prng.js'
import { NAME_PREFIXES, NAME_SUFFIXES } from '../data/ports.js'

export const CARGO = {
  QTY_BBL: 700_000,
  DEMURRAGE_PER_DAY: 28_000,
  LIGHTERING_COST: 350_000,
  DISCOUNT_PER_BBL: 0.55,
  FREIGHT_BASE_PER_BBL: 1.45,     // × freightIndex/100 at fixing
  CONTINGENCY: 60_000,            // ops budget headroom over freight
  LAYCAN_OFFSET: 3,               // laycan opens N days after nomination
  LAYCAN_DAYS: 2,
  LOADING_DAYS: 2,
  TRANSIT_DAYS: 14,               // matches the chain's Atlantic voyage
  DISCHARGE_DAYS: 2,
  QUEUE_EST: [4, 9],              // what the port agent will tell you
  DECISION_GRACE_DAYS: 5,         // then Ops makes the call without you
  NEXT_CARGO_GAP: 12,             // days after settle before the next one
}

function rngFor(seed, cargoId, purpose, day = 0) {
  let h = (seed >>> 0) ^ (day * 2654435761 >>> 0)
  const s = `${cargoId}:${purpose}`
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0
  return mulberry32(h >>> 0)
}

export function vesselName(seed, cargoId) {
  const r = rngFor(seed, cargoId, 'name')
  return `MV ${NAME_PREFIXES[Math.floor(r() * NAME_PREFIXES.length)]} ${NAME_SUFFIXES[Math.floor(r() * NAME_SUFFIXES.length)]}`
}

// `tender` (optional): a won sealed bid — the cargo carries the deal, and
// settle() reports the margin the bid actually kept after the voyage.
export function assignCargo(state, day, tender = null) {
  const id = `cargo-${(state.cargoes?.length || 0) + 1}`
  const freightIndex = Math.round(100 + (state.world?.physical?.freightPremium || 0))
  const freightPerBbl = CARGO.FREIGHT_BASE_PER_BBL * freightIndex / 100
  const freightCost = Math.round(freightPerBbl * CARGO.QTY_BBL)
  return {
    id,
    tenderId: tender?.id || null,
    dealBid: tender?.outcome?.playerBid ?? null,
    buyerName: tender?.buyerName || null,
    vessel: vesselName(state.seed, id),
    commodity: 'CRUDE',
    qtyBbl: CARGO.QTY_BBL,
    origin: 'US Gulf', destination: 'Rotterdam',
    status: 'assigned',
    assignedDay: day,
    laycanStart: day + CARGO.LAYCAN_OFFSET,
    laycanEnd: day + CARGO.LAYCAN_OFFSET + CARGO.LAYCAN_DAYS,
    berthDay: null, sailedDay: null, etaDay: null, arrivedDay: null,
    dischargeStartDay: null, settledDay: null,
    loadedPrice: null,
    freightIndex, freightCost,
    budget: freightCost + CARGO.CONTINGENCY,
    queueEstimate: null, queueActual: null,
    demurrageDays: 0,
    decision: null,
    costs: { demurrage: 0, lightering: 0, discount: 0 },
    outturnDeltaBbl: null,
    result: null,
    events: [{ day, mail: true,
      text: tender
        ? `${vesselName(state.seed, id)} fixed for YOUR deal — the ${(CARGO.QTY_BBL / 1000).toFixed(0)}k bbl you sold ${tender.buyerName} at ${tender.outcome.playerBid.toFixed(2)}/bbl delivered. Laycan opens in ${CARGO.LAYCAN_OFFSET} days. The voyage now decides what your bid is worth.`
        : `${vesselName(state.seed, id)} nominated — ${(CARGO.QTY_BBL / 1000).toFixed(0)}k bbl WTI, US Gulf → Rotterdam. Laycan opens in ${CARGO.LAYCAN_OFFSET} days.` }],
  }
}

export function activeCargo(state) {
  const c = state.cargoes?.[state.cargoes.length - 1]
  return c && c.status !== 'settled' ? c : null
}

// One day of cargo life. Pure: returns the new cargo (or the same object if
// nothing changed today), pushing voyage-log events as beats land.
export function stepCargo(cargo, state, day) {
  let c = cargo
  const push = (text, mail = false) =>
    { c = { ...c, events: [...c.events, { day, text, mail }] } }

  if (c.status === 'assigned' && day >= c.laycanStart) {
    const queue = Math.floor(rngFor(state.seed, c.id, 'berth')() * 3) // 0-2 days
    const berthDay = c.laycanStart + queue
    if (day >= berthDay) {
      c = { ...c, status: 'loading', berthDay: day }
      push(day > c.laycanEnd
        ? `On the berth — ${day - c.laycanEnd} day${day - c.laycanEnd === 1 ? '' : 's'} past the laycan. The terminal noticed.`
        : 'On the berth at the US Gulf terminal. Loading begins.')
    }
  }
  if (c.status === 'loading' && c.berthDay != null && day >= c.berthDay + CARGO.LOADING_DAYS) {
    const weather = Math.floor(rngFor(state.seed, c.id, 'weather')() * 3) // 0-2 days
    c = { ...c, status: 'atSea', sailedDay: day,
      etaDay: day + CARGO.TRANSIT_DAYS + weather,
      loadedPrice: state.prices?.CRUDE ?? null }
    push(`Loaded and sailed — ${(c.qtyBbl / 1000).toFixed(0)}k bbl on the water, Rotterdam ETA ${CARGO.TRANSIT_DAYS + weather} days.${weather ? ' Weather routing adds time.' : ''}`, true)
  }
  if (c.status === 'atSea' && c.etaDay != null && day >= c.etaDay) {
    const r = rngFor(state.seed, c.id, 'queue')
    const [lo, hi] = CARGO.QUEUE_EST
    const est = [lo, hi]
    const actual = lo + Math.floor(r() * (hi - lo + 1))
    c = { ...c, status: 'decisionPending', arrivedDay: day, queueEstimate: est, queueActual: actual }
    push(`At the Rotterdam anchorage — the berth queue is ${est[0]}–${est[1]} days by the port agent's guess. Demurrage runs at $${(CARGO.DEMURRAGE_PER_DAY / 1000).toFixed(0)}k/day. Ops has delegated the call to you.`, true)
  }
  if (c.status === 'decisionPending') {
    // Demurrage runs while the call sits unmade…
    if (day > c.arrivedDay) {
      c = { ...c, demurrageDays: c.demurrageDays + 1,
        costs: { ...c.costs, demurrage: c.costs.demurrage + CARGO.DEMURRAGE_PER_DAY } }
    }
    // …and Ops only waits so long for a graduate to answer.
    if (day >= c.arrivedDay + CARGO.DECISION_GRACE_DAYS) {
      c = decideCargo(c, 'wait', day, true)
    }
  }
  if (c.status === 'awaitingBerth') {
    if (day > c.arrivedDay) {
      c = { ...c, demurrageDays: c.demurrageDays + 1,
        costs: { ...c.costs, demurrage: c.costs.demurrage + CARGO.DEMURRAGE_PER_DAY } }
    }
    if (day >= c.arrivedDay + c.queueActual) {
      c = { ...c, status: 'discharging', dischargeStartDay: day }
      push(`On the berth at Rotterdam after ${c.queueActual} days at anchor. Discharge begins.`)
    }
  }
  if (c.status === 'discharging' && day >= c.dischargeStartDay + CARGO.DISCHARGE_DAYS) {
    c = settle(c, state, day)
  }
  return c
}

function settle(cargo, state, day) {
  const r = rngFor(state.seed, cargo.id, 'outturn')
  const outturnDeltaBbl = Math.round((r() - 0.55) * 0.0024 * cargo.qtyBbl) // skews to small losses
  const outturnValue = Math.round(outturnDeltaBbl * (state.prices?.CRUDE ?? cargo.loadedPrice ?? 80))
  // Outturn is reported on its own line — the budget verdict is about the
  // costs the shepherd could influence.
  const totalCost = cargo.freightCost + cargo.costs.demurrage
    + cargo.costs.lightering + cargo.costs.discount
  const vsBudget = totalCost - cargo.budget
  const note = vsBudget <= 0
    ? 'Inside the ops budget. The desk noticed the clean voyage.'
    : vsBudget <= 100_000
    ? 'Over budget, survivably. The desk has seen worse.'
    : 'Well over budget. Expect a word from the desk head.'
  // A tender cargo settles into a DEAL margin: what the sealed bid kept
  // after the barrels were bought, sailed, queued and outturned.
  let dealMargin = null
  if (cargo.dealBid != null && cargo.loadedPrice != null) {
    dealMargin = Math.round((cargo.dealBid - cargo.loadedPrice) * cargo.qtyBbl
      - totalCost + outturnValue)
  }
  const c = {
    ...cargo, status: 'settled', settledDay: day, outturnDeltaBbl,
    result: { totalCost, vsBudget, outturnValue, dealMargin, note },
  }
  return { ...c, events: [...c.events, {
    day, mail: true,
    text: dealMargin != null
      ? `Outturn complete: ${outturnDeltaBbl >= 0 ? '+' : ''}${outturnDeltaBbl.toLocaleString('en-US')} bbl. YOUR deal closed at ${dealMargin >= 0 ? '+' : '−'}$${Math.round(Math.abs(dealMargin) / 1000)}k — the ${cargo.dealBid.toFixed(2)}/bbl bid against every dollar the voyage cost. ${dealMargin >= 0 ? 'The desk noticed.' : 'Winning cheap is how the winner’s curse works — the desk noticed that too.'}`
      : `Outturn complete: ${outturnDeltaBbl >= 0 ? '+' : ''}${outturnDeltaBbl.toLocaleString('en-US')} bbl vs bill of lading. Voyage cost $${Math.round(totalCost / 1000)}k against a $${Math.round(cargo.budget / 1000)}k budget — ${vsBudget <= 0 ? 'inside' : `$${Math.round(vsBudget / 1000)}k over`}. ${note}`,
  }] }
}

// The delegated call at the anchorage. Three real options, priced from the
// voyage's own numbers — the consequences are economics, not flavor.
export function decisionOptions(cargo) {
  const [lo, hi] = cargo.queueEstimate || CARGO.QUEUE_EST
  return [
    { id: 'wait', label: 'WAIT IT OUT',
      cost: `$${Math.round(lo * CARGO.DEMURRAGE_PER_DAY / 1000)}k–$${Math.round(hi * CARGO.DEMURRAGE_PER_DAY / 1000)}k demurrage`,
      body: `Hold at anchor for the berth. The agent guesses ${lo}–${hi} days; the meter runs at $${(CARGO.DEMURRAGE_PER_DAY / 1000).toFixed(0)}k a day and nobody refunds a short queue.` },
    { id: 'lighter', label: 'LIGHTER OFFSHORE',
      cost: `$${Math.round(CARGO.LIGHTERING_COST / 1000)}k, fixed`,
      body: 'Ship-to-ship transfer at anchor — certain cost, no queue, discharge starts tomorrow. The expensive way to stop the clock.' },
    { id: 'discount', label: 'SELL AT ANCHOR',
      cost: `$${Math.round(CARGO.DISCOUNT_PER_BBL * cargo.qtyBbl / 1000)}k discount`,
      body: `A prompt buyer takes the cargo where it floats at ${CARGO.DISCOUNT_PER_BBL.toFixed(2)}/bbl under the delivered price. Done today, and the risk is theirs.` },
  ]
}

export function decideCargo(cargo, choice, day, byOps = false) {
  if (cargo.status !== 'decisionPending') return cargo
  const stamp = byOps
    ? 'Ops made the call without you — the desk waited as long as it could: '
    : 'Your call: '
  let c = { ...cargo, decision: { chosen: choice, day, byOps } }
  if (choice === 'wait') {
    c = { ...c, status: 'awaitingBerth',
      events: [...c.events, { day, mail: byOps,
        text: `${stamp}wait for the berth. Demurrage runs until the queue clears.` }] }
  } else if (choice === 'lighter') {
    c = { ...c, status: 'discharging', dischargeStartDay: day,
      costs: { ...c.costs, lightering: CARGO.LIGHTERING_COST },
      events: [...c.events, { day,
        text: `${stamp}lighter offshore at $${Math.round(CARGO.LIGHTERING_COST / 1000)}k. The clock stops.` }] }
  } else if (choice === 'discount') {
    const discount = Math.round(CARGO.DISCOUNT_PER_BBL * cargo.qtyBbl)
    c = { ...c, status: 'discharging', dischargeStartDay: day,
      costs: { ...c.costs, discount },
      events: [...c.events, { day,
        text: `${stamp}sell at anchor, $${Math.round(discount / 1000)}k under delivered. Clean exit, expensive certainty.` }] }
  }
  return c
}

// classifyDay's cargo contribution — hardening rule: STATE CHANGE ≠ PLAYER
// INTERRUPTION. An uneventful voyage interrupts exactly twice: the
// delegated call at the anchorage ('action' — a real decision with money on
// the clock) and the settle ('notable' — the consequence, where the lesson
// lands). Nomination, berthing and sailing are state changes: they write
// home through the inbox and the world keeps moving.
export function cargoReasons(state) {
  const c = state.cargoes?.[state.cargoes.length - 1]
  if (!c) return { action: [], notable: [] }
  const action = []
  const notable = []
  if (c.status === 'decisionPending') {
    action.push({
      kind: 'cargo-decision', route: 'cargo', cta: 'GO TO THE SHIP →',
      label: `${c.vessel} — the call is yours`,
      body: `Your cargo is at the Rotterdam anchorage with a ${c.queueEstimate?.[0]}–${c.queueEstimate?.[1]} day berth queue. Demurrage is running. Wait, lighter, or sell — Ops delegated it to you.`,
    })
  } else if (c.status === 'settled' && c.settledDay === state.dayIndex) {
    notable.push({ kind: 'cargo', route: 'cargo', commodityId: 'CRUDE',
      label: `${c.vessel} — voyage settled`,
      hint: c.events[c.events.length - 1]?.text })
  }
  return { action, notable }
}

// The voyage as the cargo page draws it.
export function cargoMilestones(c) {
  return [
    { label: 'NOMINATED', day: c.assignedDay, done: true },
    { label: 'ON THE BERTH', day: c.berthDay, done: c.berthDay != null },
    { label: 'LOADED · SAILED', day: c.sailedDay, done: c.sailedDay != null },
    { label: 'THE ATLANTIC', day: c.sailedDay, done: c.sailedDay != null, span: true },
    { label: 'ROTTERDAM ANCHORAGE', day: c.arrivedDay, done: c.arrivedDay != null },
    { label: 'DISCHARGE', day: c.dischargeStartDay, done: c.dischargeStartDay != null },
    { label: 'OUTTURN · SETTLED', day: c.settledDay, done: c.settledDay != null },
  ]
}
