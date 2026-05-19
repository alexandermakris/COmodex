import React, { useEffect, useMemo, useRef, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { StoreProvider, useStore, totalEquity } from '../../state/store.jsx'
import BreakingNews from '../../components/BreakingNews.jsx'
import CompetitionDesk from './CompetitionDesk.jsx'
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
} from './competitionState.js'
import {
  gold, surface, text as ink, status as st, type as type_, cls,
} from '../../styles/tokens.js'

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

// Format-specific contextual banner shown directly under the header.
// Sentence case, generous padding, no all-caps tracking-widest.
function FormatBanner({ scenario, state, meta, allInLocked, target, equity }) {
  if (allInLocked) {
    return (
      <Banner
        accent="#F6AD55"
        title="All-in · locked"
        body="Your call is in. No second trades — let it ride to the close."
      />
    )
  }
  if (scenario.format === 'lms' && !meta.eliminated) {
    return (
      <Banner
        accent="#FC8181"
        title="Last man standing"
        body="Bottom 10% eliminated at the end of each day. Stay above the line."
      />
    )
  }
  if (scenario.format === 'time-travel') {
    return (
      <Banner
        accent="#63B3ED"
        title="Time travel"
        body="Real headlines fire on the real days. Trade history as it actually played out."
      />
    )
  }
  if (scenario.format === 'inverse-week') {
    return (
      <Banner
        accent="#F687B3"
        title="Inverse · lowest wins"
        body="P&L is scored backwards. Profit pushes you down; losses pull you up. $0 floor — you can't go below."
      />
    )
  }
  if (scenario.format === 'pairs-week') {
    const pairs = pairsImbalance(state)
    return (
      <Banner
        accent={pairs.diff === 0 ? '#A78BFA' : '#F6AD55'}
        title={pairs.diff === 0 ? 'Pairs · balanced' : 'Pairs · unpaired leg'}
        body={
          pairs.diff === 0
            ? 'Book is paired. Either side opens the next leg.'
            : pairs.diff > 0
            ? 'Open longs exceed shorts. Your next opening must be a short (or a spread).'
            : 'Open shorts exceed longs. Your next opening must be a long (or a spread).'
        }
      />
    )
  }
  if (scenario.format === 'speedrun' && target) {
    const progress = Math.min(1, Math.max(0, (equity - initial) / (target - initial)))
    return (
      <Banner
        accent="#A3E635"
        title={`Speedrun · race to ${fmtUSD(target, { decimals: 0 })}`}
        body={`${fmtUSD(equity, { decimals: 0 })} so far — ${Math.round(progress * 100)}% of the way. First to the target wins.`}
      />
    )
  }
  return null
}

function Banner({ accent, title, body }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: -4 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="px-5 py-3 border-t flex items-center justify-center gap-3 text-[13px] flex-wrap"
      style={{
        background: `${accent}10`,
        borderColor: `${accent}33`,
        color: accent,
      }}
    >
      <span className="font-semibold">{title}</span>
      <span style={{ color: ink.body }}>{body}</span>
    </motion.div>
  )
}

// FormatBanner wrapper that has access to store — needed for pairs imbalance.
function FormatBannerWrapper({ scenario, meta, allInLocked, target }) {
  const { state } = useStore()
  const equity = totalEquity(state)
  return (
    <FormatBanner
      scenario={scenario}
      state={state}
      meta={meta}
      allInLocked={allInLocked}
      target={target}
      equity={equity}
      dayInComp={Math.max(0, state.dayIndex - COMPETITION_START_DAY)}
    />
  )
}

// ─── Date-lock overlay ────────────────────────────────────────────────────────

