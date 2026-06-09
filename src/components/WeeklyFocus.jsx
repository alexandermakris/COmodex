import React, { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useStore } from '../state/store.jsx'
import { calendarFor } from '../state/calendar.js'

const FOCUS_AREAS = [
  {
    id: 'fundamentals',
    icon: '📊',
    title: 'Commodity Fundamentals',
    description: 'Deep-dive on supply and demand drivers for one commodity. Use the Research panel daily. Read every EIA and OPEC release carefully.',
    weeklyGoals: [
      'Use the Research panel at least once per day',
      'Write a 3-sentence thesis for every trade you open',
      'Check the Commodity Dossier for your chosen market',
      'Open the Intel Dashboard each morning before trading'
    ],
    colour: '#A07D18'
  },
  {
    id: 'risk_management',
    icon: '🛡️',
    title: 'Risk Management',
    description: 'Focus on position sizing, stop-losses, and portfolio-level risk. Every position this week must have a stop-loss defined before entry.',
    weeklyGoals: [
      'Set a stop-loss on every position before the market moves against you',
      'Keep maximum single position size below 15% of your book',
      'Check the Risk Dashboard every day',
      'Review your Psychology panel — are you holding losers too long?'
    ],
    colour: '#BE3A2B'
  },
  {
    id: 'macro_reading',
    icon: '🌐',
    title: 'Macro & Market Reading',
    description: 'Focus on reading the morning brief critically. Use "Break it down" every day. Understand what each variable means before you trade.',
    weeklyGoals: [
      'Use "Break it down" every morning before making any decision',
      'Check the Economic Cycle Meter daily',
      'Submit a forecast in the Forecast Game each Monday',
      'Read the CommodTimes each morning for macro context'
    ],
    colour: '#4299E1'
  },
  {
    id: 'event_trading',
    icon: '⚡',
    title: 'Event & Catalyst Trading',
    description: 'Prepare for scheduled events. Use the Catalyst Calendar. Position before events with a clear written thesis about the likely outcome.',
    weeklyGoals: [
      'Check the Catalyst Calendar every morning',
      'Position before at least one scheduled event with a written thesis',
      'Use the "Why this matters" section on every event card',
      'Review the economic surprise history in your Intel Dashboard'
    ],
    colour: '#F6AD55'
  },
  {
    id: 'career_strategy',
    icon: '🎯',
    title: 'Career Strategy',
    description: 'Focus on rank progression and career development. Review your objectives. Understand exactly what the MD needs to see to promote you.',
    weeklyGoals: [
      'Review your Rank Objectives panel at the start of the week',
      'Check your My Skills page — identify your weakest competency',
      'Visit the MD page for your weekly check-in',
      'Review the Career Guide for your current rank level'
    ],
    colour: '#1F7A43'
  }
]

