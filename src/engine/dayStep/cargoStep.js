// cargoStep.js — the cargo's day inside STEP_MARKET (M4). Pure like its
// sibling phases: advances the active cargo one day, hands out the first
// nomination a few days into a career, and keeps the obligation cadence
// alive (a fresh cargo lands some days after the last one settles).
//
// No shared rng streams, no journal/cash/stats writes — the cargo's
// consequences are career-shaped (mail, timeline, the MD's opinion), so the
// golden master's pinned economy never notices it.

import { assignCargo, stepCargo, CARGO } from '../cargo.js'
import { wonTenderAwaitingCargo } from '../tender.js'

const FIRST_CARGO_DELAY = 5 // days into the career before Ops trusts you with one

export function stepCargoPhase(state, day) {
  const cargoes = state.cargoes || []
  const last = cargoes[cargoes.length - 1]

  // A WON tender outranks routine work: the vessel for your own deal is
  // fixed the moment the desk is free to carry it (M5 → M4 integration).
  const wonTender = (!last || last.status === 'settled') ? wonTenderAwaitingCargo(state) : null
  if (wonTender) {
    const cargo = assignCargo({ ...state, cargoes }, day, wonTender)
    return { cargoes: [...cargoes, cargo].slice(-6), linkedTenderId: wonTender.id, linkedCargoId: cargo.id }
  }

  // A routine nomination: the first a few days in, then one after each settle.
  const due = !last
    ? day >= 365 + FIRST_CARGO_DELAY
    : last.status === 'settled' && day >= last.settledDay + CARGO.NEXT_CARGO_GAP
  if (due) {
    return { cargoes: [...cargoes, assignCargo({ ...state, cargoes }, day)].slice(-6) }
  }

  if (!last || last.status === 'settled') return { cargoes }
  const stepped = stepCargo(last, state, day)
  if (stepped === last) return { cargoes }
  return { cargoes: [...cargoes.slice(0, -1), stepped] }
}
