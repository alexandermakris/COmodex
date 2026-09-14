// accountRecords.js — what survives a career.
//
// Achievements and career records used to live inside a single save, which
// meant retiring a trader threw away everything they had earned and starting a
// second career began from nothing. That reads as a punishment for playing
// more than once. Careers now *contribute* to an account-level record: the
// achievement is unlocked forever, stamped with the career that earned it, and
// every finished career leaves a row behind.
//
// Deliberately localStorage-only and separate from playerProfile: this is a
// growing log, not identity, and it should not be rewritten every time the
// player edits their avatar.

import { scopedKey } from "./saveScope.js"
const KEY = 'commodex_account_records'
const VERSION = 1

const EMPTY = { version: VERSION, achievements: {}, careers: [] }

export function loadAccount() {
  try {
    const raw = localStorage.getItem(scopedKey(KEY))
    if (!raw) return { ...EMPTY }
    const parsed = JSON.parse(raw)
    if (parsed?.version !== VERSION) return { ...EMPTY }
    return { ...EMPTY, ...parsed }
  } catch {
    return { ...EMPTY }
  }
}

function save(next) {
  try {
    localStorage.setItem(scopedKey(KEY), JSON.stringify(next))
  } catch (e) {
    console.warn('accountRecords save failed', e)
  }
  return next
}

/**
 * Record an achievement at account level. Idempotent — the first career to
 * earn it keeps the credit, so the stamp reads as a memory rather than a
 * counter that ticks up every replay.
 */
export function unlockAccountAchievement(id, { careerName, day } = {}) {
  if (!id) return loadAccount()
  const acc = loadAccount()
  if (acc.achievements[id]) return acc
  return save({
    ...acc,
    achievements: {
      ...acc.achievements,
      [id]: { at: Date.now(), careerName: careerName || null, day: day ?? null },
    },
  })
}

