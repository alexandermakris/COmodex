// World clock. Displays the current sim-time in all five cities, colours
// each by whether its market is open (green), pre-open (amber), closed (grey).
// Also surfaces a "markets opening soon" chip.

import React, { useMemo } from 'react'
import { useStore } from '../state/store.jsx'
import { CITIES } from '../data/cities.js'

// City UTC offsets (hours). No DST — deliberate, the sim ticks day-by-day.
const UTC_OFFSETS = {
  LONDON:    0,
  GENEVA:    1,
  DUBAI:     4,
  SINGAPORE: 8,
  HOUSTON:  -6,
  CHICAGO:  -6,
  NEW_YORK: -5,
  SHANGHAI:  8,
  SAO_PAULO:-3,
  LAGOS:     1,
}

// Market hours in local time (24h)
const MARKET_HOURS = {
  LONDON:    { open: 8,   close: 17 },  // LSE
  GENEVA:    { open: 9,   close: 17 },
  DUBAI:     { open: 10,  close: 18 },
  SINGAPORE: { open: 9,   close: 17 },
  HOUSTON:   { open: 9,   close: 16 },  // NYMEX-ish
  CHICAGO:   { open: 8,   close: 15 },  // CME
  NEW_YORK:  { open: 9,   close: 16 },  // NYMEX / ICE US
  SHANGHAI:  { open: 9,   close: 15 },  // SHFE
  SAO_PAULO: { open: 10,  close: 17 },  // B3
  LAGOS:     { open: 9,   close: 17 },
}

// Defensive default for any future city we add to CITIES before wiring
// it into this clock — keeps the trading-desk page from crashing.
const DEFAULT_HOURS = { open: 9, close: 17 }
const DEFAULT_OFFSET = 0

// Project the current sim-day to a rolling wall-clock: we use real time
// mod 24h as "now" within the sim day, so the clocks feel alive even on a
// single day. This is purely cosmetic flavour — not used for simulation.
function nowInCity(cityId) {
  const d = new Date()
  const utcH = d.getUTCHours() + d.getUTCMinutes() / 60
  const offset = UTC_OFFSETS[cityId] ?? DEFAULT_OFFSET
  const local = (utcH + offset + 24) % 24
  return local
}

function phase(cityId) {
  const h = nowInCity(cityId)
  const { open, close } = MARKET_HOURS[cityId] || DEFAULT_HOURS
  if (h >= open && h < close) return 'open'
  if (h >= open - 1 && h < open) return 'pre'
  return 'closed'
}

function fmtHour(h) {
  const hh = Math.floor(h)
  const mm = Math.floor((h - hh) * 60)
  return `${String(hh).padStart(2,'0')}:${String(mm).padStart(2,'0')}`
}

const PHASE_STYLES = {
  open:   { dot: '#48BB78', label: 'Open',     glow: '0 0 6px #48BB78' },
  pre:    { dot: '#F6AD55', label: 'Pre-open', glow: '0 0 6px #F6AD55' },
  closed: { dot: '#565A60', label: 'Closed',   glow: 'none' }
}

export default function WorldClock({ compact = false }) {
  const { state } = useStore()
  const rows = useMemo(() =>
    Object.keys(CITIES).map(cityId => ({
      cityId,
      city: CITIES[cityId],
      hour: nowInCity(cityId),
      phase: phase(cityId)
    })),
    // refresh on day change at minimum
    [state.dayIndex]
  )
  // Re-render every 30s so the phase ticks over without a full page refresh.
  const [, force] = React.useReducer(x => x + 1, 0)
  React.useEffect(() => {
    const id = setInterval(force, 30_000)
    return () => clearInterval(id)
  }, [])

  return (
    <div className="card p-4">
      <div className="text-text-secondary text-micro uppercase tracking-wider mb-2">World Clock</div>
      <div className="space-y-1">
        {rows.map(r => {
          const style = PHASE_STYLES[r.phase]
          const isHome = state.cityId === r.cityId
          return (
            <div key={r.cityId} className={`flex items-center gap-2 px-1 py-1 rounded ${isHome ? 'bg-bg-primary' : ''}`}>
              <span className="w-2 h-2 rounded-full" style={{ background: style.dot, boxShadow: style.glow }} />
              <div className="flex-1 min-w-0">
                <div className={`text-data truncate ${r.phase === 'closed' ? 'text-text-secondary' : ''}`}>
                  {r.city.name}{isHome && <span className="ml-1 text-gold text-micro">(here)</span>}
                </div>
                {!compact && <div className="text-micro text-text-secondary">{style.label}</div>}
              </div>
              <div className={`mono text-data ${r.phase === 'closed' ? 'text-text-secondary' : 'text-text-primary'}`}>
                {fmtHour(r.hour)}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

export { MARKET_HOURS, UTC_OFFSETS, nowInCity, phase as marketPhase }
