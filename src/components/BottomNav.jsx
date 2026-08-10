import React, { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useStore } from '../state/store.jsx'
import { getUnlockedFeatures } from '../engine/unlocks.js'
import { PRIMARY_NAV, secondaryBySection } from '../data/careerNav.js'
import NavIcon from './shared/NavIcon.jsx'

// NavIcon has a fixed vocabulary; 'me' reuses the person glyph ('career')
// and 'stats' the markets glyph.
const TAB_ICONS = { day: 'day', markets: 'markets', me: 'career', stats: 'intel' }

// The same four permanent destinations the desktop nav shows, plus More.
const PRIMARY_TABS = [
  ...PRIMARY_NAV.map(n => ({ key: n.key, icon: TAB_ICONS[n.key] || 'more', label: n.label })),
  { key: 'more', icon: 'more', label: 'More' },
]

function NavList({ items, current, onPick }) {
  return (
    <div className="grid grid-cols-2 gap-1">
      {items.map(item => (
        <button
          key={item.key}
          onClick={() => onPick(item.key)}
          className={`text-left px-3 py-2.5 rounded-lg text-data transition-colors ${
            current === item.key
              ? 'bg-[#EEB765]/15 text-[#EEB765]'
              : 'text-[#A6A5A9] hover:text-[#FCFBFA] hover:bg-white/[0.04]'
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
  const unlocked = getUnlockedFeatures(state)

  // Everything not pinned as a primary tab lives in the More sheet, grouped
  // under the destination it belongs to — same structure as the desktop
  // menu drawer, from the same source of truth.
  const moreSections = secondaryBySection(k => unlocked.has(k))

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
              className="lg:hidden fixed bottom-16 left-0 right-0 z-[95] bg-[#0D1117] border-t border-[#181D22] rounded-t-3xl p-5 pb-safe max-h-[72vh] overflow-y-auto"
            >
              <div className="w-9 h-1 bg-[#282D33] rounded-full mx-auto mb-5" />
              <div className="flex items-center justify-between mb-4">
                <div className="text-ui font-semibold text-[#FCFBFA]" style={{ fontFamily: "'Playfair Display', Georgia, serif" }}>More</div>
                {onExit && (
                  <button
                    onClick={() => { setShowMore(false); onExit() }}
                    className="text-micro text-[#EEB765] hover:text-[#F2C778] transition-colors flex items-center gap-1"
                  >
                    <span>&larr;</span> Main menu
                  </button>
                )}
              </div>
              {moreSections.map(sec => (
                <div key={sec.key} className="mb-4 last:mb-0">
                  <div className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#EEB765] mb-2">{sec.label}</div>
                  <NavList items={sec.items} current={current} onPick={handleMore} />
                </div>
              ))}
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Bottom tab bar — mobile/tablet only */}
      <div
        className="lg:hidden fixed bottom-0 left-0 right-0 z-[100] bg-[#0D1117]/95 backdrop-blur border-t border-[#181D22]"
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
                  isActive ? 'text-[#EEB765]' : 'text-[#7C8085] hover:text-[#A6A5A9]'
                }`}
              >
                {isActive && tab.key !== 'more' && (
                  <span className="absolute top-0 left-1/2 -translate-x-1/2 w-7 h-0.5 bg-[#EEB765] rounded-full" />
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
