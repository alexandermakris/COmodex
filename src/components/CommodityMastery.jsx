import React from 'react'
import { useStore } from '../state/store.jsx'

const COMMODITIES = [
  { id: 'CRUDE',  label: 'Crude Oil',     symbol: 'CL', icon: '🛢️' },
  { id: 'NATGAS', label: 'Natural Gas',   symbol: 'NG', icon: '🔥' },
  { id: 'GOLD',   label: 'Gold',          symbol: 'XAU',icon: '🥇' },
  { id: 'COPPER', label: 'Copper',        symbol: 'HG', icon: '🔩' },
  { id: 'WHEAT',  label: 'Wheat',         symbol: 'ZW', icon: '🌾' },
]

const LEVELS = [
  { min: 0,  max: 24,  label: 'Novice',     colour: '#718096' },
  { min: 25, max: 49,  label: 'Developing', colour: '#4299E1' },
  { min: 50, max: 74,  label: 'Familiar',   colour: '#F6AD55' },
  { min: 75, max: 99,  label: 'Experienced',colour: '#1F7A43' },
  { min: 100,max: 100, label: 'Specialist', colour: '#A07D18' },
]

const UNLOCKS = [
  { at: 25,  text: 'Second intel signal unlocked' },
  { at: 50,  text: 'Tighter bid/ask spreads' },
  { at: 75,  text: 'Deeper commodity dossier' },
  { at: 100, text: 'Specialist badge — bonus on all trades in this market' },
]

function getLevel(val) {
  return LEVELS.find(l => val >= l.min && val <= l.max) || LEVELS[0]
}

export default function CommodityMastery() {
  const { state } = useStore()
  const mastery = state.commodityMastery || {}

  return (
    <div className="p-4 max-w-2xl mx-auto space-y-6">
      <div>
        <div className="text-text-secondary text-micro uppercase tracking-wider">Learning</div>
        <div className="text-h font-semibold mt-1">Commodity Mastery</div>
        <div className="text-data text-text-secondary mt-1">
          Mastery increases as you trade, research, and answer quiz questions on each commodity. Specialists get an edge.
        </div>
      </div>

      <div className="space-y-4">
        {COMMODITIES.map(c => {
          const val = mastery[c.id] || 0
          const level = getLevel(val)
          const nextUnlock = UNLOCKS.find(u => u.at > val)
          return (
            <div key={c.id} className="card p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span className="text-2xl">{c.icon}</span>
                  <div>
                    <div className="text-data font-semibold">{c.label}</div>
                    <div className="mono text-micro text-text-secondary">{c.symbol}</div>
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-data font-semibold" style={{ color: level.colour }}>{level.label}</div>
                  <div className="mono text-micro text-text-secondary">{val}/100</div>
                </div>
              </div>
              {/* Progress bar */}
              <div className="h-1.5 bg-bg-secondary rounded-full overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-700"
                  style={{ width: `${val}%`, backgroundColor: level.colour }}
                />
              </div>
              {/* Milestone dots */}
              <div className="flex justify-between text-micro text-text-secondary">
                {UNLOCKS.map(u => (
                  <div key={u.at} className="flex flex-col items-center gap-1">
                    <div className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: val >= u.at ? '#A07D18' : '#4A5568' }} />
                    <span className="opacity-60">{u.at}</span>
                  </div>
                ))}
              </div>
              {nextUnlock && (
                <div className="text-micro text-text-secondary">
                  Next unlock at {nextUnlock.at}: <span className="text-gold">{nextUnlock.text}</span>
                </div>
              )}
              {val >= 100 && (
                <div className="text-micro" style={{ color: '#A07D18' }}>★ Specialist — bonus active on all {c.label} trades</div>
              )}
            </div>
          )
        })}
      </div>

      <div className="card p-4 bg-bg-secondary">
        <div className="text-micro uppercase tracking-wider text-text-secondary mb-2">How mastery works</div>
        <p className="text-data text-text-secondary leading-relaxed">
          Every trade you open in a commodity adds mastery. Reading the Intel Dashboard, answering quiz questions correctly, and checking the commodity dossier all contribute.
          Real traders spend years developing deep expertise in one or two markets. Specialists see opportunities that generalists miss.
        </p>
      </div>
    </div>
  )
}