function DateLockOverlay({ onClose, scenario }) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-md p-4"
    >
      <motion.div
        initial={{ scale: 0.92, opacity: 0, y: 16 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        exit={{ scale: 0.95, opacity: 0, y: 10 }}
        transition={{ type: 'spring', stiffness: 280, damping: 24 }}
        className="w-full max-w-sm rounded-3xl p-9 text-center"
        style={{
          background: `linear-gradient(180deg, ${surface.warm} 0%, ${surface.raised} 100%)`,
          border: `1px solid ${gold.edge}`,
          boxShadow: '0 24px 60px -16px rgba(0,0,0,0.7), 0 0 0 1px rgba(200,168,75,0.10) inset',
        }}
      >
        <div
          className="mx-auto mb-5 select-none"
          style={{
            fontFamily: type_.serif,
            fontSize: 56,
            color: gold.base,
            lineHeight: 1,
          }}
        >
          ⏳
        </div>
        <h2
          className="mb-3"
          style={{
            color: gold.base,
            fontFamily: type_.serif,
            fontSize: 24,
            fontWeight: 500,
            letterSpacing: '-0.01em',
          }}
        >
          Today's session closed
        </h2>
        <p className="mb-7" style={{ color: ink.body, fontSize: 14, lineHeight: 1.55 }}>
          {scenario.title} is date-locked. Come back tomorrow for the next day of trading.
        </p>
        <motion.button
          onClick={onClose}
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.97 }}
          className={cls.ctaPrimary + ' w-full'}
        >
          Got it
        </motion.button>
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
  const equity = totalEquity(state)
  const positions = state.positions || []
  const closed = state.closedTrades || []
  const allInLocked =
    scenario.format === 'all-in' && (positions.length > 0 || closed.length > 0)
  const target = scenario.format === 'speedrun' ? (scenario.speedrunTargetEquity || 100_000) : null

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

    const eq = totalEquity(state)
    const inCompDay = state.dayIndex - COMPETITION_START_DAY

    // 1. Date-lock — can't advance past today's calendar day
    const maxDay = maxAllowedCompetitionDay(scenario)
    if (inCompDay > maxDay) {
      setShowDateLock(true)
    }

    // 2. Reached scenario duration → finished
    if (inCompDay >= scenario.durationDays) {
      const updated = { ...meta, finished: true, finalEquity: Math.round(eq), finishedAt: Date.now() }
      setMeta(updated)
      saveCompetitionMeta(scenario.id, updated)
      onFinish(updated)
      return
    }

    // 3. LMS elimination check (only if at least day 1 complete)
    if (scenario.format === 'lms' && inCompDay >= 1 && !meta.eliminated) {
      if (isPlayerEliminated(scenario, eq, inCompDay)) {
        const updated = { ...meta, eliminated: true, eliminatedAtDay: inCompDay, finalEquity: Math.round(eq), finishedAt: Date.now() }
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
    const goal = scenario.speedrunTargetEquity || 100_000
    const eq = totalEquity(state)
    if (eq >= goal) {
      const updated = {
        ...meta,
        finished: true,
        speedrunWin: true,
        speedrunDay: dayInComp,
        finalEquity: Math.round(eq),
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
      const eq = totalEquity(state)
      const updated = { ...meta, finished: true, finalEquity: Math.round(eq), finishedAt: Date.now() }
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
    <div className={cls.page + ' relative'}>
      {/* Header — sticky, glassy, gold-accented */}
      <div
        className="sticky top-0 z-40"
        style={{
          background: `${surface.deep}E6`,
          backdropFilter: 'blur(14px)',
          WebkitBackdropFilter: 'blur(14px)',
          borderBottom: `1px solid ${surface.borderHi}`,
        }}
      >
        <div className="max-w-6xl mx-auto flex items-center justify-between px-4 sm:px-6 py-3.5 gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <motion.button
              onClick={onExit}
              whileHover={{ x: -2 }}
              transition={{ type: 'spring', stiffness: 360, damping: 22 }}
              className="text-sm font-medium flex items-center gap-1.5 shrink-0"
              style={{ color: ink.muted }}
              onMouseEnter={e => (e.currentTarget.style.color = gold.warm)}
              onMouseLeave={e => (e.currentTarget.style.color = ink.muted)}
              title="Exit competition"
            >
              <span>←</span>
              <span className="hidden sm:inline">Competitions</span>
            </motion.button>
            <div className="w-px h-6 shrink-0" style={{ background: surface.borderHi }} />
            <div className="min-w-0">
              <div
                className="truncate flex items-center gap-2.5"
                style={{
                  color: ink.hi,
                  fontFamily: type_.serif,
                  fontSize: 'clamp(1rem, 2.4vw, 1.25rem)',
                  fontWeight: 500,
                  letterSpacing: '-0.01em',
                  lineHeight: 1.1,
                }}
              >
                <span className="truncate">{scenario.title}</span>
                <span
                  className="px-2 py-0.5 rounded-full text-[10px] font-medium shrink-0"
                  style={{
                    color: gold.warm,
                    background: gold.faint,
                    border: `1px solid ${gold.edge}`,
                    letterSpacing: '0.04em',
                  }}
                >
                  {FORMAT_LABEL[scenario.format]}
                </span>
              </div>
              <div className="text-[12px] mt-0.5" style={{ color: ink.faint }}>
                Day {dayInComp} of {scenario.durationDays}
              </div>
            </div>
          </div>

          <div className="hidden md:flex flex-col items-end shrink-0">
            <div className="text-[11px]" style={{ color: ink.faint }}>
              Equity
            </div>
            <div className="flex items-baseline gap-2 mt-0.5" style={{ fontFamily: type_.mono }}>
              <span style={{ color: ink.hi, fontSize: 18, fontWeight: 600 }}>
                {fmtUSD(equity, { decimals: 0 })}
              </span>
              <span
                style={{
                  color: (scenario.format === 'inverse-week' ? equity - 50000 < 0 : equity - 50000 >= 0) ? st.profit : st.loss,
                  fontSize: 13,
                  fontWeight: 600,
                }}
              >
                {equity - 50000 >= 0 ? '+' : ''}{fmtUSD(equity - 50000, { decimals: 0 })}
              </span>
            </div>
          </div>
        </div>

        <FormatBannerWrapper
          scenario={scenario}
          meta={meta}
          allInLocked={allInLocked}
          target={target}
        />
      </div>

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

      <CompetitionDesk scenario={scenario} dayInComp={dayInComp} meta={meta} />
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
