// AnnualGala.jsx
// Career bible Feature 14 — the year-end ceremony.
//
// Fires once per in-game year (250 trading days). Slow-build cinematic
// with 4 named awards drawn from the year's actual trade history:
//   - Trader of the Year
//   - Trade of the Year
//   - Worst Trade of the Year (delivered gently)
//   - The Comeback (best week after a losing week)
//
// Computed in-component from state.closedTrades — no engine wiring
// needed beyond MARK_GALA_SEEN (year-stamped so it only fires once
// per year). DailyLoop mounts on state.pendingGala.

import React, { useEffect, useMemo, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useStore } from '../state/store.jsx'
import { sfx } from '../utils/sound.js'

const YEAR_LENGTH = 250

function dollars(n) {
  if (!Number.isFinite(n)) return '$0'
  const abs = Math.abs(n)
  const sign = n >= 0 ? '+$' : '−$'
  if (abs >= 100_000) return `${sign}${(abs / 1000).toFixed(0)}k`
  if (abs >= 1_000) return `${sign}${(abs / 1000).toFixed(1)}k`
  return `${sign}${abs.toFixed(0)}`
}

function computeAwards(state) {
  const today = state.dayIndex || 0
  const yearStart = today - YEAR_LENGTH

  const yearTrades = (state.closedTrades || []).filter(
    (t) => (t.exitDay || 0) > yearStart && (t.exitDay || 0) <= today,
  )

  // Best trade
  const bestTrade = yearTrades.reduce(
    (b, t) => (!b || t.pnl > b.pnl ? t : b),
    null,
  )
  // Worst trade
  const worstTrade = yearTrades.reduce(
    (b, t) => (!b || t.pnl < b.pnl ? t : b),
    null,
  )

  // Total P&L this year
  const yearPnL = yearTrades.reduce((s, t) => s + (t.pnl || 0), 0)
  const tradeCount = yearTrades.length

  // "The Comeback" — best week after a losing week. Bucket trades by 5-day
  // weeks since year-start and find the biggest single-week swing.
  const weekly = new Map()
  for (const t of yearTrades) {
    const wk = Math.floor(((t.exitDay || yearStart) - yearStart) / 5)
    weekly.set(wk, (weekly.get(wk) || 0) + (t.pnl || 0))
  }
  let comebackSwing = 0
  let comebackWeek = null
  const sortedWeeks = Array.from(weekly.keys()).sort((a, b) => a - b)
  for (let i = 1; i < sortedWeeks.length; i++) {
    const prev = weekly.get(sortedWeeks[i - 1]) || 0
    const cur = weekly.get(sortedWeeks[i]) || 0
    if (prev < 0 && cur > 0) {
      const swing = cur - prev
      if (swing > comebackSwing) {
        comebackSwing = swing
        comebackWeek = sortedWeeks[i]
      }
    }
  }

  // Career v2 Batch B — cohort-aware year-end awards.
  let cohortPosition = null
  let cohortName = null
  let steadyHand = false
  let woodenSpoon = false
  try {
    const cohort = state.careerCohort
    if (cohort?.members?.length) {
      const me = cohort.members.find(m => m.isPlayer)
      const others = cohort.members.filter(m => !m.isPlayer).sort((a, b) => b.equity - a.equity)
      const ahead = others.filter(o => o.equity > me.equity).length
      cohortPosition = ahead + 1
      cohortName = others[Math.max(0, ahead - 1)]?.name || others[0]?.name
      // Steady Hand — top half of cohort + drawdown stayed quiet (max DD < 5%).
      const maxDD = state.maxDrawdownPct || 0
      steadyHand = cohortPosition <= Math.ceil(cohort.members.length / 2) && Math.abs(maxDD) < 5
      woodenSpoon = (state.cohortQuartersAtBottom || 0) >= 3
    }
  } catch {}

  return {
    yearPnL,
    tradeCount,
    bestTrade,
    worstTrade,
    comebackSwing: comebackSwing > 0 ? comebackSwing : null,
    comebackWeek,
    cohortPosition,
    cohortName,
    steadyHand,
    woodenSpoon,
    bonusPaid: state.pendingBonus?.bonusPaid || null,
  }
}

// ─── The slide deck ─────────────────────────────────────────────────────

