// Apply Page — career marketplace. Shows all firms across all cities.
// Player can filter, see requirements, and apply to eligible firms.

import React, { useState } from 'react'
import { useStore } from '../state/store.jsx'
import { FIRMS, FIRM_LIST, firmsInCity, canApplyToFirm } from '../data/firms.js'
import { CITIES, CITY_ORDER } from '../data/cities.js'
import { evaluateRank, playerPrestige } from '../engine/ranks.js'
import { fmtUSD } from '../utils/format.js'

const COMMODITY_COLOURS = {
  CRUDE:  '#BE3A2B', NATGAS: '#63B3ED', GOLD: '#A07D18',
  COPPER: '#F6AD55', WHEAT:  '#9AE6B4'
}

const PRESTIGE_STARS = { 1: '★', 2: '★★', 3: '★★★' }
const PRESTIGE_LABEL = { 1: 'Entry', 2: 'Mid-tier', 3: 'Elite' }

class ErrorBoundary extends React.Component {
  constructor(p) { super(p); this.state = { err: null } }
  static getDerivedStateFromError(err) { return { err } }
  render() {
    if (this.state.err) return (
      <div className="card p-6 m-4 text-data text-text-secondary">
        <div className="text-h font-semibold text-text-primary">Apply page unavailable</div>
        <div className="mt-2 mono text-micro text-loss">{String(this.state.err?.message || this.state.err)}</div>
      </div>
    )
    return this.props.children
  }
}

export default function ApplyPage() {
  return <ErrorBoundary><ApplyBody /></ErrorBoundary>
}

