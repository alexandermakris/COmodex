import React, { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useStore } from '../state/store.jsx'
import { getUnlockedFeatures } from '../engine/unlocks.js'
import { CORE_NAV, NAV_GROUPS } from '../data/careerNav.js'
import { useCareerDepth } from '../utils/careerDepth.js'
import NavIcon from './shared/NavIcon.jsx'

const PRIMARY_TABS = [
  { key: 'day',     icon: 'day',     label: 'Desk'    },
  { key: 'markets', icon: 'markets', label: 'Markets' },
  { key: 'intel',   icon: 'intel',   label: 'Intel'   },
  { key: 'stats',   icon: 'career',  label: 'Career'  },
  { key: 'more',    icon: 'more',    label: 'More'    },
]

const PRIMARY_TAB_KEYS = new Set(PRIMARY_TABS.filter(t => t.key !== 'more').map(t => t.key))

function NavList({ items, current, onPick }) {
  return (
    <div className="grid grid-cols-2 gap-1">
      {items.map(item => (
        <button
          key={item.key}
          onClick={() => onPick(item.key)}
          className={`text-left px-3 py-2.5 rounded-lg text-data transition-colors ${
            current === item.key
              ? 'bg-[#C8A84B]/15 text-[#C8A84B]'
              : 'text-[#A0AEC0] hover:text-[#F7FAFC] hover:bg-white/[0.04]'
          }`}
        >
          {item.label}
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

  const essentials = CORE_NAV.filter(i => !PRIMARY_TAB_KEYS.has(i.key) && unlocked.has(i.key))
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
      <AnimatePresence>
        {showMore && (
          <>
            <motion.div
              key="backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="lg:hidden fixed inset-0 z-[90] bg-black/60 backdrop-blur-sm"
              onClick={() => setShowMore(false)}
            />
            <motion.div
              key="sheet"
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 32, stiffness: 320 }}
              className="lg:hidden fixed bottom-16 left-0 right-0 z-[95] bg-[#0D1117] border-t border-[#1C2333] rounded-t-3xl p-5 pb-safe max-h-[72vh] overflow-y-auto"
            >
              <div className="w-9 h-1 bg-[#2D3748] rounded-full mx-auto mb-5" />
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className="text-ui font-semibold text-[#F7FAFC]" style={{ fontFamily: "'Playfair Display', Georgia, serif" }}>More</div>
                  <button
                    onClick={toggleDepth}
                    className="px-2.5 py-1 rounded-full text-[10px] uppercase tracking-[0.14em] border border-[#2D3748] text-[#A0AEC0] hover:text-[#C8A84B] hover:border-[#C8A84B] transition-colors"
                    title={depth === 'deep' ? 'Show just the essentials' : 'Show every tool'}
                  >
                    {depth === 'deep' ? 'Simple' : 'Deep'}
                  </button>
                </div>
                {onExit && (
                  <button
                    onClick={() => { setShowMore(false); onExit() }}
                    className="text-micro text-[#C8A84B] hover:text-[#E8C56B] transition-colors flex items-center gap-1"
                  >
                    <span>&larr;</span> Main menu
                  </button>
                )}
              </div>

              <div className="flex flex-col gap-5">
                {essentials.length > 0 && (
                  <div>
                    <div className="text-[10px] uppercase tracking-[0.16em] text-[#5A6878] px-1 pb-1.5">Essentials</div>
                    <NavList items={essentials} current={current} onPick={handleMore} />
                  </div>
                )}

                {depth === 'deep' ? (
                  groups.map(group => (
                    <div key={group.label}>
                      <div className="text-[10px] uppercase tracking-[0.16em] text-[#5A6878] px-1 pb-1.5">{group.label}</div>
                      <NavList items={group.items} current={current} onPick={handleMore} />
                    </div>
                  ))
                ) : (
                  <button
                    onClick={toggleDepth}
                    className="w-full py-3 rounded-xl border border-dashed border-[#2D3748] text-[#A0AEC0] hover:text-[#C8A84B] hover:border-[#C8A84B] transition-colors text-data"
                  >
                    Switch to Deep for the full toolset &rarr;
                  </button>
                )}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Bottom tab bar — mobile/tablet only */}
      <div
        className="lg:hidden fixed bottom-0 left-0 right-0 z-[100] bg-[#0D1117]/95 backdrop-blur border-t border-[#1C2333]"
        style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
      >
        <div className="flex items-stretch h-16">
          {PRIMARY_TABS.map(tab => {
            const isActive = tab.key === 'more' ? showMore : current === tab.key
            return (
              <button
                key={tab.key}
                onClick={() => handleTab(tab.key)}
                className={`relative flex-1 flex flex-col items-center justify-center gap-1 transition-colors ${
                  isActive ? 'text-[#C8A84B]' : 'text-[#718096] hover:text-[#A0AEC0]'
                }`}
              >
                {isActive && tab.key !== 'more' && (
                  <span className="absolute top-0 left-1/2 -translate-x-1/2 w-7 h-0.5 bg-[#C8A84B] rounded-full" />
                )}
                <NavIcon name={tab.icon} size={21} />
                <span className="text-[10px] font-medium tracking-wide">{tab.label}</span>
              </button>
            )
          })}
        </div>
      </div>
    </>
  )
}
