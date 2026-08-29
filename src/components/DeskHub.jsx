import React, { useMemo, useRef, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useStore, advanceCareer, currentPnL, totalEquity } from '../state/store.jsx'
import { nextCatalyst } from '../engine/interrupts.js'
import { rankedCohort } from '../engine/careerCohort.js'
import { checkCohortPromotion } from '../engine/cohortPromotion.js'
import { rankById, tenureStatus } from '../engine/ranks.js'
import { COMMODITIES } from '../engine/commodities.js'
import { firmById } from '../data/firms.js'
import CareerInterrupt, { interruptFlagStillSet } from './CareerInterrupt.jsx'

// DeskHub — the Career Hub. The screen the player lives on.
//
// This is the DESK tab of the five-tab architecture in CORE_LOOP §2.14, and it
// replaces DailyLoop as the landing surface. The loop it drives is the whole
// point of Milestones 1-2:
//
//     land here → pick a horizon → ADVANCE → the world runs → you are
//     interrupted only when the ledger says so → land here again
//
// Two rules from the spec govern what this file does NOT do:
//
//   §2.2  No forced digest. A quiet advance updates these cards in place and
//         says nothing. The digest is available on demand and offered
//         automatically only when the engine flags it notable — never as a
//         screen you must dismiss to carry on.
//   §2.15 Restrained and institutional. The advance runs behind a plain
//         date-counter, not a cutscene.

const HORIZONS = [
  { key: 'day',      label: 'Day' },
  { key: 'week',     label: 'Week' },
  { key: 'month',    label: 'Month' },
  { key: 'catalyst', label: 'Next Catalyst' },
]

const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']

// Compact money. The Hub shows a lot of numbers at a glance and full
// $1,234,567.00 strings wreck the column rhythm; utils/format's fmtUSD stays
// the right call anywhere the exact figure matters.
function money(n) {
  if (n == null || !isFinite(n)) return '—'
  const neg = n < 0
  const a = Math.abs(n)
  const s = a >= 1_000_000 ? `${(a / 1_000_000).toFixed(a >= 10_000_000 ? 0 : 1)}m`
          : a >= 10_000    ? `${(a / 1_000).toFixed(0)}k`
          : a >= 1_000     ? `${(a / 1_000).toFixed(1)}k`
          : a.toFixed(0)
  return `${neg ? '−' : ''}$${s}`
}

function dateLabel(dayIndex) {
  let d = dayIndex, year = 0
  while (d >= 365) { d -= 365; year += 1 }
  const MD = [31,28,31,30,31,30,31,31,30,31,30,31]
  let m = 0
  while (d >= MD[m]) { d -= MD[m]; m += 1 }
  return `${MONTHS[m]} ${d + 1}, Yr ${year + 1}`
}

// ─── shared shells ──────────────────────────────────────────────────────────

function Card({ title, children, right, className = '' }) {
  return (
    <div className={`rounded-xl border bg-[#0D1220] p-5 ${className}`} style={{ borderColor: '#1C2333' }}>
      <div className="flex items-baseline justify-between gap-3">
        <div className="mono text-[10px] uppercase tracking-[0.24em] text-[#5A6878]">{title}</div>
        {right}
      </div>
      <div className="mt-3">{children}</div>
    </div>
  )
}

function Stat({ label, value, tone }) {
  const colour = tone === 'profit' ? '#48BB78' : tone === 'loss' ? '#FC8181' : '#F7FAFC'
  return (
    <div>
      <div className="mono text-[10px] uppercase tracking-[0.18em] text-[#5A6878]">{label}</div>
      <div className="mono mt-1 text-[18px] tabular-nums" style={{ color: colour }}>{value}</div>
    </div>
  )
}

// ─── cards ──────────────────────────────────────────────────────────────────

