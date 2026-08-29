import React, { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useStore } from '../state/store.jsx'
import { getUnlockedFeatures } from '../engine/unlocks.js'
import { CAREER_NAV, BOTTOM_PRIMARY_KEYS } from '../data/careerNav.js'
import NavIcon from './shared/NavIcon.jsx'

// NavIcon has a fixed vocabulary; 'me' reuses the person glyph ('career').
const TAB_ICONS = { hub: 'day', day: 'day', markets: 'markets', intel: 'intel', me: 'career' }

const PRIMARY_TAB_KEYS = new Set(BOTTOM_PRIMARY_KEYS)
const PRIMARY_TABS = [
  ...BOTTOM_PRIMARY_KEYS.map(key => {
    const item = CAREER_NAV.find(n => n.key === key)
    return { key, icon: TAB_ICONS[key], label: item.label }
  }),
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
  const unlocked = getUnlockedFeatures(state)

  // Everything not pinned as a primary tab lives in the More sheet (unlock-gated).
  const moreItems = CAREER_NAV.filter(item => unlocked.has(item.key) && !PRIMARY_TAB_KEYS.has(item.key))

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
                <div className="text-ui font-semibold text-[#F7FAFC]" style={{ fontFamily: "'Playfair Display', Georgia, serif" }}>More</div>
                {onExit && (
                  <button
                    onClick={() => { setShowMore(false); onExit() }}
                    className="text-micro text-[#C8A84B] hover:text-[#E8C56B] transition-colors flex items-center gap-1"
                  >
                    <span>&larr;</span> Main menu
                  </button>
                )}
              </div>
              <NavList items={moreItems} current={current} onPick={handleMore} />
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