function buildSlides(awards, playerName) {
  const slides = [
    {
      key: 'open',
      eyebrow: 'The Annual Gala',
      headline: `Ladies and gentlemen of the desk — ${playerName.split(' ')[0]}.`,
      sub: 'A year on the floor. The numbers are in. The room is full. The MD is at the podium.',
      glyph: '🏛',
      accent: '#C8A84B',
    },
    {
      key: 'trader_of_year',
      eyebrow: awards.yearPnL >= 100_000 ? 'Trader of the Year' : awards.yearPnL >= 0 ? 'Solid Year Award' : 'Honourable Mention',
      headline:
        awards.yearPnL >= 100_000
          ? `${playerName} — ${dollars(awards.yearPnL)} on the year.`
          : awards.yearPnL >= 0
          ? `${playerName} — ${dollars(awards.yearPnL)} on the year.`
          : `${playerName} — a year to file.`,
      sub: `${awards.tradeCount} trades closed across the calendar. The MD raises a glass.`,
      glyph: '◆',
      accent: awards.yearPnL >= 0 ? '#C8A84B' : '#A0AEC0',
    },
  ]

  if (awards.bestTrade && awards.bestTrade.pnl > 0) {
    slides.push({
      key: 'trade_of_year',
      eyebrow: 'Trade of the Year',
      headline: `${awards.bestTrade.direction === 'long' ? 'Long' : 'Short'} ${awards.bestTrade.commodityId} · ${dollars(awards.bestTrade.pnl)}`,
      sub:
        awards.bestTrade.tradeName
          ? `"${awards.bestTrade.tradeName}." The desk will remember it.`
          : 'The desk will remember it.',
      glyph: '★',
      accent: '#48BB78',
    })
  }

  if (awards.worstTrade && awards.worstTrade.pnl < -3000) {
    slides.push({
      key: 'worst',
      eyebrow: 'A Lesson on the Floor',
      headline: `${awards.worstTrade.direction === 'long' ? 'Long' : 'Short'} ${awards.worstTrade.commodityId} · ${dollars(awards.worstTrade.pnl)}`,
      sub: 'Filed gently. Every trader has one of these. The MD nods.',
      glyph: '◇',
      accent: '#FC8181',
    })
  }

  if (awards.comebackSwing) {
    slides.push({
      key: 'comeback',
      eyebrow: 'The Comeback',
      headline: `${dollars(awards.comebackSwing)} week-on-week swing.`,
      sub: 'Down week followed by an up week. The room knows what that takes.',
      glyph: '↻',
      accent: '#63B3ED',
    })
  }

  // Career v2 Batch B — cohort-aware awards.
  if (awards.cohortPosition === 1) {
    slides.push({
      key: 'cohort_winner',
      eyebrow: 'Top of the Cohort',
      headline: `${playerName.split(' ')[0]} led the rail all year.`,
      sub: awards.cohortName ? `${awards.cohortName} chased close. ${playerName.split(' ')[0]} stayed ahead.` : 'No one closed the gap.',
      glyph: '👑',
      accent: '#E8C56B',
    })
  } else if (awards.cohortPosition && awards.cohortPosition <= 2) {
    slides.push({
      key: 'cohort_silver',
      eyebrow: 'Cohort silver medal',
      headline: `${playerName.split(' ')[0]} — second of the rail.`,
      sub: awards.cohortName ? `Just behind ${awards.cohortName} this year. The race is on.` : '',
      glyph: '🥈',
      accent: '#A0AEC0',
    })
  }
  if (awards.steadyHand) {
    slides.push({
      key: 'steady_hand',
      eyebrow: 'The Steady Hand',
      headline: 'Drawdown stayed under 5% all year.',
      sub: 'Quiet, ruthless discipline. The kind of year that gets you to Partner one day.',
      glyph: '🛡️',
      accent: '#48BB78',
    })
  }
  if (awards.woodenSpoon) {
    slides.push({
      key: 'wooden_spoon',
      eyebrow: 'Wooden Spoon',
      headline: 'A year at the bottom of the cohort.',
      sub: 'The desk is patient. The clock is not. Reset the framework over Christmas.',
      glyph: '🥄',
      accent: '#FC8181',
    })
  }
  if (awards.bonusPaid != null) {
    slides.push({
      key: 'bonus',
      eyebrow: 'Bonus reveal',
      headline: `${dollars(awards.bonusPaid)} into personal wealth.`,
      sub: awards.cohortPosition ? `Cohort position #${awards.cohortPosition} — the bonus split reflects it.` : 'Year-end pool, settled.',
      glyph: '💰',
      accent: '#E8C56B',
    })
  }

  slides.push({
    key: 'close',
    eyebrow: 'Year-end',
    headline: 'Glasses up. Back at the desk tomorrow.',
    sub: 'The cycle starts again.',
    glyph: '◉',
    accent: '#C8A84B',
  })

  return slides
}

// ─── Component ──────────────────────────────────────────────────────────

const SLIDE_MS = 6500