export default function WeeklyFocus() {
  const { state, dispatch } = useStore()
  const [confirmed, setConfirmed] = useState(false)
  const [changing, setChanging] = useState(false)

  const cal = state.dayIndex ? calendarFor(state.dayIndex) : null
  const dayOfWeek = cal ? cal.dayOfWeek : 0 // 0=Mon ... 6=Sun
  const daysLeft = 7 - dayOfWeek

  const active = state.weeklyFocus

  const setFocus = (area) => {
    dispatch({ type: 'SET_WEEKLY_FOCUS', focus: { id: area.id, title: area.title, goals: area.weeklyGoals, colour: area.colour } })
    setConfirmed(true)
    setChanging(false)
    setTimeout(() => setConfirmed(false), 2500)
  }

  return (
    <div className="p-4 max-w-3xl mx-auto space-y-6">
      {/* Header */}
      <div>
        <div className="text-text-secondary text-micro uppercase tracking-wider">Learning</div>
        <div className="text-h font-semibold mt-1">Weekly Focus</div>
        <div className="text-data text-text-secondary mt-1">
          Pick one area to develop this week. Deliberate practice beats open-ended play.
          {cal && <span className="mono ml-2 text-micro">{daysLeft} day{daysLeft !== 1 ? 's' : ''} remaining this week</span>}
        </div>
      </div>

      {/* Active focus display */}
      <AnimatePresence>
        {active && !changing && (
          <motion.div
            key="active-focus"
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="card p-5 border-l-4"
            style={{ borderColor: active.colour || '#A07D18' }}
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex-1">
                <div className="text-micro uppercase tracking-wider mb-1" style={{ color: active.colour || '#A07D18' }}>
                  This week's focus
                </div>
                <div className="text-h font-semibold">{active.title}</div>
                <div className="mt-3 space-y-2">
                  {(active.goals || []).map((goal, i) => (
                    <div key={i} className="flex items-start gap-2 text-data text-text-secondary">
                      <span className="text-micro mt-0.5 flex-none" style={{ color: active.colour }}>◆</span>
                      <span>{goal}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
            <div className="mt-4 flex gap-2">
              <button onClick={() => setChanging(true)} className="btn text-micro">Change focus</button>
            </div>
          </motion.div>
        )}

        {confirmed && (
          <motion.div
            key="confirmed"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            className="card p-4 border border-profit/30 text-profit text-data text-center"
          >
            ✓ Weekly focus set. Good luck this week.
          </motion.div>
        )}
      </AnimatePresence>

      {/* Focus selector — shown when no active focus, or when changing */}
      {(!active || changing) && (
        <div className="space-y-3">
          {changing && (
            <div className="flex items-center justify-between">
              <div className="text-data text-text-secondary">Choose a new focus:</div>
              <button onClick={() => setChanging(false)} className="btn text-micro">Cancel</button>
            </div>
          )}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {FOCUS_AREAS.map(area => (
              <FocusCard key={area.id} area={area} onSelect={() => setFocus(area)} />
            ))}
          </div>
        </div>
      )}

      {/* Why this matters */}
      <div className="card p-4 bg-bg-secondary">
        <div className="text-micro uppercase tracking-wider text-text-secondary mb-2">Why weekly focus matters</div>
        <p className="text-data text-text-secondary leading-relaxed">
          Research on expertise development consistently shows that deliberate practice — practising with a specific goal and immediate feedback — produces faster improvement than open-ended experience.
          Setting a weekly focus forces you to pay attention to one area of your trading more than you naturally would.
          Over a career, the traders who improve fastest are those who identify their weaknesses and work on them systematically, not those who simply accumulate more trades.
        </p>
      </div>
    </div>
  )
}

function FocusCard({ area, onSelect }) {
  return (
    <motion.button
      onClick={onSelect}
      whileHover={{ scale: 1.01 }}
      whileTap={{ scale: 0.99 }}
      className="text-left card p-4 space-y-2 hover:border-[#A07D18]/50 transition-all w-full"
    >
      <div className="flex items-center gap-3">
        <span className="text-2xl">{area.icon}</span>
        <div>
          <div className="text-data font-semibold" style={{ color: area.colour }}>{area.title}</div>
        </div>
      </div>
      <div className="text-data text-text-secondary leading-relaxed text-sm">{area.description}</div>
      <div className="space-y-1 pt-1">
        {area.weeklyGoals.slice(0, 2).map((goal, i) => (
          <div key={i} className="text-micro text-text-secondary flex items-start gap-1.5">
            <span style={{ color: area.colour }} className="flex-none mt-0.5">·</span>
            <span>{goal}</span>
          </div>
        ))}
        {area.weeklyGoals.length > 2 && (
          <div className="text-micro text-text-secondary opacity-60">+{area.weeklyGoals.length - 2} more goals</div>
        )}
      </div>
      <div className="text-micro font-semibold mt-2" style={{ color: area.colour }}>Set this focus →</div>
    </motion.button>
  )
}
