import React, { useState, useRef, useEffect } from 'react'
import { useStore, currentPnL, totalEquity } from '../state/store.jsx'
import { CITIES } from '../data/cities.js'
import { rankById } from '../engine/ranks.js'
import { cohortProgress, nextRankAfter } from '../engine/cohortPromotion.js'
import { FIRMS } from '../data/firms.js'
import { isMarketOpen, marketHoursForCity } from '../data/citiesV2.js'
import { fmtUSD, fmtPct, pnlColour } from '../utils/format.js'
import { getUnlockedFeatures } from '../engine/unlocks.js'
import { getEra } from '../data/eras.js'
import { CAREER_NAV, TOP_PRIMARY_KEYS } from '../data/careerNav.js'
import { gold, status, text as ink } from '../styles/tokens.js'

function MarketOpenBadge({ cityId }) {
  const [, setTick] = useState(0)
  useEffect(() => {
    const id = setInterval(() => setTick(t => t + 1), 60_000)
    return () => clearInterval(id)
  }, [])
  if (!cityId) return null
  const open = isMarketOpen(cityId)
  const hours = marketHoursForCity(cityId)
  return (
    <span
      className="px-1.5 py-0.5 rounded-full text-[9px] uppercase tracking-wider flex items-center gap-1"
      style={{
        color: open ? status.profit : ink.faint,
        background: open ? 'rgba(72,187,120,0.10)' : 'rgba(160,174,192,0.10)',
        border: `1px solid ${open ? 'rgba(72,187,120,0.30)' : 'rgba(160,174,192,0.20)'}`,
      }}
      title={`${hours.open}–${hours.close} ${hours.tz}`}
    >
      <span className="w-1 h-1 rounded-full" style={{ background: open ? status.profit : ink.ghost }} />
      {open ? 'Open' : 'Closed'}
    </span>
  )
}