function BookCard({ state }) {
  const equity = totalEquity(state)
  const open = state.positions || []
  const unreal = currentPnL(state)
  const exposure = open.reduce((s, p) => s + Math.abs(p.notional || 0), 0)
  return (
    <Card title="Book" right={
      <span className="mono text-[10px] text-[#5A6878]">{open.length} open</span>
    }>
      <div className="grid grid-cols-3 gap-4">
        <Stat label="Equity" value={money(equity)} />
        <Stat label="Unrealised" value={money(unreal)}
              tone={unreal > 0 ? 'profit' : unreal < 0 ? 'loss' : undefined} />
        <Stat label="Exposure" value={equity ? `${Math.round(exposure / equity * 100)}%` : '—'} />
      </div>
      {open.length > 0 && (
        <div className="mt-4 flex flex-wrap gap-2">
          {open.slice(0, 6).map(p => {
            const now = state.prices?.[p.commodityId]
            const pct = now && p.entryPrice
              ? ((now - p.entryPrice) / p.entryPrice) * 100 * (p.direction === 'short' ? -1 : 1)
              : 0
            return (
              <span key={p.id} className="mono text-[11px] px-2 py-1 rounded border"
                    style={{ borderColor: '#2D3748', color: pct >= 0 ? '#68D391' : '#FEB2B2' }}>
                {p.commodityId} {pct >= 0 ? '+' : ''}{pct.toFixed(1)}%
              </span>
            )
          })}
        </div>
      )}
      {open.length === 0 && (
        <div className="mt-3 text-[13px] text-[#5A6878]">Flat. Nothing at risk.</div>
      )}
    </Card>
  )
}

function CareerCard({ state }) {
  const rank = rankById(state.rank)
  const tenure = tenureStatus(state)
  const promo = useMemo(() => {
    try { return checkCohortPromotion(state) } catch { return null }
  }, [state.dayIndex, state.rank])
  const blocker = promo?.eligible
    ? 'Review available'
    : ({
        terminal_rank: 'Top of the ladder',
        no_cohort: '—',
        not_in_cohort: '—',
        tenure: 'Time in seat',
        position: 'Cohort position',
        quarters: 'Consistency',
        slot: 'No seat open',
      }[promo?.blockedBy] || (promo?.blockedBy || '').replace(/_/g, ' ') || '—')

  return (
    <Card title="Career" right={<span className="mono text-[10px] text-[#5A6878]">{tenure.daysInRank}d in seat</span>}>
      <div className="text-[20px] font-semibold text-[#F7FAFC]">{rank.label}</div>
      <div className="mt-1 text-[12px] text-[#8899AA]">{firmById(state.firmId)?.name || state.firmId} · {state.cityId}</div>
      <div className="mt-4 pt-3 border-t" style={{ borderColor: '#1C2333' }}>
        <div className="mono text-[10px] uppercase tracking-[0.18em] text-[#5A6878]">Next promotion</div>
        <div className="mt-1 text-[13px]" style={{ color: promo?.eligible ? '#C8A84B' : '#CBD5E0' }}>
          {blocker}
        </div>
      </div>
    </Card>
  )
}

function CohortCard({ state }) {
  const ranked = useMemo(() => {
    try { return rankedCohort(state.careerCohort) || [] } catch { return [] }
  }, [state.careerCohort])
  const me = ranked.find(r => r.isPlayer)
  if (!me) return null
  return (
    <Card title="Cohort" right={<span className="mono text-[10px] text-[#5A6878]">{ranked.length} joined with you</span>}>
      <div className="flex items-baseline gap-2">
        <span className="mono text-[28px] tabular-nums text-[#C8A84B]">{me.position}</span>
        <span className="mono text-[13px] text-[#5A6878]">of {ranked.length}</span>
      </div>
      <div className="mt-3 space-y-1">
        {ranked.slice(0, 4).map(m => (
          <div key={m.id || m.name}
               className="flex items-center justify-between text-[12px]"
               style={{ color: m.isPlayer ? '#F7FAFC' : '#8899AA' }}>
            <span className="truncate">{m.position}. {m.isPlayer ? 'You' : m.name}</span>
            <span className="mono tabular-nums">{money(m.equity)}</span>
          </div>
        ))}
      </div>
    </Card>
  )
}

