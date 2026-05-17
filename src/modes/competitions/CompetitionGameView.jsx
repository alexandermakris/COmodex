import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { StoreProvider, useStore, totalEquity } from '../../state/store.jsx'
import DailyLoop from '../../components/DailyLoop.jsx'
import BreakingNews from '../../components/BreakingNews.jsx'
import { fmtUSD } from '../../utils/format.js'
import { FORMAT_LABEL } from './scenarios/index.js'
import {
  COMPETITION_START_DAY,
  competitionStatus,
  maxAllowedCompetitionDay,
  saveCompetitionCareer,
  loadCompetitionMeta,
  saveCompetitionMeta,
  isPlayerEliminated,
  competitionLeaderboard,
} from './competitionState.js'

// ─── Format middleware ────────────────────────────────────────────────────────
// Returns a middleware fn that gates dispatches based on the scenario's format.
// All-In: a single position for the whole contest.
// Pairs Week: every new directional open must alternate side (long/short) so the
// open book stays within ±1 of balance. Spreads pass through (they are pairs);
// naked options are blocked.

function buildFormatMiddleware(scenario) {
  if (scenario.format === 'all-in') {
    const tradeOpenActions = new Set(['OPEN_POSITION', 'OPEN_SPREAD', 'OPEN_OPTION'])
    return (action, state) => {
      if (!tradeOpenActions.has(action?.type)) return action
      const haveOpen = (state.positions || []).length > 0
      const haveClosed = (state.closedTrades || []).length > 0
      if (haveOpen || haveClosed) return false
      return action
    }
  }

  if (scenario.format === 'pairs-week') {
    return (action, state) => {
      if (action?.type === 'OPEN_OPTION') return false  // single-sided, not a pair
      if (action?.type !== 'OPEN_POSITION') return action
      const dir = action.payload?.direction
      if (dir !== 'long' && dir !== 'short') return action
      let longs = 0, shorts = 0
      for (const p of (state.positions || [])) {
        if (p.type === 'spread' || p.type === 'option') continue
        if (p.direction === 'long') longs++
        else if (p.direction === 'short') shorts++
      }
      const nextLongs = longs + (dir === 'long' ? 1 : 0)
      const nextShorts = shorts + (dir === 'short' ? 1 : 0)
      if (Math.abs(nextLongs - nextShorts) > 1) return false
      return action
    }
  }

  return null
}

// ─── Header ───────────────────────────────────────────────────────────────────

function pairsImbalance(state) {
  let longs = 0, shorts = 0
  for (const p of (state.positions || [])) {
    if (p.type === 'spread' || p.type === 'option') continue
    if (p.direction === 'long') longs++
    else if (p.direction === 'short') shorts++
  }
  return { longs, shorts, diff: longs - shorts }
}

