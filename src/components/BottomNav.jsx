import React, { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useStore } from '../state/store.jsx'
import { getUnlockedFeatures } from '../engine/unlocks.js'

const PRIMARY_TABS = [
  { key: 'day',     icon: '📋', label: 'Desk'    },
  { key: 'markets', icon: '📈', label: 'Markets' },
  { key: 'intel',   icon: '🔍', label: 'Intel'   },
  { key: 'stats',   icon: '👤', label: 'Career'  },
  { key: 'more',    icon: '⋯',  label: 'More'    },
]

const MORE_ITEMS = [
  { key: 'glossary',   icon: '📖', label: 'Glossary'      },
  { key: 'guide',      icon: '🏢', label: 'Career Guide'  },
  { key: 'skills',     icon: '⭐', label: 'My Skills'     },
  { key: 'psychology', icon: '🧠', label: 'Psychology'    },
  { key: 'focus',      icon: '🎯', label: 'Weekly Focus'  },
  { key: 'md',         icon: '👔', label: 'MD'            },
  { key: 'historical', icon: '📰', label: 'Scenarios'     },
  { key: 'objectives', icon: '✓',  label: 'Objectives'   },
  { key: 'map',        icon: '🌍', label: 'World Map'     },
  { key: 'city',       icon: '🏙', label: 'City'         },
  { key: 'times',      icon: '📰', label: 'CommodTimes'  },
  { key: 'archive',    icon: '📂', label: 'Trades'        },
  { key: 'journal',    icon: '📓', label: 'Journal'       },
  { key: 'reports',    icon: '📊', label: 'Reports'       },
  { key: 'career-card',icon: '🎴', label: 'Career Card'  },
  { key: 'apply',       icon: '📝', label: 'Apply'         },
  { key: 'mastery',       icon: '⭐', label: 'Mastery'       },
  { key: 'correlations',  icon: '🔗', label: 'Correlations'  },
  { key: 'heatmap',       icon: '🟥', label: 'Heat Map'      },
  { key: 'annual-letter', icon: '📜', label: 'Annual Letter' },
  { key: 'achievements',  icon: '🏆', label: 'Achievements'  },
  { key: 'classroom',     icon: '🏫', label: 'Classroom'     },
  { key: 'timeline',     icon: '📅', label: 'Timeline'      },
  { key: 'benchmark',    icon: '📊', label: 'Benchmark'     },
  { key: 'mentor',       icon: '✉️', label: 'Mentor'        },
]

const MORE_SECTIONS = [
  {
    label: 'Learn',
    items: ['glossary', 'guide', 'correlations', 'focus', 'mentor', 'historical']
  },
  {
    label: 'Career',
    items: ['skills', 'mastery', 'objectives', 'apply', 'md', 'achievements', 'career-card', 'annual-letter', 'classroom']
  },
  {
    label: 'Analysis',
    items: ['archive', 'journal', 'timeline', 'benchmark', 'heatmap', 'reports']
  },
  {
    label: 'World',
    items: ['map', 'city', 'times']
  },
]

// Keys already shown as primary tabs — excluded from the More sheet
const PRIMARY_TAB_KEYS = new Set(PRIMARY_TABS.filter(t => t.key !== 'more').map(t => t.key))

export default function BottomNav({ current, onNav, onExit }) {
  const [showMore, setShowMore] = useState(false)
  const { state } = useStore()
  const unlocked = getUnlockedFeatures(state)
  const isNewPlayer = (state.daysPlayed || 0) < 3

  // Filter MORE_ITEMS: must be unlocked AND not already a primary tab
  const visibleMoreItems = MORE_ITEMS.filter(item => unlocked.has(item.key) && !PRIMARY_TAB_KEYS.has(item.key))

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
              className="lg:hidden fixed bottom-16 left-0 right-0 z-[95] bg-[#FCF8EE] border-t border-[#D9CDAC] rounded-t-2xl p-4 pb-safe"
            >
              <div className="w-10 h-1 bg-[#EBE0C6] rounded-full mx-auto mb-4" />
              <div className="flex items-center justify-between mb-3">
                <div className="text-micro text-[#586A5B] uppercase tracking-wider">More</div>
                {onExit && (
                  <button
                    onClick={() => { setShowMore(false); onExit() }}
                    className="text-micro text-[#A07D18] hover:text-[#876814] transition-colors flex items-center gap-1"
                  >
                    <span>←</span> Main menu
                  </button>
                )}
              </div>
              <div className="flex flex-col gap-4">
                {MORE_SECTIONS.map(section => {
                  const items = section.items
                    .map(key => visibleMoreItems.find(i => i.key === key))
                    .filter(Boolean)
                  if (items.length === 0) return null
                  return (
                    <div key={section.label}>
                      <div className="text-[10px] uppercase tracking-wider text-[#586A5B] px-2 py-1">{section.label}</div>
                      <div className="grid grid-cols-4 gap-1">
                        {items.map(item => (
                          <button
                            key={item.key}
                            onClick={() => handleMore(item.key)}
                            className={`flex flex-col items-center gap-1 p-2 rounded-lg transition-colors ${
                              current === item.key ? 'bg-[#A07D18]/20 text-[#A07D18]' : 'text-[#586A5B] hover:text-[#17271B] hover:bg-[#EBE0C6]'
                            }`}
                          >
                            <span className="text-xl">{item.icon}</span>
                            <span className="text-[10px] leading-tight text-center">{item.label}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )
                })}
                {isNewPlayer && (
                  <div className="text-[10px] text-[#718096] text-center pt-2 pb-1">
                    More features unlock as you progress
                  </div>
                )}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Bottom tab bar — only visible on mobile/tablet */}
      <div
        className="lg:hidden fixed bottom-0 left-0 right-0 z-[100] bg-[#FCF8EE] border-t border-[#D9CDAC]"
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
                  isActive ? 'text-[#A07D18]' : 'text-[#718096] hover:text-[#586A5B]'
                }`}
              >
                {isActive && tab.key !== 'more' && (
                  <span className="absolute top-0 left-1/2 -translate-x-1/2 w-6 h-0.5 bg-[#A07D18] rounded-full" />
                )}
                <span className="text-xl leading-none">{tab.icon}</span>
                <span className={`text-[10px] font-medium ${isActive ? 'text-[#A07D18]' : 'text-[#718096]'}`}>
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