function ObjectivesCard({ state }) {
  const ro = state.rankObjectives
  if (!ro?.objectives?.length) return null
  return (
    <Card title="Objectives">
      <div className="space-y-2">
        {ro.objectives.map(o => {
          const done = o.complete || o.completed || (o.current ?? 0) >= (o.target ?? Infinity)
          return (
            <div key={o.id} className="flex items-start gap-2 text-[13px]">
              <span className="mono mt-[2px] text-[11px]" style={{ color: done ? '#48BB78' : '#5A6878' }}>
                {done ? '✓' : '·'}
              </span>
              <span className="flex-1" style={{ color: done ? '#8899AA' : '#CBD5E0' }}>{o.text}</span>
              {!done && o.target != null && (
                <span className="mono text-[11px] tabular-nums text-[#5A6878]">
                  {/* A win-rate objective is a percentage, not a tally —
                      "0/52" reads as 52 trades to go. */}
                  {o.type === 'win_rate'
                    ? `${o.current ?? 0}% of ${o.target}%`
                    : `${o.current ?? 0}/${o.target}`}
                </span>
              )}
            </div>
          )
        })}
      </div>
    </Card>
  )
}

function MarketCard({ state, movers }) {
  const rows = movers && movers.length ? movers : null
  return (
    <Card title="Markets">
      {rows ? (
        <div className="space-y-1.5">
          {rows.slice(0, 5).map(m => (
            <div key={m.id} className="flex items-center justify-between text-[13px]">
              <span className="text-[#CBD5E0] truncate">{COMMODITIES[m.id]?.name || m.id}</span>
              <span className="mono tabular-nums" style={{ color: m.pct >= 0 ? '#68D391' : '#FEB2B2' }}>
                {m.pct >= 0 ? '+' : ''}{m.pct.toFixed(1)}%
              </span>
            </div>
          ))}
        </div>
      ) : (
        <div className="text-[13px] text-[#5A6878]">Advance to see what moves.</div>
      )}
    </Card>
  )
}

function HeadlinesCard({ state }) {
  const log = (state.commodTimesLog || []).slice(-4).reverse()
  if (log.length === 0) return null
  return (
    <Card title="The wire">
      <div className="space-y-2">
        {log.map((a, i) => (
          <div key={a.id || i} className="text-[13px] leading-snug text-[#A0AEC0]">
            {a.headline || a.title || a.text}
          </div>
        ))}
      </div>
    </Card>
  )
}

// ─── digest (on demand, or offered when notable) ───────────────────────────