function ScenarioBanner({ scenario, onExit, dayInComp, meta }) {
  const { state } = useStore()
  const equity = totalEquity(state)
  const initial = state.initialCash || 50_000
  const pnl = equity - initial
  const pnlPositive = pnl >= 0
  const formatLabel = FORMAT_LABEL[scenario.format]
  const allInLocked =
    scenario.format === 'all-in' &&
    ((state.positions?.length || 0) > 0 || (state.closedTrades?.length || 0) > 0)
  const pairs = scenario.format === 'pairs-week' ? pairsImbalance(state) : null
  const target = scenario.speedrunTargetEquity || 100_000
  const speedrunProgress = scenario.format === 'speedrun' ? Math.min(1, Math.max(0, (equity - initial) / (target - initial))) : null
  const inverse = scenario.format === 'inverse-week'
  // Inverse Week: losses help, so colour P&L green when negative.
  const pnlGood = inverse ? !pnlPositive : pnlPositive

  return (
    <div className="w-full bg-[#0A0E1A] border-b border-[#C8A84B]/20 sticky top-0 z-40 shadow-2xl">
      <div className="flex items-center justify-between px-4 pt-3 pb-2 gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <button
            onClick={onExit}
            className="text-[#C8A84B]/60 hover:text-[#C8A84B] text-sm transition-colors flex items-center gap-1 group shrink-0"
            title="Exit competition"
          >
            <span className="group-hover:-translate-x-0.5 transition-transform inline-block">←</span>
            <span className="hidden sm:inline">Competitions</span>
          </button>
          <div className="w-px h-5 bg-[#C8A84B]/20 shrink-0" />
          <div className="min-w-0">
            <div
              className="font-serif text-[#C8A84B] tracking-[0.15em] uppercase leading-none flex items-center gap-2"
              style={{ fontFamily: "'Playfair Display', Georgia, serif", fontSize: 'clamp(0.85rem, 2vw, 1.05rem)' }}
            >
              <span className="truncate">{scenario.title}</span>
              <span className="text-[9px] tracking-widest normal-case px-1.5 py-0.5 rounded bg-[#C8A84B]/10 border border-[#C8A84B]/30 text-[#C8A84B] shrink-0">
                {formatLabel}
              </span>
            </div>
            <div className="text-[10px] text-[#C8A84B]/50 tracking-widest uppercase mt-0.5">
              Day {dayInComp} of {scenario.durationDays}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <div className="hidden md:flex flex-col items-end">
            <div className="text-[11px] text-[#8899AA] uppercase tracking-widest">Equity</div>
            <div className="flex items-baseline gap-2 mt-0.5">
              <span className="font-mono text-white text-base font-semibold">{fmtUSD(equity, { decimals: 0 })}</span>
              <span className={`font-mono text-xs ${pnlGood ? 'text-emerald-400' : 'text-red-400'}`}>
                {pnlPositive ? '+' : ''}{fmtUSD(pnl, { decimals: 0 })}
              </span>
            </div>
          </div>
        </div>
      </div>

      {allInLocked && (
        <div className="px-4 py-1.5 bg-amber-500/10 border-t border-amber-400/30 text-[11px] text-amber-300 text-center">
          <span className="font-semibold tracking-wider uppercase mr-2">All-In · Locked</span>
          Your call is in. No second trades — let it ride to the close.
        </div>
      )}

      {scenario.format === 'lms' && !meta.eliminated && (
        <div className="px-4 py-1.5 bg-rose-500/5 border-t border-rose-400/20 text-[11px] text-rose-300/90 text-center">
          <span className="font-semibold tracking-wider uppercase mr-2">Last Man Standing</span>
          Bottom 10% eliminated at the end of each day. Stay above the line.
        </div>
      )}

      {scenario.format === 'time-travel' && (
        <div className="px-4 py-1.5 bg-sky-500/5 border-t border-sky-400/20 text-[11px] text-sky-300/90 text-center">
          <span className="font-semibold tracking-wider uppercase mr-2">Time Travel</span>
          Real headlines fire on the real days. Trade history as it actually played out.
        </div>
      )}

      {scenario.format === 'inverse-week' && (
        <div className="px-4 py-1.5 bg-fuchsia-500/10 border-t border-fuchsia-400/30 text-[11px] text-fuchsia-300 text-center">
          <span className="font-semibold tracking-wider uppercase mr-2">Inverse · Lowest wins</span>
          P&amp;L is scored backwards. Profit pushes you down; losses pull you up. $0 floor — you can&apos;t go below.
        </div>
      )}

      {scenario.format === 'pairs-week' && pairs && (
        <div className={`px-4 py-1.5 border-t text-[11px] text-center ${
          pairs.diff === 0
            ? 'bg-indigo-500/5 border-indigo-400/20 text-indigo-300/90'
            : 'bg-amber-500/10 border-amber-400/30 text-amber-300'
        }`}>
          <span className="font-semibold tracking-wider uppercase mr-2">
            {pairs.diff === 0 ? 'Pairs · Balanced' : 'Pairs · Unpaired leg'}
          </span>
          {pairs.diff === 0
            ? 'Book is paired. Either side opens the next leg.'
            : pairs.diff > 0
              ? 'Open longs exceed shorts. Your next opening must be a SHORT (or a spread).'
              : 'Open shorts exceed longs. Your next opening must be a LONG (or a spread).'}
        </div>
      )}

      {scenario.format === 'speedrun' && (
        <div className="px-4 py-1.5 bg-lime-500/8 border-t border-lime-400/30 text-[11px] text-lime-300 text-center">
          <span className="font-semibold tracking-wider uppercase mr-2">Speedrun · Race to {fmtUSD(target, { decimals: 0 })}</span>
          {fmtUSD(equity, { decimals: 0 })} so far — {Math.round(speedrunProgress * 100)}% of the way. First to the target wins.
        </div>
      )}
    </div>
  )
}