export default function TopBar({ onNav, current, onExit }) {
  const { state } = useStore()
  const city = CITIES[state.cityId]
  const era = getEra(state.era)
  const rank = rankById(state.rank)
  const next = nextRankAfter(state.rank)
  const prog = cohortProgress(state)
  const pnl = currentPnL(state)
  const equity = totalEquity(state)
  const eRet = (equity - state.initialCash) / state.initialCash

  const unlocked = getUnlockedFeatures(state)
  const visibleNav = CAREER_NAV.filter(item => unlocked.has(item.key))
  const primaryItems = visibleNav.filter(item => TOP_PRIMARY_KEYS.includes(item.key))
  const secondaryItems = visibleNav.filter(item => !TOP_PRIMARY_KEYS.includes(item.key))

  const [moreOpen, setMoreOpen] = useState(false)
  const moreRef = useRef(null)

  // Close dropdown when clicking outside
  useEffect(() => {
    if (!moreOpen) return
    const handler = (e) => {
      if (moreRef.current && !moreRef.current.contains(e.target)) setMoreOpen(false)
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [moreOpen])

  return (
    <div
      className="hidden lg:flex bg-bg-secondary border-b px-4 py-2 flex-wrap items-center gap-4"
      style={era ? { borderBottomColor: era.accent, boxShadow: `inset 0 -2px 0 0 ${era.accent}` } : undefined}
    >
      {/* Main menu button — leftmost. Surfaces the previously-hidden exit
          path from the trading desk back to the top-level menu. */}
      {onExit && (
        <button
          onClick={onExit}
          className="flex items-center gap-1 px-2.5 py-1 rounded-md text-micro text-text-secondary hover:text-gold hover:bg-bg-primary transition-colors group"
          title="Back to main menu (auto-saved)"
        >
          <span className="group-hover:-translate-x-0.5 transition-transform inline-block">←</span>
          <span className="hidden sm:inline">Menu</span>
        </button>
      )}

      <div className="flex items-center gap-2">
        <div className="w-3 h-3 rounded-full" style={{ background: city.tint, boxShadow: `0 0 10px ${city.tint}` }} />
        <div>
          <div className="text-ui font-semibold">{city.name}</div>
          <div className="text-micro text-text-secondary mono">{state.calendar?.label || `Day ${state.dayIndex}`}</div>
        </div>
      </div>
      {era && (
        <div
          className="flex items-center gap-1.5 px-2 py-0.5 rounded-md border"
          style={{ borderColor: era.accent, color: era.accent, background: `${era.accent}10` }}
          title={era.vibe}
        >
          <span>{era.icon}</span>
          <span className="text-micro uppercase tracking-wider">{era.name}</span>
        </div>
      )}

      <div className="flex items-center gap-2">
        <div className="chip border-gold text-gold">{rank.label}</div>
        <div className="w-24 stat-bar" title={prog.label}><div className="h-full bg-gold" style={{ width: `${prog.fraction * 100}%` }} /></div>
        {next && <div className="text-micro text-text-secondary">→ {next.label}</div>}
        {FIRMS[state.firmId] && (
          <div className="text-micro text-text-secondary hidden lg:flex items-center gap-1.5">
            <span>· {FIRMS[state.firmId].shortName}</span>
            {FIRMS[state.firmId].specialtyLabel && (
              <span
                className="px-1.5 py-0.5 rounded-full text-[9px] uppercase tracking-wider"
                style={{ color: gold.base, background: 'rgba(200,168,75,0.10)', border: '1px solid rgba(200,168,75,0.30)' }}
                title="Your desk's specialty"
              >
                {FIRMS[state.firmId].specialtyLabel}
              </span>
            )}
            <MarketOpenBadge cityId={state.cityId} />
          </div>
        )}
      </div>

      <div className="flex-1" />

      <div className="hidden md:block">
        <div className="text-micro text-text-secondary uppercase tracking-wider">Energy</div>
        <div className="w-32 stat-bar mt-1">
          <div className="h-full bg-gradient-to-r from-loss via-yellow-400 to-profit" style={{ width: `${state.energy}%` }} />
        </div>
      </div>

      <div className="text-right">
        <div className="text-micro text-text-secondary uppercase tracking-wider">Portfolio</div>
        <div className={`mono text-h ${pnlColour(equity - state.initialCash)} ${equity > state.initialCash ? 'shadow-profit' : 'shadow-loss'} px-2 rounded`}>
          {fmtUSD(equity, { decimals: 0 })}
        </div>
        <div className={`mono text-micro ${pnlColour(equity - state.initialCash)}`}>
          {fmtPct(eRet)} · open {fmtUSD(pnl, { sign: true, decimals: 0 })}
        </div>
        {(state.personalWealth || 0) > 0 && (
          <div
            className="mt-1 text-[10px] tabular-nums"
            style={{ color: gold.warm, fontFamily: 'JetBrains Mono, monospace' }}
            title="Accumulated bonus + life wealth (separate from book equity)"
          >
            <span className="uppercase tracking-wider text-[8px] opacity-70 mr-1">Wealth</span>{fmtUSD(state.personalWealth, { decimals: 0 })}
          </div>
        )}
      </div>

      <div className="flex gap-1 items-center">
        {primaryItems.map(({ key, label }) => (
          <button key={key} onClick={() => onNav(key)}
            className={`px-3 py-1 rounded-md text-data ${current === key ? 'bg-gold text-bg-primary' : 'text-text-secondary hover:text-text-primary'}`}>
            {label}
          </button>
        ))}

        {secondaryItems.length > 0 && (
          <div className="relative" ref={moreRef}>
            <button
              onClick={() => setMoreOpen(o => !o)}
              className={`px-3 py-1 rounded-md text-data ${moreOpen ? 'bg-gold text-bg-primary' : 'text-text-secondary hover:text-text-primary'}`}
              title="More navigation"
            >
              &middot;&middot;&middot;
            </button>
            {moreOpen && (
              <div className="absolute right-0 top-full mt-1 z-[200] bg-bg-secondary border border-border rounded-lg shadow-xl p-2 flex flex-col gap-0.5 min-w-[160px]">
                {secondaryItems.map(({ key, label }) => (
                  <button key={key} onClick={() => { onNav(key); setMoreOpen(false) }}
                    className={`px-3 py-1.5 rounded-md text-data text-left ${current === key ? 'bg-gold text-bg-primary' : 'text-text-secondary hover:text-text-primary hover:bg-bg-primary'}`}>
                    {label}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
