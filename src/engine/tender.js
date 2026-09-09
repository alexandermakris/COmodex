// tender.js — the sealed-bid tender (M5): COMMODEX's first true commitment
// before the answer is known. A Rotterdam refiner asks for delivered
// barrels; the player builds a price from the components the game already
// makes real — the live flat price, the quoted freight, the port-cost guess
// — sets a margin, and seals the bid. Three rival houses price the same
// barrels off TRUE economics plus their own seeded appetite. Lowest
// delivered offer takes it.
//
// The lessons are consequences, never lectures:
//   overbid   → you lose, and the award shows the number that beat you
//   underbid  → you WIN — and the voyage settles thin or under water,
//               because winning cheap is how the winner's curse works
//
// A won tender becomes a real M4 cargo (tagged with the deal), so the
// commitment sails, queues, and settles like everything else physical.
// Deadlines ride the ONE stop system: brief and award days are notable,
// the closing day blocks Advance until the bid is priced or declined.
// Deterministic throughout (hashed rngs, no shared streams) — the golden
// master's economy never notices: an unanswered tender quietly lapses.

import { mulberry32 } from './prng.js'
import { peopleFor } from './people.js'
import { CARGO } from './cargo.js'

export const TENDER = {
  QTY_BBL: 700_000,
  PORT_COST_EST: 0.35,          // $/bbl — the ops guess for queue/port costs
  BID_WINDOW_DAYS: 3,           // brief → bids close
  AWARD_DAYS: 2,                // close → award
  FIRST_AFTER_SETTLE: 4,        // days after the first cargo settles
  CADENCE_DAYS: 28,             // days after an award before the next brief
  RIVALS: 3,
  RIVAL_MARGIN: [0.25, 1.1],    // $/bbl over true cost, per rival, seeded
}

function rngFor(seed, tenderId, purpose) {
  let h = seed >>> 0
  const s = `${tenderId}:${purpose}`
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0
  return mulberry32(h >>> 0)
}

// $/bbl to sail a barrel across, at today's quoted freight.
export function freightPerBbl(state) {
  const index = 100 + (state.world?.physical?.freightPremium || 0)
  return +(CARGO.FREIGHT_BASE_PER_BBL * index / 100).toFixed(2)
}

// The bid builder's own components — live public numbers, assembled in
// front of the player. Breakeven = what delivering a barrel really costs.
export function bidComponents(state) {
  const wti = state.prices?.CRUDE ?? 0
  const freight = freightPerBbl(state)
  return {
    wti: +wti.toFixed(2),
    freight,
    portEst: TENDER.PORT_COST_EST,
    breakeven: +(wti + freight + TENDER.PORT_COST_EST).toFixed(2),
  }
}

export function activeTender(state) {
  const t = state.tenders?.[state.tenders.length - 1]
  return t && !['awarded', 'lapsed'].includes(t.status) ? t : null
}

export function latestTender(state) {
  return state.tenders?.[state.tenders.length - 1] || null
}

function spawnTender(state, day) {
  const id = `tender-${(state.tenders?.length || 0) + 1}`
  const buyer = peopleFor(state).find(p => p.id === 'buyer')
  return {
    id,
    buyerName: buyer?.name || 'The refiner',
    qtyBbl: TENDER.QTY_BBL,
    destination: 'Rotterdam',
    status: 'open',                 // open → closed → awarded | lapsed
    briefDay: day,
    closeDay: day + TENDER.BID_WINDOW_DAYS,
    awardDay: day + TENDER.BID_WINDOW_DAYS + TENDER.AWARD_DAYS,
    playerBid: null, declined: false,
    outcome: null,                  // { won, winnerBid, playerBid, trueCost, margin }
    events: [{ day, mail: true,
      text: `${buyer?.name || 'Rotterdam procurement'} has opened a sealed tender: ${(TENDER.QTY_BBL / 1000).toFixed(0)}k bbl WTI delivered CIF Rotterdam. Bids close in ${TENDER.BID_WINDOW_DAYS} days — lowest delivered offer takes it. The desk wants you to price it; your mentor countersigns.`,
    }],
  }
}

