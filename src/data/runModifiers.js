// Roguelite optional run modifiers — opt-in difficulty knobs that boost final
// run score. Each modifier exposes a `gameplayHook` string that reducers /
// engines can match on to apply the rule.
//
// Active modifier IDs live in state.runState.modifierIds.
// Helpers below: isModifierActive(state, id), totalScoreMultiplier(ids).
// Engine-facing helpers (preferred for reducers): src/engine/roguelite.js.
//
// Wiring status (see src/state/store.jsx):
//   WIRED     bear_market      — STEP_MARKET applies -0.25% price drift/step
//   WIRED     fast_markets     — STEP_MARKET amplifies each step's move 2x
//   WIRED     iron_stomach     — OPEN_POSITION strips stopLoss; the SL/TP
//                                auto-close loop ignores stops for the run
//   WIRED     tight_book       — 0.5x book via bookSizeMultiplier() at new
//                                career, PROMOTE and CHANGE_FIRM
//   PARTIAL   compliance_watch — only insider-offer acceptance ends the run;
//                                other compliance flags don't yet
//   NOT WIRED solo_desk        — colleague events still fire

export const RUN_MODIFIERS = [
  {
    id: 'bear_market',
    name: 'Bear Market',
    emoji: '🐻',
    description: 'Markets trend down all run. A negative drift is applied to prices each step.',
    scoreMultiplier: 1.20,
    gameplayHook: 'price_drift_negative'
  },
  {
    id: 'compliance_watch',
    name: 'Compliance Watch',
    emoji: '👁️',
    description: 'Zero tolerance. The first compliance flag of the run ends your career.',
    scoreMultiplier: 1.40,
    gameplayHook: 'compliance_zero_tolerance'
  },
  {
    id: 'solo_desk',
    name: 'Solo Desk',
    emoji: '🏝️',
    description: 'No career events from colleagues. You sit alone. No tips, no banter, no help.',
    scoreMultiplier: 1.25,
    gameplayHook: 'no_colleague_events'
  },
  {
    // WIRED — bookSizeMultiplier() in engine/roguelite.js, applied wherever
    // bookSize is derived from rank (newCareer, PROMOTE, CHANGE_FIRM).
    id: 'tight_book',
    name: 'Tight Book',
    emoji: '🔒',
    description: 'Half book size at every rank. Less rope at every level.',
    scoreMultiplier: 1.30,
    gameplayHook: 'half_book_size'
  },
  {
    id: 'fast_markets',
    name: 'Fast Markets',
    emoji: '⚡',
    description: '2x normal volatility on every commodity. Whip city.',
    scoreMultiplier: 1.35,
    gameplayHook: 'double_volatility'
  },
  {
    // WIRED — OPEN_POSITION strips stopLoss on open; STEP_MARKET's SL/TP
    // auto-close loop ignores stop-losses while the run is active.
    id: 'iron_stomach',
    name: 'Iron Stomach',
    emoji: '💀',
    description: 'Stop-losses are disabled. Every position rides until you close it.',
    scoreMultiplier: 1.50,
    gameplayHook: 'no_stop_loss'
  }
]

export function getModifier(id) {
  return RUN_MODIFIERS.find(m => m.id === id)
}

export function isModifierActive(state, hookOrId) {
  const ids = state?.runState?.modifierIds || []
  if (!ids.length) return false
  if (ids.includes(hookOrId)) return true
  const m = RUN_MODIFIERS.find(x => x.gameplayHook === hookOrId)
  return !!(m && ids.includes(m.id))
}

export function totalScoreMultiplier(ids = []) {
  if (!ids.length) return 1.0
  return ids.reduce((acc, id) => {
    const m = getModifier(id)
    return acc * (m ? m.scoreMultiplier : 1)
  }, 1.0)
}