function DigestPanel({ digest, onClose }) {
  if (!digest) return null
  const up = digest.pnl >= 0
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
      className="rounded-xl border bg-[#0D1220] p-6" style={{ borderColor: '#2D3748' }}
    >
      <div className="flex items-baseline justify-between">
        <div className="mono text-[10px] uppercase tracking-[0.24em] text-[#5A6878]">
          {digest.daysSimulated} {digest.daysSimulated === 1 ? 'day' : 'days'} · {dateLabel(digest.fromDay)} → {dateLabel(digest.toDay)}
        </div>
        <button onClick={onClose} className="mono text-[11px] text-[#5A6878] hover:text-[#F7FAFC]">close</button>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-6 sm:grid-cols-4">
        <Stat label="P&L" value={money(digest.pnl)} tone={up ? 'profit' : 'loss'} />
        <Stat label="Change" value={`${up ? '+' : ''}${digest.pnlPct.toFixed(2)}%`} tone={up ? 'profit' : 'loss'} />
        <Stat label="Events" value={String(digest.events.length)} />
        <Stat label="Closed" value={String(digest.closedTrades.length)} />
      </div>

      {digest.movers.length > 0 && (
        <div className="mt-5">
          <div className="mono text-[10px] uppercase tracking-[0.18em] text-[#5A6878]">What moved</div>
          <div className="mt-2 flex flex-wrap gap-2">
            {digest.movers.map(m => (
              <span key={m.id} className="mono text-[11px] px-2 py-1 rounded border"
                    style={{ borderColor: '#2D3748', color: m.pct >= 0 ? '#68D391' : '#FEB2B2' }}>
                {m.id} {m.pct >= 0 ? '+' : ''}{m.pct.toFixed(1)}%
              </span>
            ))}
          </div>
        </div>
      )}

      {digest.events.length > 0 && (
        <div className="mt-5">
          <div className="mono text-[10px] uppercase tracking-[0.18em] text-[#5A6878]">On the tape</div>
          <div className="mt-2 space-y-1.5">
            {digest.events.slice(-6).map((e, i) => (
              <div key={`${e.id}-${i}`} className="flex gap-3 text-[13px]">
                <span className="mono text-[11px] text-[#5A6878] shrink-0">{dateLabel(e.day)}</span>
                <span className="text-[#CBD5E0]">{e.label || e.title}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </motion.div>
  )
}

// ─── advance overlay ───────────────────────────────────────────────────────
//
// Deliberately plain: a date counting forward. The pacing should be felt as
// time passing, not performed at the player (§2.15).

function AdvanceOverlay({ from, to }) {
  const [shown, setShown] = useState(from)
  React.useEffect(() => {
    if (to <= from) return
    const total = to - from
    const start = performance.now()
    const dur = Math.min(700, 180 + total * 22)
    let raf
    const tick = (now) => {
      const t = Math.min(1, (now - start) / dur)
      setShown(Math.round(from + total * t))
      if (t < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [from, to])

  return (
    <motion.div
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      transition={{ duration: 0.15 }}
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#0A0E1A]/95"
    >
      <div className="mono text-[10px] uppercase tracking-[0.32em] text-[#5A6878]">Advancing</div>
      <div className="mono mt-3 text-[28px] tabular-nums text-[#C8A84B]">{dateLabel(shown)}</div>
    </motion.div>
  )
}

// ─── the hub ───────────────────────────────────────────────────────────────

export default function DeskHub({ onOpenDesk }) {
  const { state, dispatch } = useStore()
  const [horizon, setHorizon] = useState('week')
  const [stop, setStop] = useState(null)
  const [digest, setDigest] = useState(null)
  const [showDigest, setShowDigest] = useState(false)
  const [running, setRunning] = useState(null)   // { from, to }
  const busy = useRef(false)

  // Open the day if it is not already open. START_DAY seeds the calendar (and
  // with it the catalyst horizon), the cohort and the day's objectives — a
  // career that has never been advanced has none of them, and the Hub would
  // render half its cards empty.
  React.useEffect(() => {
    if (!state.calendar || !state.careerCohort) dispatch({ type: 'START_DAY' })
  }, [state.calendar, state.careerCohort])

  const catalyst = useMemo(() => {
    try { return nextCatalyst(state) } catch { return null }
  }, [state.dayIndex, state.positions, state.calendar])

  // An interrupt clears when the surface behind it clears its own flag. For
  // the ledger's own opportunity cards there is no flag — the player dismisses.
  const stopLive = stop && (
    !interruptFlagStillSet(state, stop.reason) ? stop.__ack !== true : true
  )

  const runAdvance = async () => {
    if (busy.current) return
    busy.current = true
    const from = state.dayIndex
    try {
      const result = advanceCareer(state, { horizon })
      setRunning({ from, to: result.state.dayIndex })
      dispatch({ type: 'REPLACE_STATE', state: result.state })
      setDigest(result.digest)
      // Let the counter finish before revealing anything.
      await new Promise(r => setTimeout(r, Math.min(760, 240 + result.digest.daysSimulated * 22)))
      setRunning(null)
      if (result.stop && result.stop.tier >= 1) {
        setStop(result.stop)
        setShowDigest(false)
      } else {
        // §2.2 — a quiet advance updates the Hub and says nothing. The digest
        // is only OFFERED when the engine flags it notable; it never blocks.
        setShowDigest(!!result.digest.notable)
      }
    } finally {
      busy.current = false
    }
  }

  const dismissStop = () => {
    setStop(null)
    if (digest?.notable) setShowDigest(true)
  }

  if (stop && stopLive) {
    return (
      <CareerInterrupt
        stop={stop}
        onDismiss={dismissStop}
        onOpenBook={() => { setStop(null); onOpenDesk?.() }}
      />
    )
  }
  // The surface cleared its own flag while mounted — fall back to the Hub.
  if (stop && !stopLive) setTimeout(() => setStop(null), 0)

  const equity = totalEquity(state)
  const rank = rankById(state.rank)

  return (
    <div className="min-h-screen bg-[#0A0E1A] text-[#F7FAFC]">
      <AnimatePresence>
        {running && <AdvanceOverlay key="adv" from={running.from} to={running.to} />}
      </AnimatePresence>

      <div className="mx-auto w-full max-w-[1120px] px-5 py-8">

        {/* identity */}
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="mono text-[10px] uppercase tracking-[0.28em] text-[#5A6878]">The desk</div>
            <h1 className="mt-1 text-[30px] leading-none font-semibold"
                style={{ fontFamily: "'Playfair Display', Georgia, serif" }}>
              {state.name || state.playerName || 'Trader'}
            </h1>
            <div className="mt-1.5 text-[13px] text-[#8899AA]">
              {rank.label} · {state.cityId} · {dateLabel(state.dayIndex)}
            </div>
          </div>
          <div className="text-right">
            <div className="mono text-[10px] uppercase tracking-[0.18em] text-[#5A6878]">Equity</div>
            <div className="mono text-[28px] tabular-nums text-[#F7FAFC]">{money(equity)}</div>
          </div>
        </div>

        {/* NEXT — §2.10, never empty */}
        <div className="mt-7 rounded-xl border p-5"
             style={{ borderColor: 'rgba(200,168,75,0.30)', background: 'rgba(200,168,75,0.06)' }}>
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="mono text-[10px] uppercase tracking-[0.28em] text-[#C8A84B]">Next</div>
              <div className="mt-1.5 text-[18px] text-[#F7FAFC]">
                {catalyst ? catalyst.title : 'Nothing scheduled'}
              </div>
              {catalyst && (
                <div className="mt-0.5 mono text-[11px] text-[#8899AA]">
                  {catalyst.daysAway === 0 ? 'today' : `in ${catalyst.daysAway} ${catalyst.daysAway === 1 ? 'day' : 'days'}`}
                  {catalyst.kind === 'market' ? ' · your exposure' : ' · career'}
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="flex rounded-lg border overflow-hidden" style={{ borderColor: '#2D3748' }}>
                {HORIZONS.map(h => (
                  <button
                    key={h.key}
                    onClick={() => setHorizon(h.key)}
                    className="px-3 py-2 text-[12px] transition-colors min-h-[40px]"
                    style={{
                      background: horizon === h.key ? 'rgba(200,168,75,0.16)' : 'transparent',
                      color: horizon === h.key ? '#C8A84B' : '#8899AA',
                    }}
                  >
                    {h.label}
                  </button>
                ))}
              </div>
              <button
                onClick={runAdvance}
                disabled={!!running}
                className="px-7 py-2.5 rounded-lg text-[13px] font-semibold min-h-[44px] tracking-wide transition-colors disabled:opacity-50"
                style={{ background: '#C8A84B', color: '#0A0E1A' }}
              >
                ADVANCE
              </button>
            </div>
          </div>
        </div>

        {/* digest — offered, never forced */}
        <AnimatePresence>
          {showDigest && digest && (
            <div className="mt-5">
              <DigestPanel digest={digest} onClose={() => setShowDigest(false)} />
            </div>
          )}
        </AnimatePresence>

        {!showDigest && digest && (
          <button
            onClick={() => setShowDigest(true)}
            className="mt-4 mono text-[11px] uppercase tracking-[0.18em] text-[#5A6878] hover:text-[#C8A84B] transition-colors"
          >
            What happened?
          </button>
        )}

        {/* the balanced hub — CORE_LOOP §2.9 */}
        <div className="mt-6 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          <BookCard state={state} />
          <CareerCard state={state} />
          <CohortCard state={state} />
          <ObjectivesCard state={state} />
          <MarketCard state={state} movers={digest?.movers} />
          <HeadlinesCard state={state} />
        </div>

        <div className="mt-8 flex justify-between">
          <button
            onClick={onOpenDesk}
            className="mono text-[11px] uppercase tracking-[0.18em] text-[#5A6878] hover:text-[#C8A84B] transition-colors"
          >
            Open the trading desk →
          </button>
        </div>
      </div>
    </div>
  )
}