// The day's tender life. Pure; returns { tenders, relDeltas }.
export function stepTenderPhase(state, day) {
  const tenders = state.tenders || []
  const last = tenders[tenders.length - 1]

  // A fresh brief: the first lands after your first cargo settles (the desk
  // has seen you shepherd one), then on a steady cadence.
  const lastCargo = (state.cargoes || [])[state.cargoes?.length - 1]
  const due = !last
    ? lastCargo?.status === 'settled' && day >= lastCargo.settledDay + TENDER.FIRST_AFTER_SETTLE
    : ['awarded', 'lapsed'].includes(last.status) && day >= (last.awardDay || last.closeDay) + TENDER.CADENCE_DAYS
  if (due) {
    return { tenders: [...tenders, spawnTender({ ...state, tenders }, day)].slice(-6), relDeltas: null }
  }
  if (!last || ['awarded', 'lapsed'].includes(last.status)) return { tenders, relDeltas: null }

  let t = last
  let relDeltas = null

  // Bids close: an unpriced, undeclined tender lapses quietly (the desk
  // passed) — the reducer path for a submitted bid moves it to 'closed'.
  if (t.status === 'open' && day > t.closeDay) {
    t = { ...t,
      status: t.playerBid != null ? 'closed' : 'lapsed',
      events: [...t.events, { day, mail: t.playerBid == null,
        text: t.playerBid != null
          ? 'Bids are in. Award expected in two days.'
          : `The tender closed without a number from the desk. ${t.buyerName} placed the barrels elsewhere.` }] }
  }
  if (t.status === 'open' && day === t.closeDay && t.playerBid != null) {
    t = { ...t, status: 'closed',
      events: [...t.events, { day, text: 'Bids are in. Award expected in two days.' }] }
  }

  // Award: rivals price off TRUE economics + seeded appetite.
  if (t.status === 'closed' && day >= t.awardDay) {
    const comp = bidComponents(state)
    const rng = rngFor(state.seed, t.id, 'rivals')
    const [lo, hi] = TENDER.RIVAL_MARGIN
    const rivalBids = Array.from({ length: TENDER.RIVALS },
      () => +(comp.breakeven + lo + rng() * (hi - lo)).toFixed(2))
    const bestRival = Math.min(...rivalBids)
    const won = t.playerBid != null && t.playerBid < bestRival
    const winnerBid = won ? t.playerBid : bestRival
    const margin = won ? +(t.playerBid - comp.breakeven).toFixed(2) : null
    t = { ...t,
      status: 'awarded',
      outcome: { won, winnerBid, playerBid: t.playerBid, bestRival,
        trueCost: comp.breakeven, margin },
      events: [...t.events, { day, mail: true,
        text: won
          ? `AWARDED. Your ${t.playerBid.toFixed(2)}/bbl took it — next offer was ${bestRival.toFixed(2)}. Locked margin ${margin >= 0 ? '+' : ''}${margin.toFixed(2)}/bbl over today's cost — now the voyage has to keep it.`
          : `Lost. ${t.buyerName} awarded at ${bestRival.toFixed(2)}/bbl against your ${t.playerBid?.toFixed(2)}/bbl — beaten by ${(t.playerBid - bestRival).toFixed(2)}. The low delivered offer takes it; yours carried too much margin.` }] }
    relDeltas = won ? { buyer: 1, mentor: 1 } : null
  }

  if (t === last) return { tenders, relDeltas: null }
  return { tenders: [...tenders.slice(0, -1), t], relDeltas }
}

// A won tender waiting for its vessel (consumed by the cargo phase).
export function wonTenderAwaitingCargo(state) {
  const t = latestTender(state)
  if (!t || t.status !== 'awarded' || !t.outcome?.won || t.cargoId) return null
  return t
}

// classifyDay's tender contribution: brief and award days are notable; the
// closing day blocks Advance until the bid is priced or declined.
export function tenderReasons(state) {
  const t = latestTender(state)
  if (!t) return { action: [], notable: [] }
  const day = state.dayIndex
  const action = []
  const notable = []
  if (t.status === 'open' && day === t.closeDay && t.playerBid == null && !t.declined) {
    action.push({
      kind: 'tender-close', route: 'tender', cta: 'PRICE THE BID →',
      label: `${t.buyerName}'s tender closes today`,
      body: `${(t.qtyBbl / 1000).toFixed(0)}k bbl delivered Rotterdam, sealed bids, lowest offer wins. Price it or pass — but the desk expects a decision, not silence.`,
    })
  } else {
    // Hardening: only the brief (a deadline opens) and the award (the
    // consequence) interrupt. A lapse is the player's own silence — it
    // writes home through the inbox, nothing more.
    const today = t.events[t.events.length - 1]
    const briefToday = t.status === 'open' && t.briefDay === day
    const awardToday = t.status === 'awarded' && today?.day === day
    if (briefToday || awardToday) {
      notable.push({ kind: 'tender', route: 'tender', commodityId: 'CRUDE',
        label: awardToday
          ? (t.outcome?.won ? 'Tender awarded — the barrels are yours' : 'Tender lost')
          : `Sealed tender — ${t.buyerName}`,
        hint: today?.text })
    }
  }
  return { action, notable }
}
