// physicalStep.js — steps the physical world BEFORE the price phase, so the
// day's variable levels reflect physical truth when prices move (M2: price
// emerges from the world; the chain writes variables, the existing
// variable → coefficient stack prices them).
//
// Pure like its sibling phases: takes today's state, returns the stepped
// world plus the varPatch stepMarket applies after its variable walk.
// Defensive on saves without a world — returns null and the day steps
// exactly as it did before the physical layer existed.
//
// Own rng stream: seed + day*29 (prices use *17, App events *71) so no
// existing stream shifts and determinism survives.

import { stepOilChain, deriveVarPatch } from '../physical/oilChain.js'
import { mulberry32 } from '../prng.js'

export function stepPhysicalPhase(state) {
  const chain = state.world?.physical
  if (!chain) return null
  const rng = mulberry32((state.seed + state.dayIndex * 29) >>> 0)
  const next = stepOilChain(chain, {
    day: state.dayIndex + 1,
    opec: state.variables?.opec,
  }, rng)
  return {
    world: { ...state.world, physical: next },
    varPatch: deriveVarPatch(chain, next),
  }
}
