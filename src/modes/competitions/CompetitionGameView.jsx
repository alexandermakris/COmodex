// CompetitionGameView — the standalone trading run for a single competition.
//
// Mirrors LeagueGameView's shape but is entirely local: no Supabase. It
// builds (or resumes) a per-scenario competition career, wraps CompetitionDesk
// in a StoreProvider, debounce-saves back to the scenario's own localStorage
// key, and renders a simulated-entrant leaderboard rail. Self-paced: the
// player clicks "Advance day" on the desk rather than waiting on a wall clock.

import React, { useEffect, useMemo, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { StoreProvider, useStore, totalEquity } from '../../state/store.jsx'
import CompetitionDesk from './CompetitionDesk.jsx'
import CompetitionScorecard from './CompetitionScorecard.jsx'
import { fmtUSD } from '../../utils/format.js'
import { FORMAT_LABEL } from './scenarios/index.js'
import {
  COMPETITION_START_DAY,
  buildCompetitionCareer,
  loadCompetitionCareer,
  saveCompetitionCareer,
  competitionLeaderboard,
  isPlayerEliminated,
  loadCompetitionMeta,
  saveCompetitionMeta,
} from './competitionState.js'
import {
  loadLifetimeMeta, saveLifetimeMeta, recordResult, newlyUnlocked,
} from './competitionMeta.js'
import {
  gold, surface, text as ink, status as st, type as type_, cls,
} from '../../styles/tokens.js'

// ─── Format middleware ─────────────────────────────────────────────────────
// All-In caps a run at one position ever; Pairs Week forces alternating
// long/short. Same rules the desk visualises — enforced here at dispatch.

function buildFormatMiddleware(scenario) {
  const fmt = scenario.format
  if (fmt === 'all-in') {
    const opens = new Set(['OPEN_POSITION', 'OPEN_SPREAD', 'OPEN_OPTION'])
    return (action, state) => {
      if (!opens.has(action?.type)) return action
      if ((state.positions || []).length > 0 || (state.closedTrades || []).length > 0) return false
      return action
    }
  }
  if (fmt === 'pairs-week') {
    return (action, state) => {
      if (action?.type === 'OPEN_OPTION') return false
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

// ─── Header ─────────────────────────────────────────────────────────────────

function CompetitionHeader({ scenario, dayInComp, onExit }) {
  const { state } = useStore()
  const equity = totalEquity(state)
  const initial = state.initialCash || 50_000
  const pnl = equity - initial
  const inverse = scenario.format === 'inverse-week'
  const pnlGood = inverse ? pnl < 0 : pnl >= 0
  const pnlColor = pnlGood ? st.profit : st.loss

  return (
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
            className="text-sm font-medium flex items-center gap-1.5 shrink-0"
            style={{ color: ink.muted }}
            onMouseEnter={e => (e.currentTarget.style.color = gold.warm)}
            onMouseLeave={e => (e.currentTarget.style.color = ink.muted)}
          >
            <span>←</span>
            <span className="hidden sm:inline">Competitions</span>
          </motion.button>
          <div className="w-px h-6 shrink-0" style={{ background: surface.borderHi }} />
          <div className="min-w-0">
            <div
              className="truncate flex items-center gap-2.5"
              style={{ color: ink.hi, fontFamily: type_.serif, fontSize: 'clamp(1rem, 2.4vw, 1.25rem)', fontWeight: 500, lineHeight: 1.1 }}
            >
              <span className="truncate">{scenario.title}</span>
              <span
                className="px-2 py-0.5 rounded-full text-[10px] font-medium shrink-0"
                style={{ color: gold.warm, background: gold.faint, border: `1px solid ${gold.edge}`, letterSpacing: '0.04em' }}
              >
                {FORMAT_LABEL[scenario.format] || scenario.format}
              </span>
            </div>
            <div className="text-[12px] mt-0.5" style={{ color: ink.faint }}>
              Day {Math.min(dayInComp + 1, scenario.durationDays)} of {scenario.durationDays}
            </div>
          </div>
        </div>

        <div className="hidden md:flex flex-col items-end shrink-0">
          <div className="text-[11px]" style={{ color: ink.faint }}>Equity</div>
          <div className="flex items-baseline gap-2 mt-0.5" style={{ fontFamily: type_.mono }}>
            <span style={{ color: ink.hi, fontSize: 18, fontWeight: 600 }}>
              {fmtUSD(equity, { decimals: 0 })}
            </span>
            <span style={{ color: pnlColor, fontSize: 13, fontWeight: 600 }}>
              {pnl >= 0 ? '+' : ''}{fmtUSD(pnl, { decimals: 0 })}
            </span>
          </div>
        </div>
      </div>
    </div>
  )
}

// ─── Leaderboard rail ───────────────────────────────────────────────────────

function LeaderboardRail({ scenario, dayInComp, playerName }) {
  const { state } = useStore()
  const equity = totalEquity(state)
  const board = useMemo(
    () => competitionLeaderboard(scenario, equity, Math.max(1, dayInComp), playerName),
    [scenario, equity, dayInComp, playerName],
  )
  const me = board.find(r => r.isPlayer)
  const inverse = scenario.format === 'inverse-week'

  // Top eight, plus the player's own row pinned in if they're outside it.
  const top = board.slice(0, 8)
  const rows = me && me.position > 8 ? [...top, me] : top

  return (
    <div className="rounded-2xl p-5" style={{ background: surface.raised, border: `1px solid ${surface.borderHi}` }}>
      <div className="flex items-baseline justify-between mb-4">
        <div style={{ color: ink.hi, fontFamily: type_.serif, fontSize: 17, fontWeight: 500 }}>
          Leaderboard
        </div>
        <div className="text-[11px]" style={{ color: ink.faint }}>
          {inverse ? 'lowest wins' : `${board.length} entrants`}
        </div>
      </div>
      <div className="flex flex-col gap-1">
        {rows.map(r => (
          <div
            key={r.position}
            className="flex items-center gap-3 px-3 py-2 rounded-lg"
            style={{
              background: r.isPlayer ? gold.faint : 'transparent',
              border: `1px solid ${r.isPlayer ? gold.edge : 'transparent'}`,
            }}
          >
            <span
              className="tabular-nums shrink-0 text-right"
              style={{ color: r.position <= 3 ? gold.warm : ink.faint, fontFamily: type_.mono, fontSize: 13, width: 26 }}
            >
              {r.position}
            </span>
            <span
              className="truncate flex-1"
              style={{ color: r.isPlayer ? ink.hi : ink.body, fontSize: 13, fontWeight: r.isPlayer ? 600 : 400 }}
            >
              {r.isPlayer ? 'You' : r.name}
            </span>
            <span
              className="tabular-nums shrink-0"
              style={{ color: ink.body, fontFamily: type_.mono, fontSize: 13 }}
            >
              {fmtUSD(r.equity, { decimals: 0 })}
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}

// ─── End screen ─────────────────────────────────────────────────────────────

function CompetitionEnd({ scenario, playerName, eliminated, onExit, onReplay }) {
  const { state } = useStore()
  const equity = totalEquity(state)
  const [showScorecard, setShowScorecard] = useState(false)
  const dayInComp = Math.max(0, (state.dayIndex || 0) - COMPETITION_START_DAY)
  const board = competitionLeaderboard(scenario, equity, Math.max(1, dayInComp), playerName)
  const me = board.find(r => r.isPlayer)
  const position = me?.position || board.length
  const total = board.length

  // Record the result once, into both the per-scenario meta and lifetime meta.
  const [unlocked, setUnlocked] = useState([])
  const recordedRef = useRef(false)
  useEffect(() => {
    if (recordedRef.current) return
    recordedRef.current = true
    const scenarioMeta = loadCompetitionMeta(scenario.id)
    saveCompetitionMeta(scenario.id, { ...scenarioMeta, finished: true, eliminated })
    const before = loadLifetimeMeta()
    const after = recordResult(before, scenario.id, scenario.format, position, total, { eliminated })
    saveLifetimeMeta(after)
    setUnlocked(newlyUnlocked(before, after))
  }, [scenario.id, eliminated, position, total])

  const won = position === 1 && !eliminated

  return (
    <div className={cls.page + ' flex items-center justify-center px-5 py-16'}>
      <motion.div
        initial={{ opacity: 0, scale: 0.94, y: 18 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ type: 'spring', stiffness: 280, damping: 24 }}
        className="max-w-md w-full rounded-3xl p-8 text-center"
        style={{
          background: `linear-gradient(165deg, ${surface.warm} 0%, ${surface.raised} 100%)`,
          border: `1px solid ${gold.edge}`,
          boxShadow: `0 24px 60px -30px ${gold.glow}`,
        }}
      >
        <div className="mb-2" style={{ color: gold.warm, fontSize: 11, letterSpacing: '0.28em', textTransform: 'uppercase', fontFamily: type_.mono }}>
          {scenario.title}
        </div>
        <div className="mb-4" style={{ color: ink.hi, fontFamily: type_.serif, fontSize: 30, fontWeight: 500, lineHeight: 1.1 }}>
          {eliminated ? 'Eliminated' : won ? 'You took it' : 'Contest closed'}
        </div>

        <div className="flex items-center justify-center gap-8 mb-6">
          <div>
            <div className="text-[11px] mb-1" style={{ color: ink.faint }}>Final place</div>
            <div className="tabular-nums" style={{ color: won ? gold.bright : ink.hi, fontFamily: type_.serif, fontSize: 34, fontWeight: 500 }}>
              #{position}
              <span className="ml-1.5" style={{ color: ink.faint, fontSize: 15 }}>of {total}</span>
            </div>
          </div>
          <div>
            <div className="text-[11px] mb-1" style={{ color: ink.faint }}>Final equity</div>
            <div className="tabular-nums" style={{ color: ink.hi, fontFamily: type_.mono, fontSize: 26, fontWeight: 600 }}>
              {fmtUSD(equity, { decimals: 0 })}
            </div>
          </div>
        </div>

        {unlocked.length > 0 && (
          <div className="mb-6 flex flex-wrap items-center justify-center gap-2">
            {unlocked.map(b => (
              <span
                key={b.id}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium"
                style={{ color: gold.bright, background: gold.faint, border: `1px solid ${gold.edge}` }}
              >
                <span>{b.icon}</span>
                <span>{b.label}</span>
              </span>
            ))}
          </div>
        )}

        <div className="flex flex-col gap-2.5">
          {!eliminated && (
            <button onClick={() => setShowScorecard(true)} className={cls.ctaPrimary + ' w-full'}>
              Claim your scorecard →
            </button>
          )}
          <button onClick={onReplay} className={cls.ctaSecondary + ' w-full'}>
            Trade it again
          </button>
          <button onClick={onExit} className={cls.ctaQuiet + ' w-full'}>
            Back to competitions
          </button>
        </div>
      </motion.div>

      {showScorecard && (
        <CompetitionScorecard
          playerName={playerName}
          competitionName={scenario.title}
          sponsorName={scenario.sponsor?.name || null}
          formatLabel={FORMAT_LABEL[scenario.format] || scenario.format}
          finalRank={position}
          totalEntrants={total}
          finalEquity={equity}
          startingCash={state.initialCash || 50_000}
          equityCurve={(state.equityHistory || []).map(h => h.equity)}
          biggestTrade={(() => {
            const closed = state.closedTrades || []
            if (!closed.length) return null
            const t = closed.reduce((a, b) => (Math.abs(b.pnl || 0) > Math.abs(a.pnl || 0) ? b : a))
            return { commodity: t.commodityId || (t.legA ? `${t.legA}/${t.legB}` : '—'), side: t.direction || 'long', pnl: t.pnl || 0 }
          })()}
          dateISO={new Date().toISOString()}
          onClose={() => setShowScorecard(false)}
        />
      )}
    </div>
  )
}

// ─── Inner (lives inside StoreProvider) ─────────────────────────────────────

function CompetitionInner({ scenario, playerName, onExit, onReplay }) {
  const { state } = useStore()
  const saveTimerRef = useRef(null)

  const dayInComp = Math.max(0, (state.dayIndex || 0) - COMPETITION_START_DAY)
  const equity = totalEquity(state)
  const target = scenario.format === 'speedrun' ? (scenario.speedrunTargetEquity || 100_000) : null
  const eliminated = scenario.format === 'lms' && isPlayerEliminated(scenario, equity, Math.max(1, dayInComp))
  const ended = dayInComp >= scenario.durationDays || (target != null && equity >= target) || eliminated

  // Debounce-save to this scenario's own key so runs never clobber each other.
  useEffect(() => {
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current)
    saveTimerRef.current = setTimeout(() => saveCompetitionCareer(scenario.id, state), 500)
    return () => clearTimeout(saveTimerRef.current)
  }, [state, scenario.id])

  if (ended) {
    return (
      <CompetitionEnd
        scenario={scenario}
        playerName={playerName}
        eliminated={eliminated}
        onExit={onExit}
        onReplay={onReplay}
      />
    )
  }

  return (
    <div className={cls.page}>
      <CompetitionHeader scenario={scenario} dayInComp={dayInComp} onExit={onExit} />
      <div className="px-4 sm:px-6 py-5 sm:py-7 max-w-6xl mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-5">
          <div>
            <CompetitionDesk scenario={scenario} dayInComp={dayInComp} meta={{}} />
          </div>
          <div>
            <LeaderboardRail scenario={scenario} dayInComp={dayInComp} playerName={playerName} />
          </div>
        </div>
      </div>
    </div>
  )
}

// ─── Root: build/resume state, wrap in StoreProvider ────────────────────────

export default function CompetitionGameView({ scenario, playerName, onExit, onReplay }) {
  // Resume a saved run for this scenario, or start a fresh one. The career's
  // Career-mode auto-persist slot is nulled so only the per-scenario save
  // (in CompetitionInner) is the source of truth.
  const initial = useMemo(() => {
    const saved = loadCompetitionCareer(scenario.id)
    const base = saved || buildCompetitionCareer(scenario, playerName)
    return { ...base, slot: null }
  }, [scenario.id, playerName])

  const middleware = useMemo(() => buildFormatMiddleware(scenario), [scenario.id])

  return (
    <StoreProvider initial={initial} middleware={middleware}>
      <CompetitionInner
        scenario={scenario}
        playerName={playerName}
        onExit={onExit}
        onReplay={onReplay}
      />
    </StoreProvider>
  )
}
