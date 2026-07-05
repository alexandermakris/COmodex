// Roguelite run helpers — pure logic, no React.
//
// Active modifier ids live in state.runState.modifierIds (set at RunSetup);
// the chosen archetype id lives in state.runState.archetypeId. Reducers and
// engines call these helpers instead of poking at runState directly, so the
// storage location can change without touching every gameplay hook.

import { RUN_MODIFIERS } from '../data/runModifiers.js'
import { ARCHETYPES } from '../data/archetypes.js'

export function activeModifierIds(state) {
  return state?.runState?.modifierIds || []
}

// Accepts either a modifier id ('iron_stomach') or its gameplayHook
// ('no_stop_loss') — call sites read better with the hook string.
export function isModifierActive(state, hookOrId) {
  const ids = activeModifierIds(state)
  if (!ids.length) return false
  if (ids.includes(hookOrId)) return true
  const m = RUN_MODIFIERS.find(x => x.gameplayHook === hookOrId)
  return !!(m && ids.includes(m.id))
}

// Tight Book: half book size at every rank. Apply wherever bookSize is
// (re)derived from rank — new career, promotion, firm change.
export function bookSizeMultiplier(state) {
  return isModifierActive(state, 'half_book_size') ? 0.5 : 1
}

// abilityKey is the snake_case of the archetype's specialAbility name:
// 'sixth_sense' | 'deep_dive' | 'inside_track' | 'cold_blooded' | 'algorithm'.
export function hasArchetypeAbility(state, abilityKey) {
  const archetypeId = state?.runState?.archetypeId || state?.archetypeId
  if (!archetypeId || !abilityKey) return false
  const arch = ARCHETYPES.find(a => a.id === archetypeId)
  const name = arch?.specialAbility?.name
  if (!name) return false
  return name.toLowerCase().replace(/\s+/g, '_') === String(abilityKey).toLowerCase()
}