export default function AnnualGala() {
  const { state, dispatch } = useStore()
  const [idx, setIdx] = useState(0)
  const [closing, setClosing] = useState(false)

  const awards = useMemo(() => computeAwards(state), [state.dayIndex])
  const slides = useMemo(
    () => buildSlides(awards, state.name || 'Trader'),
    [awards, state.name],
  )
  const slide = slides[idx]

  useEffect(() => { sfx.cinematic() }, [])
  useEffect(() => {
    if (closing) return
    const t = setTimeout(() => {
      if (idx < slides.length - 1) setIdx(idx + 1)
      else dismiss()
    }, SLIDE_MS)
    return () => clearTimeout(t)
  }, [idx, closing, slides.length])

  function next() {
    if (closing) return
    if (idx < slides.length - 1) setIdx(idx + 1)
    else dismiss()
  }

  function dismiss() {
    if (closing) return
    setClosing(true)
    setTimeout(() => {
      dispatch({ type: 'MARK_GALA_SEEN', day: state.dayIndex })
    }, 350)
  }

  if (!slide) return null

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: closing ? 0 : 1 }}
      transition={{ duration: 0.45 }}
      className="fixed inset-0 z-[92] flex flex-col select-none cursor-pointer"
      style={{
        background: `radial-gradient(ellipse at center, ${slide.accent}24 0%, #0A0E1A 55%, #050810 100%)`,
      }}
      onClick={next}
    >
      <div className="px-6 pt-6 pb-3 flex items-center justify-between" style={{ borderBottom: `1px solid ${slide.accent}33` }}>
        <div className="flex items-center gap-2.5" style={{ color: slide.accent }}>
          <span style={{ fontSize: 18, lineHeight: 1 }}>🏛</span>
          <span style={{ fontSize: 11, fontWeight: 600, letterSpacing: '0.36em', textTransform: 'uppercase' }}>
            COmodex · annual gala
          </span>
        </div>
        <button
          onClick={(e) => { e.stopPropagation(); dismiss() }}
          className="text-[11px]"
          style={{ color: 'rgba(160,174,192,0.7)', letterSpacing: '0.16em', textTransform: 'uppercase', fontFamily: "'JetBrains Mono', monospace" }}
        >
          Skip →
        </button>
      </div>

      <div className="flex-1 flex flex-col items-center justify-center px-6 sm:px-12 text-center">
        <AnimatePresence mode="wait">
          <motion.div
            key={slide.key}
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
            className="max-w-4xl"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 0.9, scale: 1 }}
              transition={{ duration: 0.8, delay: 0.15 }}
              style={{
                fontSize: 'clamp(56px, 10vw, 96px)',
                lineHeight: 1,
                marginBottom: 32,
                color: slide.accent,
                textShadow: `0 0 64px ${slide.accent}66`,
              }}
            >
              {slide.glyph}
            </motion.div>

            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.35, duration: 0.6 }}
              style={{
                color: slide.accent,
                fontSize: 13,
                fontWeight: 600,
                letterSpacing: '0.36em',
                textTransform: 'uppercase',
                marginBottom: 24,
              }}
            >
              {slide.eyebrow}
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.55, duration: 0.7 }}
              style={{
                fontFamily: "'Playfair Display', Georgia, serif",
                color: '#F7FAFC',
                fontSize: 'clamp(28px, 5vw, 52px)',
                lineHeight: 1.15,
                fontWeight: 500,
                letterSpacing: '-0.02em',
                marginBottom: 28,
                maxWidth: '28ch',
                marginLeft: 'auto',
                marginRight: 'auto',
              }}
            >
              {slide.headline}
            </motion.h1>

            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 1.0, duration: 0.6 }}
              style={{
                color: 'rgba(203,213,224,0.78)',
                fontFamily: "'Playfair Display', Georgia, serif",
                fontStyle: 'italic',
                fontSize: 'clamp(15px, 1.8vw, 19px)',
                lineHeight: 1.55,
                maxWidth: '56ch',
                marginLeft: 'auto',
                marginRight: 'auto',
              }}
            >
              {slide.sub}
            </motion.div>
          </motion.div>
        </AnimatePresence>
      </div>

      <div className="px-6 pb-6 pt-4 flex items-center justify-between" style={{ borderTop: `1px solid ${slide.accent}33` }}>
        <div className="flex items-center gap-2">
          {slides.map((_, i) => (
            <div
              key={i}
              className="h-[2px] rounded-full transition-all duration-500"
              style={{
                width: i === idx ? 36 : 16,
                background: i <= idx ? slide.accent : 'rgba(160,174,192,0.25)',
              }}
            />
          ))}
          <span className="ml-3" style={{ color: 'rgba(160,174,192,0.55)', fontSize: 11, fontFamily: "'JetBrains Mono', monospace", letterSpacing: '0.12em' }}>
            {String(idx + 1).padStart(2, '0')} / {String(slides.length).padStart(2, '0')}
          </span>
        </div>
        <motion.div
          animate={{ opacity: [0.4, 1, 0.4] }}
          transition={{ duration: 2, repeat: Infinity }}
          style={{ color: slide.accent, fontSize: 11, fontFamily: "'JetBrains Mono', monospace", letterSpacing: '0.18em', textTransform: 'uppercase' }}
        >
          {idx < slides.length - 1 ? 'Tap to continue ▸' : 'Glasses up ▸'}
        </motion.div>
      </div>
    </motion.div>
  )
}
