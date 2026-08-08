import React from 'react'
import { useStore } from '../state/store.jsx'

const ICON_PROPS = {
  width: 20,
  height: 20,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.6,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
}

const COMMODITIES = [
  {
    id: 'CRUDE', label: 'Crude Oil', symbol: 'CL',
    icon: (
      <svg {...ICON_PROPS}>
        <path d="M5 21V8l7-5 7 5v13" />
        <line x1="5" y1="21" x2="19" y2="21" />
        <rect x="9" y="12" width="6" height="9" />
      </svg>
    ),
  },
  {
    id: 'NATGAS', label: 'Natural Gas', symbol: 'NG',
    icon: (
      <svg {...ICON_PROPS}>
        <path d="M12 2c1.5 3-1 5 0 7 1 2 4 2 4 6a4 4 0 0 1-8 0c0-2 1-3 1-5-2 1-3 3-3 5a6 6 0 0 0 12 0c0-5-6-6-6-13z" />
      </svg>
    ),
  },
  {
    id: 'GOLD', label: 'Gold', symbol: 'XAU',
    icon: (
      <svg {...ICON_PROPS}>
        <circle cx="12" cy="12" r="9" />
        <circle cx="12" cy="12" r="5" />
      </svg>
    ),
  },
  {
    id: 'COPPER', label: 'Copper', symbol: 'HG',
    icon: (
      <svg {...ICON_PROPS}>
        <circle cx="12" cy="12" r="4" />
        <line x1="12" y1="2" x2="12" y2="6" />
        <line x1="12" y1="18" x2="12" y2="22" />
        <line x1="2" y1="12" x2="6" y2="12" />
        <line x1="18" y1="12" x2="22" y2="12" />
      </svg>
    ),
  },
  {
    id: 'WHEAT', label: 'Wheat', symbol: 'ZW',
    icon: (
      <svg {...ICON_PROPS}>
        <line x1="12" y1="22" x2="12" y2="8" />
        <path d="M12 8c0-3 2-5 4-6-1 3-2 5-4 6z" />
        <path d="M12 8c0-3-2-5-4-6 1 3 2 5 4 6z" />
        <path d="M12 14c0-2 2-4 4-5-1 3-2 4-4 5z" />
        <path d="M12 14c0-2-2-4-4-5 1 3 2 4 4 5z" />
      </svg>
    ),
  },
]

const LEVELS = [
  { min: 0,  max: 24,  label: 'Novice',     colour: '#7C8085' },
  { min: 25, max: 49,  label: 'Developing', colour: '#4299E1' },
  { min: 50, max: 74,  label: 'Familiar',   colour: '#F6AD55' },
  { min: 75, max: 99,  label: 'Experienced',colour: '#48BB78' },
  { min: 100,max: 100, label: 'Specialist', colour: '#EEB765' },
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
                  <span className="flex-none" style={{ color: level.colour }}>{c.icon}</span>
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
                    <div className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: val >= u.at ? '#EEB765' : '#565A60' }} />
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
                <div className="text-micro" style={{ color: '#EEB765' }}>★ Specialist — bonus active on all {c.label} trades</div>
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