function ApplyBody() {
  const { state, dispatch } = useStore()
  const rankObj = evaluateRank(state?.stats || {})
  const rankId = state?.rank || 'intern'
  const currentFirmId = state?.firmId

  const prestige = playerPrestige(state)
  const [cityFilter, setCityFilter] = useState('ALL')
  const [prestigeFilter, setPrestigeFilter] = useState(0)   // 0 = all
  const [eligibleOnly, setEligibleOnly] = useState(false)
  const [confirming, setConfirming] = useState(null)
  const [applied, setApplied] = useState(null)

  const cities = [{ id: 'ALL', name: 'All Cities' }, ...CITY_ORDER.map(id => ({ id, name: CITIES[id]?.name || id }))]

  const firms = FIRM_LIST.filter(f => {
    if (cityFilter !== 'ALL' && f.city !== cityFilter) return false
    if (prestigeFilter !== 0 && f.prestige !== prestigeFilter) return false
    if (eligibleOnly && !canApplyToFirm(f, rankId)) return false
    return true
  })

  const handleApply = (firmId) => {
    dispatch({ type: 'CHANGE_FIRM', firmId })
    setApplied(firmId)
    setConfirming(null)
  }

  return (
    <div className="p-3 max-w-[1300px] mx-auto pb-24">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div>
          <div className="text-text-secondary text-micro uppercase tracking-wider">Career Marketplace</div>
          <div className="text-h font-semibold mt-1">Apply to a Firm</div>
          <div className="text-data text-text-secondary">
            Showing {firms.length} of {FIRM_LIST.length} firms · Your rank: <span className="text-gold">{rankObj.label}</span>
            {' · '}Prestige: <span className="text-gold mono">{prestige}</span>
          </div>
        </div>
        {applied && FIRMS[applied] && (
          <div className="card p-3 border border-profit/40 text-data text-profit">
            ✓ Joined {FIRMS[applied].name}
          </div>
        )}
      </div>

      {/* Filters */}
      <div className="card p-3 mb-4 flex flex-wrap gap-3 items-center">
        <div className="flex gap-1 flex-wrap">
          {cities.map(c => (
            <button key={c.id} onClick={() => setCityFilter(c.id)}
              className={`px-3 py-1 rounded-md text-data ${cityFilter === c.id ? 'bg-gold text-bg-primary' : 'bg-bg-secondary text-text-secondary hover:text-text-primary'}`}>
              {c.name}
            </button>
          ))}
        </div>
        <div className="w-px h-6 bg-border hidden md:block" />
        <div className="flex gap-1">
          {[0,1,2,3].map(p => (
            <button key={p} onClick={() => setPrestigeFilter(p)}
              className={`px-3 py-1 rounded-md text-data ${prestigeFilter === p ? 'bg-gold text-bg-primary' : 'bg-bg-secondary text-text-secondary hover:text-text-primary'}`}>
              {p === 0 ? 'All' : PRESTIGE_STARS[p]}
            </button>
          ))}
        </div>
        <label className="flex items-center gap-2 text-data cursor-pointer">
          <input type="checkbox" checked={eligibleOnly} onChange={e => setEligibleOnly(e.target.checked)}
            className="accent-gold" />
          <span>Eligible only</span>
        </label>
      </div>

      {/* Firm grid */}
      {firms.length === 0 && (
        <div className="card p-6 text-data text-text-secondary">No firms match your filters.</div>
      )}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
        {firms.map(firm => {
          const eligible = canApplyToFirm(firm, rankId)
          const isCurrent = firm.id === currentFirmId
          const isApplied = firm.id === applied
          const isConfirming = confirming === firm.id
          const cityObj = CITIES[firm.city] || {}
          const prestige = firm.prestige || 1
          const glowStyle = prestige === 3
            ? { boxShadow: '0 0 20px rgba(200,168,75,0.2)', borderColor: 'rgba(200,168,75,0.5)' }
            : prestige === 2
            ? { borderColor: 'rgba(200,168,75,0.2)' }
            : {}

          return (
            <div key={firm.id} className="card p-4 space-y-3" style={glowStyle}>
              {/* Header */}
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-ui font-semibold">{firm.name}</div>
                  <div className="text-micro text-text-secondary mt-0.5">{cityObj.name || firm.city}</div>
                </div>
                <div className="text-right flex-shrink-0">
                  <div className="text-gold mono">{PRESTIGE_STARS[prestige]}</div>
                  <div className="text-micro text-text-secondary">{PRESTIGE_LABEL[prestige]}</div>
                </div>
              </div>

              {/* Focus commodities */}
              <div className="flex flex-wrap gap-1">
                {(firm.focus || []).map(c => (
                  <span key={c} className="text-micro mono px-1.5 py-0.5 rounded"
                    style={{ background: `${COMMODITY_COLOURS[c] || '#586A5B'}22`, color: COMMODITY_COLOURS[c] || '#586A5B' }}>
                    {c}
                  </span>
                ))}
              </div>

              {/* Culture */}
              <div className="text-data text-text-secondary leading-relaxed italic">
                "{firm.culture}"
              </div>

              {/* Stats */}
              <div className="grid grid-cols-2 gap-2 text-micro">
                <div className="bg-bg-secondary rounded p-2 border border-border">
                  <div className="text-text-secondary">Salary mult</div>
                  <div className="mono text-text-primary">×{firm.salaryMult?.toFixed(2) || '1.00'}</div>
                </div>
                <div className="bg-bg-secondary rounded p-2 border border-border">
                  <div className="text-text-secondary">Book mult</div>
                  <div className="mono text-text-primary">×{firm.bookMult?.toFixed(1) || '1.0'}</div>
                </div>
                <div className="bg-bg-secondary rounded p-2 border border-border">
                  <div className="text-text-secondary">Entry rank</div>
                  <div className="mono text-text-primary capitalize">{firm.entryMinRank || 'intern'}</div>
                </div>
                <div className="bg-bg-secondary rounded p-2 border border-border">
                  <div className="text-text-secondary">Difficulty</div>
                  <div className={`mono ${firm.difficulty === 'hard' ? 'text-loss' : firm.difficulty === 'easy' ? 'text-profit' : 'text-gold'}`}>
                    {firm.difficulty || 'medium'}
                  </div>
                </div>
              </div>

              {/* Description */}
              <div className="text-micro text-text-secondary leading-relaxed">
                {firm.description}
              </div>

              {/* Action */}
              {isCurrent ? (
                <div className="chip border-gold text-gold text-micro w-full text-center py-1">Current employer</div>
              ) : isApplied ? (
                <div className="chip border-profit text-profit text-micro w-full text-center py-1">✓ Joined</div>
              ) : eligible ? (
                isConfirming ? (
                  <div className="flex gap-2">
                    <button onClick={() => setConfirming(null)} className="btn flex-1 text-micro">Cancel</button>
                    <button onClick={() => handleApply(firm.id)}
                      className="btn-primary flex-1 text-micro animate-pulseGold">
                      Confirm — join {firm.shortName}
                    </button>
                  </div>
                ) : (
                  <button onClick={() => setConfirming(firm.id)}
                    className="btn-primary w-full text-data">
                    Apply to {firm.shortName} →
                  </button>
                )
              ) : (
                <div className="text-center">
                  <div className="chip border-border text-text-secondary text-micro w-full py-1">
                    Locked — requires {firm.entryMinRank} rank
                  </div>
                </div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
