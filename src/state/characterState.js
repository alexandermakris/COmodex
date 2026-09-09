// characterState.js — the shared character selection.
//
// After the pivot to fixed preset traders there are exactly two things to
// choose: the base gender filter and WHICH PRESET represents you. The
// preset is the complete physical appearance — there is no wardrobe,
// accessory or freeform body state any more, so none is stored.
//
// The selection is a stable catalogue id (src/data/characterCatalog.js),
// never an index, so the preset library can grow or reorder without
// breaking saved careers.

import { useSyncExternalStore } from 'react'
import { getEntry, isCompatible, fallbackFor } from '../data/characterCatalog.js'

// config key → catalogue category
export const KEY_CATEGORY = { characterId: 'preset' }

export const DEFAULT_CONFIG = Object.freeze({
  gender: 'male',
  characterId: 'M01',
})

let config = { ...DEFAULT_CONFIG }
const listeners = new Set()
const emit = () => listeners.forEach(fn => fn())

export function getCharacterConfig() { return config }

export function setCharacter(patch) {
  config = { ...config, ...patch }
  emit()
}

/** Switch base gender, keeping the selection when it is still compatible. */
export function setGender(gender) {
  if (gender === config.gender) return
  const next = { ...config, gender }
  for (const [key, category] of Object.entries(KEY_CATEGORY)) {
    const id = config[key]
    if (id == null || !isCompatible(id, gender)) {
      next[key] = fallbackFor(category, gender)?.id ?? null
    }
  }
  config = next
  emit()
}

export function resetCharacter() {
  config = { ...DEFAULT_CONFIG }
  emit()
}

function subscribe(fn) {
  listeners.add(fn)
  return () => listeners.delete(fn)
}

/** React hook — one shared config, re-renders on any change. */
export function useCharacterConfig() {
  return useSyncExternalStore(subscribe, getCharacterConfig, getCharacterConfig)
}

/**
 * The career save's appearance payload: the chosen preset plus the render
 * paths the rest of the app draws the trader with.
 */
export function toAppearancePayload(c = config) {
  const preset = c.characterId ? getEntry(c.characterId) : null
  return {
    gender: c.gender,
    characterId: c.characterId,
    profileImage: preset?.images?.profile ?? null,
    fullBodyImage: preset?.images?.fullBody ?? null,
  }
}
