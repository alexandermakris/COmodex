import { useEffect, useRef } from 'react'
import { useStore } from '../state/store.jsx'
import { squawk } from '../utils/squawk.js'
import { EXTREME_EVENTS } from '../engine/events.js'

// The five commodities that make up the Career desk. Intensity is measured
// across these plus whatever the player is actually holding.
const DESK_COMMODITIES = ['CRUDE', 'NATGAS', 'GOLD', 'COPPER', 'WHEAT']
const EXTREME_IDS = new Set(EXTREME_EVENTS.map(e => e.id))

// A ~4% mean absolute daily move across the desk reads as a full-tilt floor.
const FULL_TILT_MOVE = 0.04

// SquawkBox — headless ambient audio driver. Renders nothing; it just reads
// game state each day and pushes intensity / stings / hushes into squawk.js.
export default function SquawkBox() {
  const { state } = useStore()
  // Dedupe marker: the last eventLog entry we've already reacted to. We store
  // the entry object by reference — the reducer preserves old entry references
  // across spreads and the -100 cap, so indexOf reliably finds our place.
  const lastEntry = useRef(null)

  useEffect(() => {
    squawk.start()
    return () => squawk.stop()
  }, [])

  // Intensity: mean absolute daily price move across the desk commodities.
  useEffect(() => {
    const prices = state.prices || {}
    const dayStart = state.pricesAtDayStart || {}
    const ids = new Set(DESK_COMMODITIES)
    for (const p of state.positions || []) if (p.commodityId) ids.add(p.commodityId)
    let sum = 0, n = 0
    for (const id of ids) {
      const a = dayStart[id], b = prices[id]
      if (a > 0 && b > 0) { sum += Math.abs((b - a) / a); n++ }
    }
    const meanAbs = n ? sum / n : 0
    squawk.setIntensity(meanAbs / FULL_TILT_MOVE)
  }, [state.prices, state.pricesAtDayStart, state.positions])

  // Stings + hushes: react to fresh eventLog entries, once each.
  useEffect(() => {
    const log = state.eventLog || []
    if (lastEntry.current === null) {
      // First pass after mount — adopt the current tail without firing so we
      // don't sting the whole backlog on entry.
      lastEntry.current = log.length ? log[log.length - 1] : null
      return
    }
    const idx = log.indexOf(lastEntry.current)
    // idx >= 0: everything after it is new. idx < 0: our marker was capped off
    // (vanishingly rare — this effect runs on every log change) so fall back to
    // just the newest entry to avoid a burst.
    const fresh = idx >= 0 ? log.slice(idx + 1) : log.slice(-1)
    if (log.length) lastEntry.current = log[log.length - 1]
    for (const entry of fresh) {
      if (entry.source === 'fed_decision') squawk.hush()
      else if (EXTREME_IDS.has(entry.source)) squawk.sting()
    }
  }, [state.eventLog])

  return null
}
