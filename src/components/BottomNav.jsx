import React, { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useStore } from '../state/store.jsx'
import { getUnlockedFeatures } from '../engine/unlocks.js'
import { CORE_NAV, NAV_GROUPS } from '../data/careerNav.js'
import { useCareerDepth } from '../utils/careerDepth.js'

const PRIMARY_TABS = [
  { key: 'day',     icon: '📋', label: 'Desk'    },
  { key: 'markets', icon: '📈', label: 'Markets' },
  { key: 'intel',   icon: '🔍', label: 'Intel'   },
  { key: 'stats',   icon: '👤', label: 'Career'  },
  { key: 'more',    icon: '⋯',  label: 'More'    },
]

// Keys already shown as primary tabs — excluded from the More sheet
const PRIMARY_TAB_KEYS = new Set(PRIMARY_TABS.filter(t => t.key !== 'more').map(t => t.key))

function NavGrid({ items, current, onPick }) {
  return (
    <div className="grid grid-cols-4 gap-1">
      {items.map(item => (
        <button
          key={item.key}
          onClick={() => onPick(item.key)}
          className={`flex flex-col items-center gap-1 p-2 rounded-lg transition-colors ${
            current === item.key ? 'bg-[#C8A84B]/20 text-[#C8A84B]' : 'text-[#A0AEC0] hover:text-white hover:bg-[#1A1F2E]'
          }`}
        >
          <span className="text-xl">{item.icon}</span>
          <span className="text-[10px] leading-tight text-center">{item.label}</span>
        </button>
      ))}
    </div>
  )
}

export default function BottomNav({ current, onNav, onExit }) {
  const [showMore, setShowMore] = useState(false)
  const { state } = useStore()
  const [depth, toggleDepth] = useCareerDepth()
  const unlocked = getUnlockedFeatures(state)

  // Core items not already in the tab bar (e.g. Objectives) — always available.
  const essentials = CORE_NAV.filter(i => !PRIMARY_TAB_KEYS.has(i.key) && unlocked.has(i.key))
  // The deeper toolset, grouped, shown only in Deep mode.
  const groups = NAV_GROUPS
    .map(g => ({ ...g, items: g.items.filter(i => unlocked.has(i.key)) }))
    .filter(g => g.items.length > 0)

  const handleTab = (key) => {
    if (key === 'more') {
      setShowMore(s => !s)
    } else {
      setShowMore(false)
      onNav(key)
    }
  }

  const handleMore = (key) => {
    setShowMore(false)
    onNav(key)
  }

  return (
    <>
      {/* Bottom sheet overlay for More items */}
      <AnimatePresence>
        {showMore && (
          <>
            {/* Backdrop */}
            <motion.div
              key="backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="lg:hidden fixed inset-0 z-[90] bg-black/50"
              onClick={() => setShowMore(false)}
            />
            {/* Sheet */}
            <motion.div
              key="sheet"
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 30, stiffness: 300 }}
              className="lg:hidden fixed bottom-16 left-0 right-0 z-[95] bg-[#0D1117] border-t border-[#2D3748] rounded-t-2xl p-4 pb-safe max-h-[70vh] overflow-y-auto"
            >
              <div className="w-10 h-1 bg-[#2D3748] rounded-full mx-auto mb-4" />
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <div className="text-micro text-[#A0AEC0] uppercase tracking-wider">More</div>
                  <button
                    onClick={toggleDepth}
                    className="px-2 py-0.5 rounded-full text-[10px] uppercase tracking-wider border border-[#2D3748] text-[#A0AEC0] hover:text-[#C8A84B] hover:border-[#C8A84B] transition-colors"
                    title={depth === 'deep' ? 'Show just the essentials' : 'Show every tool'}
                  >
                    {depth === 'deep' ? '◧ Simple' : '◰ Deep'}
                  </button>
                </div>
                {onExit && (
                  <button
                    onClick={() => { setShowMore(false); onExit() }}
                    className="text-micro text-[#C8A84B] hover:text-[#E8C56B] transition-colors flex items-center gap-1"
                  >
                    <span>←</span> Main menu
                  </button>
                )}
              </div>

              <div className="flex flex-col gap-4">
                {essentials.length > 0 && (
                  <div>
                    <div className="text-[10px] uppercase tracking-wider text-[#A0AEC0] px-2 py-1">Essentials</div>
                    <NavGrid items={essentials} current={current} onPick={handleMore} />
                  </div>
                )}

                {depth === 'deep' ? (
                  groups.map(group => (
                    <div key={group.label}>
                      <div className="text-[10px] uppercase tracking-wider text-[#A0AEC0] px-2 py-1">{group.label}</div>
                      <NavGrid items={group.items} current={current} onPick={handleMore} />
                    </div>
                  ))
                ) : (
                  <button
                    onClick={toggleDepth}
                    className="w-full mt-1 py-3 rounded-xl border border-dashed border-[#2D3748] text-[#A0AEC0] hover:text-[#C8A84B] hover:border-[#C8A84B] transition-colors text-data"
                  >
                    Switch to Deep for the full toolset →
                  </button>
                )}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Bottom tab bar — only visible on mobile/tablet */}
      <div
        className="lg:hidden fixed bottom-0 left-0 right-0 z-[100] bg-[#0D1117] border-t border-[#2D3748]"
        style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
      >
        <div className="flex items-stretch h-16">
          {PRIMARY_TABS.map(tab => {
            const isActive = tab.key === 'more' ? showMore : current === tab.key
            return (
              <button
                key={tab.key}
                onClick={() => handleTab(tab.key)}
                className={`relative flex-1 flex flex-col items-center justify-center gap-0.5 transition-colors ${
                  isActive ? 'text-[#C8A84B]' : 'text-[#718096] hover:text-[#A0AEC0]'
                }`}
              >
                {isActive && tab.key !== 'more' && (
                  <span className="absolute top-0 left-1/2 -translate-x-1/2 w-6 h-0.5 bg-[#C8A84B] rounded-full" />
                )}
                <span className="text-xl leading-none">{tab.icon}</span>
                <span className={`text-[10px] font-medium ${isActive ? 'text-[#C8A84B]' : 'text-[#718096]'}`}>
                  {tab.label}
                </span>
              </button>
            )
          })}
        </div>
      </div>
    </>
  )
}
