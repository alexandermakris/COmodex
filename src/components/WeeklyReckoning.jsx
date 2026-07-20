import React, { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useStore, totalEquity } from '../state/store.jsx'
import { rankById } from '../engine/ranks.js'
import { cohortProgress, nextRankAfter } from '../engine/cohortPromotion.js'
import { CITIES } from '../data/cities.js'
import { calendarFor } from '../state/calendar.js'

// Animated number counter
function Counter({ target, duration = 1800, prefix = '$' }) {
  const [value, setValue] = useState(0)
  useEffect(() => {
    const start = Date.now()
    const tick = () => {
      const elapsed = Date.now() - start
      const progress = Math.min(elapsed / duration, 1)
      // Ease out cubic
      const eased = 1 - Math.pow(1 - progress, 3)
      setValue(Math.round(target * eased))
      if (progress < 1) requestAnimationFrame(tick)
    }
    requestAnimationFrame(tick)
  }, [target, duration])

  const pos = target >= 0
  return (
    <span className={pos ? 'text-[#48BB78]' : 'text-[#FC8181]'}>
      {pos ? '+' : '-'}{prefix}{Math.abs(value).toLocaleString()}
    </span>
  )
}

const BEAT_DURATION = 600  // ms between beats auto-advancing

export default function WeeklyReckoning() {
  const { state, dispatch } = useStore()
  const [beat, setBeat] = useState(0)
  const [done, setDone] = useState(false)

  const equity = totalEquity(state)
  const weekPnL = equity - (state.weekStartEquity || equity)
  const weekPct = state.weekStartEquity > 0 ? weekPnL / state.weekStartEquity : 0
  const rank = rankById(state.rank)
  const prog = cohortProgress(state)
  const nx = nextRankAfter(state.rank)

  // Determine thesis accuracy
  const thesis = state.weeklyThesis || ''
  const hasThesis = thesis.length >= 20

  // Check if the position opened this week was profitable
  const weekTrades = (state.closedTrades || []).filter(t =>
    t.exitDay >= state.dayIndex - 5 && t.exitDay <= state.dayIndex
  )
  const weekOpenPos = state.positions || []
  const thesisSupported = weekPnL > 0  // simplified — could use variable check

  // Marcus Webb
  const marcusWebb = (state.rivals || []).find(r => r.name === 'Marcus Webb')
  const marcusPnL = marcusWebb ? (marcusWebb.cash || 0) - (state.initialCash || 50000) : 0
  const playerAhead = weekPnL > (marcusWebb?.weekPnL || 0)

  // Price movements this week
  const weekMoves = Object.entries(state.prices || {}).map(([id, price]) => {
    const startPrice = state.weekStartPrices?.[id] || price
    const chg = (price - startPrice) / startPrice
    return { id, chg, price }
  }).sort((a, b) => Math.abs(b.chg) - Math.abs(a.chg))

  // City name
  const cityName = CITIES[state.cityId]?.name || 'London'

  // Mentor quote based on performance
  const mentorQuote = (() => {
    if (weekPnL > 5000) return "That's how it's done. Write up what you got right — it'll sharpen the next call."
    if (weekPnL > 0) return "A winning week. The discipline showed. Keep that process."
    if (weekPnL > -2000) return "Small loss. The analysis wasn't wrong — the market just needed more time."
    return "Painful week. Don't carry it into Monday. Review the thesis, not the P&L."
  })()

  // Next week teaser
  const upcomingEvent = state.calendar?.upcoming?.find(e => e.daysAway <= 7)
  const nextWeekTeaser = upcomingEvent
    ? `Next week: ${upcomingEvent.title} — ${upcomingEvent.daysAway} days out. Position accordingly.`
    : weekPnL > 0
    ? "The market doesn't give away two weeks in a row. Stay sharp."
    : "The edge comes back when the process is right. Monday is a fresh book."

  const handleNext = () => {
    dispatch({ type: 'CONFIRM_WEEKLY_RECKONING' })
  }

  // Total beats: 0=title, 1=markets, 2=pnl, 3=thesis, 4=rival, 5=mentor, 6=next, 7=cta
  const TOTAL_BEATS = 7

  const nextBeat = () => {
    setBeat(b => Math.min(b + 1, TOTAL_BEATS))
  }

  const COMMODITY_COLOURS = {
    CRUDE: '#E8A838', NATGAS: '#63B3ED', GOLD: '#C8A84B', COPPER: '#FC8181', WHEAT: '#68D391'
  }

  return (
    <div className="min-h-screen bg-[#0A0E1A] flex flex-col items-center justify-center px-6 py-8"
      onClick={beat < TOTAL_BEATS ? nextBeat : undefined}
      style={{ cursor: beat < TOTAL_BEATS ? 'pointer' : 'default' }}
    >
      <div className="w-full max-w-lg space-y-8">

        {/* Beat 0: Title */}
        <AnimatePresence>
          {beat >= 0 && (
            <motion.div
              initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
              className="text-center space-y-2"
            >
              <div className="text-[10px] tracking-[0.4em] text-[#A0AEC0] uppercase font-sans">
                Week {Math.floor((state.dayIndex - 365) / 7) + 1} · {cityName}
              </div>
              <h1 className="font-serif text-5xl font-bold text-[#F7FAFC] tracking-tight">
                Friday Close
              </h1>
              <div className="text-[12px] text-[#A0AEC0] font-mono">
                {new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}
              </div>
              {beat === 0 && (
                <motion.div
                  initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.8 }}
                  className="text-[10px] text-[#A0AEC0]/50 mt-4 animate-pulse"
                >
                  Tap to reveal
                </motion.div>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Beat 1: Market movements */}
        <AnimatePresence>
          {beat >= 1 && (
            <motion.div
              initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              className="rounded-xl border border-[#2D3748] bg-[#111827] p-4 space-y-3"
            >
              <div className="text-[10px] text-[#A0AEC0] uppercase tracking-widest font-mono">The week in markets</div>
              <div className="space-y-2">
                {weekMoves.slice(0, 5).map(({ id, chg }) => (
                  <div key={id} className="flex items-center justify-between">
                    <span className="text-[12px] font-mono" style={{ color: COMMODITY_COLOURS[id] || '#A0AEC0' }}>{id}</span>
                    <div className="flex-1 mx-3 h-px bg-[#2D3748]" />
                    <span className={`text-[13px] font-mono font-semibold ${chg >= 0 ? 'text-[#48BB78]' : 'text-[#FC8181]'}`}>
                      {chg >= 0 ? '+' : ''}{(chg * 100).toFixed(1)}%
                    </span>
                  </div>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Beat 2: P&L */}
        <AnimatePresence>
          {beat >= 2 && (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.5 }}
              className="text-center space-y-2"
            >
              <div className="text-[10px] text-[#A0AEC0] uppercase tracking-widest font-mono">Week P&L</div>
              <div className="font-serif text-6xl font-bold leading-none">
                <Counter target={weekPnL} />
              </div>
              <div className={`text-[14px] font-mono ${weekPct >= 0 ? 'text-[#48BB78]' : 'text-[#FC8181]'}`}>
                {weekPct >= 0 ? '+' : ''}{(weekPct * 100).toFixed(2)}% on the book
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Beat 3: Thesis verdict */}
        <AnimatePresence>
          {beat >= 3 && hasThesis && (
            <motion.div
              initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              className={`rounded-xl border-2 p-5 space-y-2 ${
                thesisSupported
                  ? 'border-[#48BB78]/50 bg-[#48BB78]/8'
                  : 'border-[#FC8181]/50 bg-[#FC8181]/8'
              }`}
            >
              <div className={`font-serif text-xl font-bold ${thesisSupported ? 'text-[#48BB78]' : 'text-[#FC8181]'}`}>
                {thesisSupported ? '✓ Thesis Confirmed' : '✗ Thesis Challenged'}
              </div>
              <p className="text-[12px] text-[#A0AEC0] italic leading-relaxed line-clamp-2">
                "{thesis}"
              </p>
              <div className="text-[11px] text-[#A0AEC0]/70">
                {thesisSupported
                  ? 'The market moved with your analysis. Your framework holds.'
                  : 'The market disagreed. Review what the variables were saying.'
                }
              </div>
            </motion.div>
          )}
          {beat >= 3 && !hasThesis && (
            <motion.div
              initial={{ opacity: 0 }} animate={{ opacity: 1 }}
              className="rounded-xl border border-dashed border-[#2D3748] p-4 text-center"
            >
              <div className="text-[12px] text-[#A0AEC0]">No thesis written this week.</div>
              <div className="text-[10px] text-[#A0AEC0]/60 mt-1">Writing a thesis before the week doubles your learning rate.</div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Beat 4: vs Marcus Webb */}
        <AnimatePresence>
          {beat >= 4 && (
            <motion.div
              initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              className="rounded-xl border border-[#2D3748] bg-[#111827] p-4"
            >
              <div className="text-[10px] text-[#A0AEC0] uppercase tracking-widest font-mono mb-3">Desk performance</div>
              <div className="flex items-center justify-between gap-4">
                <div className="text-center flex-1">
                  <div className="text-[10px] text-[#A0AEC0] mb-1">You</div>
                  <div className={`font-serif text-xl font-bold ${weekPnL >= 0 ? 'text-[#48BB78]' : 'text-[#FC8181]'}`}>
                    {weekPnL >= 0 ? '+' : ''}${Math.round(weekPnL).toLocaleString()}
                  </div>
                </div>
                <div className="text-[#A0AEC0] font-serif text-lg">vs</div>
                <div className="text-center flex-1">
                  <div className="text-[10px] text-[#A0AEC0] mb-1">Marcus Webb</div>
                  <div className="font-serif text-xl font-bold text-[#A0AEC0]">
                    {marcusWebb ? `+$${Math.round(Math.abs((marcusWebb.cash || state.initialCash) - state.initialCash) * 0.02).toLocaleString()}` : '—'}
                  </div>
                </div>
              </div>
              <div className={`text-center text-[11px] mt-2 ${playerAhead ? 'text-[#48BB78]' : 'text-[#FC8181]'}`}>
                {playerAhead ? 'You beat Webb this week.' : 'Webb wins this week.'}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Beat 5: Mentor */}
        <AnimatePresence>
          {beat >= 5 && (
            <motion.div
              initial={{ opacity: 0 }} animate={{ opacity: 1 }}
              transition={{ duration: 0.6 }}
              className="text-center"
            >
              <p className="font-serif text-[16px] text-[#F7FAFC]/80 italic leading-relaxed">
                "{mentorQuote}"
              </p>
              <div className="text-[10px] text-[#A0AEC0]/50 mt-2">— Your mentor</div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Beat 6: Rank progress + next week */}
        <AnimatePresence>
          {beat >= 6 && (
            <motion.div
              initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              className="space-y-3"
            >
              {/* Rank progress bar */}
              <div className="rounded-xl border border-[#2D3748] bg-[#111827] p-4">
                <div className="flex justify-between text-[10px] text-[#A0AEC0] mb-2">
                  <span className="font-mono uppercase tracking-wider">{rank.label}</span>
                  {nx && <span className="font-mono">→ {nx.label}</span>}
                </div>
                <div className="h-1.5 rounded-full bg-[#0A0E1A] overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${prog.fraction * 100}%` }}
                    transition={{ duration: 1, ease: 'easeOut' }}
                    className="h-full rounded-full bg-[#C8A84B]"
                  />
                </div>
                <div className="text-[10px] text-[#A0AEC0]/60 mt-1.5 font-mono">{prog.label}</div>
              </div>

              {/* Next week teaser */}
              <div className="rounded-xl border border-[#C8A84B]/30 bg-[#C8A84B]/5 p-4">
                <div className="text-[10px] text-[#C8A84B]/70 uppercase tracking-widest font-mono mb-1">Next week</div>
                <p className="font-serif text-[14px] text-[#F7FAFC]/80 leading-snug">{nextWeekTeaser}</p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Beat 7: CTA */}
        <AnimatePresence>
          {beat >= 7 && (
            <motion.div
              initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
            >
              <button
                onClick={handleNext}
                className="w-full py-4 rounded-xl font-serif text-lg font-bold text-[#0A0E1A] bg-[#F7FAFC] hover:bg-[#E2E8F0] transition-all tracking-wide"
              >
                Face Next Week →
              </button>
            </motion.div>
          )}
        </AnimatePresence>

      </div>
    </div>
  )
}