// ─── Date-lock overlay ────────────────────────────────────────────────────────

function DateLockOverlay({ onClose, scenario }) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
    >
      <motion.div
        initial={{ scale: 0.92, opacity: 0, y: 20 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        exit={{ scale: 0.95, opacity: 0, y: 10 }}
        transition={{ type: 'spring', stiffness: 300, damping: 25 }}
        className="w-full max-w-sm bg-[#0D1220] border border-[#C8A84B]/30 rounded-2xl p-8 text-center shadow-2xl"
      >
        <div className="font-serif text-5xl text-[#C8A84B] mx-auto mb-4 select-none" style={{ fontFamily: "'Playfair Display', Georgia, serif" }}>⏳</div>
        <h2 className="font-serif text-[#C8A84B] text-xl mb-2" style={{ fontFamily: "'Playfair Display', Georgia, serif" }}>
          Today's session closed
        </h2>
        <p className="text-[#8899AA] text-sm leading-relaxed mb-6">
          {scenario.title} is date-locked. Come back tomorrow for the next day of trading.
        </p>
        <button
          onClick={onClose}
          className="w-full py-2.5 rounded-xl bg-[#C8A84B]/15 border border-[#C8A84B]/40 text-[#C8A84B] text-sm font-semibold hover:bg-[#C8A84B]/25 transition-colors"
        >
          Got it
        </button>
      </motion.div>
    </motion.div>
  )
}

// ─── Inner view (lives inside StoreProvider) ──────────────────────────────────

