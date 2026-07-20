// HistoricalScenarioScreen — browse + play real historical scenarios.
//
// Browse: one card per HISTORICAL_SCENARIOS entry. Where a hand-authored
// competition scenario exists for the same event (historicalSourceId match,
// e.g. the three time-travel contests), that scenario backs the run; the
// rest are synthesized into the same playable shape on the fly.
//
// Play: mirrors LeagueGameView's mounting pattern — a fresh career from
// buildCompetitionCareer(scenario) wrapped in its own StoreProvider, with
// CompetitionDesk rendered inside. The nested provider shadows the Career
// store for everything under it, and persists under a slot unique to this
// scenario (its own localStorage key, distinct per scenario) — the player's
// Career save is never touched, and different scenarios no longer collide.

import React, { useEffect, useMemo, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { HISTORICAL_SCENARIOS } from '../data/historicalScenarios.js'
import { SCENARIOS } from '../modes/competitions/scenarios/index.js'
import {
  buildCompetitionCareer,
  COMPETITION_START_DAY,
} from '../modes/competitions/competitionState.js'
import CompetitionDesk from '../modes/competitions/CompetitionDesk.jsx'
import { StoreProvider, useStore, totalEquity } from '../state/store.jsx'
import { COMMODITIES } from '../engine/commodities.js'
import { fmtUSD } from '../utils/format.js'
import BreakingNews from './BreakingNews.jsx'
import {
  gold, surface, text as ink, status as st, type as type_, motion as mo, cls,
} from '../styles/tokens.js'

// ─── Adapt historical entries into playable competition scenarios ───────────

const SYNTH_DURATION_DAYS = 7

function seedFromId(id) {
  // FNV-1a — stable seed per scenario so every run replays the same tape.
  let h = 2166136261
  for (let i = 0; i < id.length; i++) {
    h ^= id.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

// Real event timelines run up to day 60. Compress into the session window,
// preserving order — first headline lands early, last near the close.
function compressEventDays(events, duration) {
  const maxDay = Math.max(1, ...events.map(e => e.day))
  let prev = 0
  return events.map(e => {
    let d = maxDay <= duration ? e.day : Math.max(1, Math.round((e.day / maxDay) * duration))
    if (d <= prev) d = prev + 1
    d = Math.min(d, duration)
    prev = d
    return d
  })
}

function synthesizeScenario(h) {
  const days = compressEventDays(h.events, SYNTH_DURATION_DAYS)
  return {
    id: `historical-${h.id}`,
    format: 'time-travel',
    title: h.title,
    tagline: h.subtitle,
    description: h.description,
    focusCommodity: COMMODITIES[h.commodity] ? h.commodity : 'CRUDE',
    durationDays: SYNTH_DURATION_DAYS,
    seed: seedFromId(h.id),
    historicalSourceId: h.id,
    historicalEvents: h.events.map((e, i) => ({
      day: days[i],
      title: e.title,
      description: e.description,
      educational: e.educational,
      // energy_crisis_2022 carries one wheat-only impact under its own key.
      priceImpact: e.priceImpact ?? e.priceImpact_wheat ?? 0,
      commodityId:
        e.priceImpact == null && e.priceImpact_wheat != null ? 'WHEAT' : h.commodity,
    })),
  }
}

const CARDS = HISTORICAL_SCENARIOS.map(source => ({
  source,
  scenario:
    SCENARIOS.find(s => s.historicalSourceId === source.id) || synthesizeScenario(source),
}))

const DIFFICULTY_TINT = {
  Medium: st.profit,
  Hard: st.warn,
  Extreme: st.loss,
}

// ─── Root: browse ⇄ playing ──────────────────────────────────────────────────

export default function HistoricalScenarioScreen() {
  const [playing, setPlaying] = useState(null) // card | null
  const [runId, setRunId] = useState(0)
  // Outer Career store (this route lives inside the Game shell). Only used
  // to put the trader's name on the run — never written to.
  const outer = useStore()
  const playerName = outer?.state?.name || 'Trader'

  if (playing) {
    return (
      <ScenarioPlayView
        key={`${playing.source.id}-${runId}`}
        card={playing}
        playerName={playerName}
        onExit={() => setPlaying(null)}
        onRestart={() => setRunId(n => n + 1)}
      />
    )
  }

  return (
    <div className="p-4 md:p-6 max-w-6xl mx-auto flex flex-col gap-6">
      <motion.div {...mo.fadeUp}>
        <h1
          style={{
            color: ink.hi,
            fontFamily: type_.serif,
            fontSize: 'clamp(1.5rem, 3.4vw, 2rem)',
            fontWeight: 500,
            letterSpacing: '-0.01em',
          }}
        >
          Historical Scenarios
        </h1>
        <p className="mt-1" style={{ color: ink.muted, fontSize: type_.body }}>
          Real dates. Real headlines. Real price moves. The P&amp;L is yours.
        </p>
        <div
          className="mt-4 rounded-2xl px-5 py-4"
          style={{
            background: surface.raised,
            border: `1px solid ${surface.border}`,
            borderLeft: `2px solid ${gold.base}`,
            color: ink.muted,
            fontSize: 13,
            lineHeight: 1.6,
          }}
        >
          Each scenario replays actual events on a compressed clock. Fresh $50k
          book, seeded market, headlines fire on schedule. Your Career save is
          not involved.
        </div>
      </motion.div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {CARDS.map((card, i) => (
          <ScenarioCard
            key={card.source.id}
            card={card}
            index={i}
            onStart={() => setPlaying(card)}
          />
        ))}
      </div>
    </div>
  )
}

// ─── Browse card ─────────────────────────────────────────────────────────────

function Chip({ children, tint }) {
  return (
    <span
      className="px-2.5 py-1 rounded-full text-[11px] font-medium shrink-0"
      style={{
        color: tint || ink.muted,
        border: `1px solid ${tint ? `${tint}55` : surface.borderHi}`,
        background: tint ? `${tint}14` : 'transparent',
        fontFamily: type_.mono,
        letterSpacing: '0.02em',
      }}
    >
      {children}
    </span>
  )
}

function ScenarioCard({ card, index, onStart }) {
  const { source, scenario } = card
  const [showOutcome, setShowOutcome] = useState(false)
  const tint = DIFFICULTY_TINT[source.difficulty] || st.profit
  const commodity = COMMODITIES[source.commodity]

  return (
    <motion.div
      {...mo.stagger(index)}
      className={cls.cardHover + ' p-6 flex flex-col gap-4'}
    >
      <div>
        <div className="flex flex-wrap items-center gap-2">
          <Chip tint={tint}>{source.difficulty}</Chip>
          <Chip>{commodity?.symbol || source.commodity}</Chip>
          <Chip>{scenario.durationDays} sessions</Chip>
        </div>
        <h2
          className="mt-3"
          style={{
            color: ink.hi,
            fontFamily: type_.serif,
            fontSize: 21,
            fontWeight: 500,
            lineHeight: 1.2,
          }}
        >
          {source.title}
        </h2>
        <p className="mt-1 text-[12px]" style={{ color: ink.faint, fontFamily: type_.mono }}>
          {source.subtitle}
        </p>
      </div>

      <p className="flex-1 text-[13px] leading-relaxed" style={{ color: ink.body }}>
        {source.description}
      </p>

      <div>
        <div className={cls.sectionLabel + ' mb-2'}>Learning objectives</div>
        <ul className="flex flex-col gap-1.5">
          {source.learningObjectives.map((obj, i) => (
            <li key={i} className="flex items-start gap-2 text-[13px]" style={{ color: ink.muted }}>
              <span className="shrink-0 mt-px" style={{ color: gold.base }}>›</span>
              <span className="leading-snug">{obj}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="text-[12px]" style={{ color: ink.faint, fontFamily: type_.mono }}>
        {source.events.length} dated events on the tape
      </div>

      <button onClick={onStart} className={cls.ctaPrimary + ' w-full min-h-[44px]'}>
        Start scenario
      </button>

      <div>
        <button
          onClick={() => setShowOutcome(v => !v)}
          className="w-full text-left flex items-center gap-1.5 text-[12px] font-medium min-h-[44px] transition-colors"
          style={{ color: showOutcome ? ink.muted : gold.warm }}
        >
          <span style={{ fontSize: 10 }}>{showOutcome ? '▾' : '▸'}</span>
          What actually happened
        </button>
        {showOutcome && (
          <div
            className="pl-3 text-[13px] leading-relaxed"
            style={{
              color: ink.muted,
              borderLeft: `2px solid ${gold.edge}`,
              fontFamily: type_.serif,
              fontStyle: 'italic',
            }}
          >
            {source.outcome}
          </div>
        )}
      </div>
    </motion.div>
  )
}

// ─── Play: StoreProvider wrapper (LeagueGameView pattern) ────────────────────

function ScenarioPlayView({ card, playerName, onExit, onRestart }) {
  const initialState = useMemo(
    () => buildCompetitionCareer(card.scenario, playerName),
    [card.scenario.id, playerName],
  )
  return (
    <StoreProvider initial={initialState}>
      <ScenarioPlayInner card={card} onExit={onExit} onRestart={onRestart} />
    </StoreProvider>
  )
}

// ─── Play: inner (lives inside the nested StoreProvider) ────────────────────

function ScenarioPlayInner({ card, onExit, onRestart }) {
  const { source, scenario } = card
  const { state, dispatch } = useStore()
  const [newsQueue, setNewsQueue] = useState([])
  const firedRef = useRef(new Set())

  const dayInComp = Math.min(
    scenario.durationDays,
    state.dayIndex - COMPETITION_START_DAY + 1,
  )
  const atEnd = dayInComp >= scenario.durationDays
  const events = scenario.historicalEvents || []

  // Fire the real headlines on their scheduled days. Dedupe against both a
  // ref (StrictMode double-effect) and the eventLog (re-renders mid-day).
  useEffect(() => {
    const log = state.eventLog || []
    const due = []
    events.forEach((ev, i) => {
      const key = `hist-${scenario.id}-${i}`
      if (ev.day > dayInComp || firedRef.current.has(key)) return
      firedRef.current.add(key)
      if (log.some(l => l.source === key)) return
      due.push({ ev, key })
    })
    if (due.length === 0) return
    for (const { ev, key } of due) {
      const commodityId =
        ev.commodityId && COMMODITIES[ev.commodityId]
          ? ev.commodityId
          : scenario.focusCommodity
      dispatch({
        type: 'APPLY_EVENT',
        result: {
          priceImpact: { [commodityId]: ev.priceImpact || 0 },
          log: ev.title,
        },
        source: key,
      })
    }
    setNewsQueue(q => [
      ...q,
      ...due.map(({ ev }) => ({
        title: ev.title,
        headline: ev.description,
        category: Math.abs(ev.priceImpact || 0) >= 0.2 ? 'extreme' : 'major',
      })),
    ])
  }, [dayInComp, state.eventLog, dispatch])

  const fired = events
    .map((ev, i) => ({ ...ev, idx: i }))
    .filter(ev => ev.day <= dayInComp)
    .sort((a, b) => b.day - a.day || b.idx - a.idx)

  const equity = totalEquity(state)
  const pnl = equity - (state.initialCash || 50_000)

  return (
    <div className="relative">
      {/* Header */}
      <div
        style={{
          background: surface.deep,
          borderBottom: `1px solid ${surface.borderHi}`,
        }}
      >
        <div className="max-w-6xl mx-auto flex items-center justify-between px-4 sm:px-6 py-3.5 gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={onExit}
              className="text-sm font-medium flex items-center gap-1.5 shrink-0 min-h-[44px] transition-colors"
              style={{ color: ink.muted }}
              onMouseEnter={e => (e.currentTarget.style.color = gold.warm)}
              onMouseLeave={e => (e.currentTarget.style.color = ink.muted)}
              title="Exit scenario — Career save untouched"
            >
              <span>←</span>
              <span className="hidden sm:inline">All scenarios</span>
            </button>
            <div className="w-px h-6 shrink-0" style={{ background: surface.borderHi }} />
            <div className="min-w-0">
              <div
                className="truncate"
                style={{
                  color: ink.hi,
                  fontFamily: type_.serif,
                  fontSize: 'clamp(1rem, 2.4vw, 1.25rem)',
                  fontWeight: 500,
                  letterSpacing: '-0.01em',
                  lineHeight: 1.1,
                }}
              >
                {source.title}
              </div>
              <div className="text-[12px] mt-0.5" style={{ color: ink.faint, fontFamily: type_.mono }}>
                Day {dayInComp} of {scenario.durationDays} · {source.subtitle}
              </div>
            </div>
          </div>

          <div className="hidden md:flex flex-col items-end shrink-0">
            <div className="text-[11px]" style={{ color: ink.faint }}>Equity</div>
            <div className="flex items-baseline gap-2 mt-0.5" style={{ fontFamily: type_.mono }}>
              <span style={{ color: ink.hi, fontSize: 18, fontWeight: 600 }}>
                {fmtUSD(equity, { decimals: 0 })}
              </span>
              <span style={{ color: pnl >= 0 ? st.profit : st.loss, fontSize: 13, fontWeight: 600 }}>
                {pnl >= 0 ? '+' : ''}{fmtUSD(pnl, { decimals: 0 })}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Headline overlay for freshly fired events */}
      {newsQueue.length > 0 && (
        <BreakingNews
          event={newsQueue[0]}
          onDismiss={() => setNewsQueue(q => q.slice(1))}
        />
      )}

      {/* Opening briefing — visible on day one only */}
      {dayInComp <= 1 && source.startingConditions?.narrative && (
        <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-5">
          <motion.div
            {...mo.fadeUp}
            className="rounded-2xl px-5 py-4"
            style={{
              background: surface.raised,
              border: `1px solid ${surface.border}`,
              borderLeft: `2px solid ${gold.base}`,
            }}
          >
            <div className={cls.ceremonialLabel + ' mb-2'}>The setup</div>
            <p
              className="text-[14px] leading-relaxed"
              style={{ color: ink.body, fontFamily: type_.serif }}
            >
              {source.startingConditions.narrative}
            </p>
          </motion.div>
        </div>
      )}

      {/* Debrief — final session reached */}
      {atEnd && (
        <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-5">
          <motion.div
            {...mo.springIn}
            className="rounded-3xl p-6 sm:p-7"
            style={{
              background: `linear-gradient(160deg, ${surface.warm} 0%, ${surface.raised} 100%)`,
              border: `1px solid ${gold.edge}`,
            }}
          >
            <div className={cls.ceremonialLabel + ' mb-3'}>Closing bell</div>
            <div className="flex flex-wrap items-baseline gap-x-6 gap-y-2 mb-4">
              <div>
                <div className="text-[11px] mb-1" style={{ color: ink.faint }}>Final equity</div>
                <div
                  className="tabular-nums"
                  style={{ color: ink.hi, fontFamily: type_.mono, fontSize: 28, fontWeight: 600 }}
                >
                  {fmtUSD(equity, { decimals: 0 })}
                </div>
              </div>
              <div>
                <div className="text-[11px] mb-1" style={{ color: ink.faint }}>Your run</div>
                <div
                  className="tabular-nums"
                  style={{
                    color: pnl >= 0 ? st.profit : st.loss,
                    fontFamily: type_.mono,
                    fontSize: 28,
                    fontWeight: 600,
                  }}
                >
                  {pnl >= 0 ? '+' : ''}{((pnl / (state.initialCash || 50_000)) * 100).toFixed(1)}%
                </div>
              </div>
            </div>
            <div className={cls.sectionLabel + ' mb-1.5'}>How it actually ended</div>
            <p
              className="text-[14px] leading-relaxed mb-5"
              style={{ color: ink.body, fontFamily: type_.serif, fontStyle: 'italic' }}
            >
              {source.outcome}
            </p>
            <div className="flex flex-wrap gap-3">
              <button onClick={onRestart} className={cls.ctaSecondary + ' min-h-[44px]'}>
                Run it again
              </button>
              <button onClick={onExit} className={cls.ctaQuiet + ' min-h-[44px]'}>
                Back to scenarios
              </button>
            </div>
          </motion.div>
        </div>
      )}

      <CompetitionDesk scenario={scenario} dayInComp={dayInComp} meta={{}} />

      {/* Dispatches — the tape so far, with the lesson under each headline */}
      {fired.length > 0 && (
        <div className="max-w-6xl mx-auto px-4 sm:px-6 pb-8">
          <div className={cls.card + ' p-6'}>
            <div className="flex items-baseline justify-between mb-4">
              <h3 style={{ color: ink.hi, fontFamily: type_.serif, fontSize: 20, fontWeight: 500 }}>
                Dispatches
              </h3>
              <div className="text-[12px]" style={{ color: ink.faint, fontFamily: type_.mono }}>
                {fired.length} of {events.length} events
              </div>
            </div>
            <div className="flex flex-col gap-4">
              {fired.map(ev => (
                <div key={ev.idx} className="flex items-start gap-3">
                  <span
                    className="shrink-0 mt-0.5 px-2 py-0.5 rounded-full text-[11px] tabular-nums"
                    style={{
                      color: gold.warm,
                      background: gold.faint,
                      border: `1px solid ${gold.edge}`,
                      fontFamily: type_.mono,
                    }}
                  >
                    D{ev.day}
                  </span>
                  <div className="min-w-0">
                    <div className="text-[14px] font-medium" style={{ color: ink.hi }}>
                      {ev.title}
                    </div>
                    <p className="mt-0.5 text-[13px] leading-relaxed" style={{ color: ink.muted }}>
                      {ev.description}
                    </p>
                    {ev.educational && (
                      <p
                        className="mt-1.5 pl-3 text-[13px] leading-relaxed"
                        style={{
                          color: ink.body,
                          borderLeft: `2px solid ${gold.edge}`,
                          fontFamily: type_.serif,
                          fontStyle: 'italic',
                        }}
                      >
                        {ev.educational}
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