function CompetitionGameInner({ scenario, onExit, onFinish }) {
  const { state, dispatch } = useStore()
  const [showDateLock, setShowDateLock] = useState(false)
  const [meta, setMeta] = useState(() => loadCompetitionMeta(scenario.id))
  const [breakingHistoricalEvent, setBreakingHistoricalEvent] = useState(null)
  const prevDayRef = useRef(state.dayIndex)
  const firedEventDaysRef = useRef(new Set(meta.firedHistoricalDays || []))
  const saveTimerRef = useRef(null)

  const dayInComp = Math.max(0, state.dayIndex - COMPETITION_START_DAY)
  const status = competitionStatus(scenario)

  // Persist save (debounced)
  useEffect(() => {
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current)
    saveTimerRef.current = setTimeout(() => {
      saveCompetitionCareer(scenario.id, state)
    }, 800)
    return () => clearTimeout(saveTimerRef.current)
  }, [state, scenario.id])

  // End-of-day checks: date-lock, LMS elimination, completion
  useEffect(() => {
    if (state.dayIndex === prevDayRef.current) return
    prevDayRef.current = state.dayIndex

    const equity = totalEquity(state)
    const inCompDay = state.dayIndex - COMPETITION_START_DAY

    // 1. Date-lock — can't advance past today's calendar day
    const maxDay = maxAllowedCompetitionDay(scenario)
    if (inCompDay > maxDay) {
      setShowDateLock(true)
    }

    // 2. Reached scenario duration → finished
    if (inCompDay >= scenario.durationDays) {
      const updated = { ...meta, finished: true, finalEquity: Math.round(equity), finishedAt: Date.now() }
      setMeta(updated)
      saveCompetitionMeta(scenario.id, updated)
      onFinish(updated)
      return
    }

    // 3. LMS elimination check (only if at least day 1 complete)
    if (scenario.format === 'lms' && inCompDay >= 1 && !meta.eliminated) {
      if (isPlayerEliminated(scenario, equity, inCompDay)) {
        const updated = { ...meta, eliminated: true, eliminatedAtDay: inCompDay, finalEquity: Math.round(equity), finishedAt: Date.now() }
        setMeta(updated)
        saveCompetitionMeta(scenario.id, updated)
        onFinish(updated)
      }
    }
  }, [state.dayIndex])

  // Speedrun: end as soon as the player hits the target equity. We check on
  // every state change (not just day rollover) so the win triggers immediately.
  useEffect(() => {
    if (scenario.format !== 'speedrun') return
    if (meta.finished || meta.eliminated) return
    const target = scenario.speedrunTargetEquity || 100_000
    const equity = totalEquity(state)
    if (equity >= target) {
      const updated = {
        ...meta,
        finished: true,
        speedrunWin: true,
        speedrunDay: dayInComp,
        finalEquity: Math.round(equity),
        finishedAt: Date.now(),
      }
      setMeta(updated)
      saveCompetitionMeta(scenario.id, updated)
      onFinish(updated)
    }
  }, [state.cash, state.positions, state.prices, state.dayIndex])

  // Also: scenario has ended in real-time → push to finish
  useEffect(() => {
    if (status.state === 'ended' && !meta.finished && !meta.eliminated) {
      const equity = totalEquity(state)
      const updated = { ...meta, finished: true, finalEquity: Math.round(equity), finishedAt: Date.now() }
      setMeta(updated)
      saveCompetitionMeta(scenario.id, updated)
      onFinish(updated)
    }
  }, [])

  // Time Travel: fire the historical headline + apply its price impact on the
  // matching day. Once-per-day, tracked in meta so refreshes don't re-fire.
  useEffect(() => {
    if (scenario.format !== 'time-travel') return
    if (!scenario.historicalEvents?.length) return
    if (dayInComp < 1) return
    const todays = scenario.historicalEvents.filter(e => e.day === dayInComp)
    if (todays.length === 0) return
    const ev = todays[0]
    if (firedEventDaysRef.current.has(dayInComp)) return
    firedEventDaysRef.current.add(dayInComp)

    dispatch({
      type: 'APPLY_EVENT',
      result: {
        priceImpact: { [ev.commodityId]: ev.priceImpact || 0 },
        log: `${ev.title} — ${ev.description}`,
      },
      source: `time-travel-${scenario.id}-day${dayInComp}`,
    })
    setBreakingHistoricalEvent({
      title: ev.title,
      headline: ev.description,
      category: Math.abs(ev.priceImpact || 0) >= 0.2 ? 'extreme' : 'major',
      educational: ev.educational,
    })

    const updated = {
      ...meta,
      firedHistoricalDays: Array.from(firedEventDaysRef.current),
    }
    setMeta(updated)
    saveCompetitionMeta(scenario.id, updated)
  }, [dayInComp, scenario.id])

  return (
    <div className="relative min-h-screen bg-[#0A0E1A]">
      <ScenarioBanner
        scenario={scenario}
        onExit={onExit}
        dayInComp={dayInComp}
        meta={meta}
      />

      <AnimatePresence>
        {showDateLock && (
          <DateLockOverlay scenario={scenario} onClose={() => setShowDateLock(false)} />
        )}
      </AnimatePresence>

      {breakingHistoricalEvent && (
        <BreakingNews
          event={breakingHistoricalEvent}
          onDismiss={() => setBreakingHistoricalEvent(null)}
        />
      )}

      <DailyLoop onExit={onExit} />
    </div>
  )
}

// ─── Root with StoreProvider + middleware ─────────────────────────────────────

export default function CompetitionGameView({ scenario, initialState, onExit, onFinish }) {
  const middleware = useMemo(() => buildFormatMiddleware(scenario), [scenario.id])

  return (
    <StoreProvider initial={initialState} middleware={middleware}>
      <CompetitionGameInner scenario={scenario} onExit={onExit} onFinish={onFinish} />
    </StoreProvider>
  )
}
