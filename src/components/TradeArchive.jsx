// Trade Archive — full-page post-trade analysis view.
// Lists every closed trade with a post-exit price move analysis and
// optional reasoning/thesis display.

import React, { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useStore, totalEquity } from '../state/store.jsx'
import { fmtUSD, fmtPct } from '../utils/format.js'

// ---- Inline post-trade analysis (expandable per-trade) ----

function TradePostMortem({ trade, currentPrices }) {
  const [open, setOpen] = useState(false)
  if (!trade) return null

  const currentPrice = currentPrices?.[trade.commodityId]
  const afterMove = currentPrice && trade.exitPrice
    ? ((currentPrice - trade.exitPrice) / trade.exitPrice * 100)
    : null
  const wasRight = trade.pnl > 0
  const exitedEarly = wasRight && afterMove && trade.direction === 'long' && afterMove > 0
  const exitedLate = !wasRight && afterMove && trade.direction === 'long' && afterMove < 0

  const insights = {
    CRUDE: 'Crude is driven by OPEC decisions, EIA inventory data, and USD strength. Real traders check these before entry.',
    NATGAS: 'Natural gas is highly seasonal. Storage vs. 5-year average is the key variable — always check it.',
    GOLD: 'Gold tracks real interest rates (nominal rate minus inflation). When real rates fall, gold rises.',
    COPPER: 'Copper tracks global manufacturing PMI. A China slowdown hits copper before most other markets.',
    WHEAT: 'Agricultural commodities react sharply to weather and geopolitical risk (e.g. Black Sea disruption).'
  }

  return (
    <div className="mt-2">
      <button
        onClick={() => setOpen(s => !s)}
        className="text-micro text-text-secondary hover:text-gold flex items-center gap-1"
      >
        <span>{open ? '▾' : '▸'}</span>
        <span>Post-trade analysis</span>
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden"
          >
            <div className="mt-2 p-3 bg-bg-secondary rounded border-l-2 space-y-2 text-data"
              style={{ borderColor: wasRight ? '#48BB78' : '#FC8181' }}>

              {/* Thesis */}
              {trade.reasoning && (
                <div>
                  <div className="text-micro uppercase tracking-wider text-text-secondary mb-0.5">Your thesis</div>
                  <div className="text-text-secondary italic">"{trade.reasoning}"</div>
                </div>
              )}

              {/* Result */}
              <div>
                <div className="text-micro uppercase tracking-wider text-text-secondary mb-0.5">What happened</div>
                <div style={{ color: wasRight ? '#48BB78' : '#FC8181' }}>
                  {wasRight ? '✓ Trade was profitable' : '✗ Trade was a loss'} — P&L: {trade.pnl >= 0 ? '+' : ''}{trade.pnl?.toFixed ? '$' + trade.pnl.toFixed(0) : trade.pnl}
                </div>
              </div>

              {/* After-exit move */}
              {afterMove !== null && (
                <div>
                  <div className="text-micro uppercase tracking-wider text-text-secondary mb-0.5">Since you exited</div>
                  <div className="text-text-secondary">
                    {trade.commodityId} moved <span style={{ color: afterMove >= 0 ? '#48BB78' : '#FC8181' }}>{afterMove >= 0 ? '+' : ''}{afterMove.toFixed(1)}%</span> after your exit.
                    {exitedEarly && ' You may have exited too early — the move continued.'}
                    {exitedLate && ' The position continued to go against you — the stop-loss would have helped here.'}
                  </div>
                </div>
              )}

              {/* Learning */}
              <div className="pt-1 border-t border-white/5">
                <div className="text-micro uppercase tracking-wider text-text-secondary mb-0.5">Learning point</div>
                <div className="text-text-secondary">{insights[trade.commodityId] || 'Review your entry thesis against what actually moved the market.'}</div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

// ---- Post-trade analysis ----

function postTradeMove(trade, state) {
  const history = state.history?.priceHistory?.[trade.commodityId] || []
  const exitEntry = history.find(h => h.dayIndex === trade.exitDay) || history[history.length - 1]
  const after = history.find(h => h.dayIndex === (trade.exitDay || 0) + 5) || null
  if (!exitEntry || !after) return null
  const move = (after.price - exitEntry.price) / exitEntry.price
  const wasCorrect =
    (trade.direction === 'long' && move > 0.005) ||
    (trade.direction === 'short' && move < -0.005)
  return { move, wasCorrect, afterPrice: after.price }
}

// ---- Sub-components ----

function ExitBadge({ trade, postMove }) {
  if (!postMove) return null

  const { move, wasCorrect } = postMove
  const profitable = (trade.pnl ?? 0) >= 0

  let label, colour
  if (wasCorrect) {
    label = '✓ Good exit'
    colour = 'text-text-secondary border-border'
  } else if (profitable) {
    label = 'Left on table'
    colour = 'text-gold/70 border-gold/30'
  } else {
    label = 'Avoided worse'
    colour = 'text-text-secondary border-border'
  }

  return (
    <span className={`chip ${colour} text-micro`}>{label}</span>
  )
}

function TradeCard({ trade, state }) {
  const [expanded, setExpanded] = useState(false)
  const postMove = postTradeMove(trade, state)
  const positive = (trade.pnl ?? 0) >= 0
  const daysHeld = (trade.exitDay ?? 0) - (trade.openedDay ?? 0)

  return (
    <div className="card p-4 space-y-3">
      <div className="flex flex-col sm:flex-row sm:items-start gap-3">
        {/* Left: identity */}
        <div className="flex-shrink-0 space-y-1 min-w-[140px]">
          <div className="flex items-center gap-2">
            <span className="text-data font-semibold text-text-primary mono">
              {trade.commodityId ?? '—'}
            </span>
            <span className={`chip text-micro ${
              trade.direction === 'long'
                ? 'border-profit/40 text-profit bg-profit/5'
                : 'border-loss/40 text-loss bg-loss/5'
            }`}>
              {trade.direction === 'long' ? 'LONG' : 'SHORT'}
            </span>
          </div>
          <div className="text-micro text-text-secondary">
            D{trade.openedDay ?? '—'} → D{trade.exitDay ?? '—'}
          </div>
          <div className="text-micro text-text-secondary">
            {daysHeld} day{daysHeld !== 1 ? 's' : ''} held
          </div>
          {trade.type && (
            <div className="text-micro text-text-secondary uppercase tracking-wider opacity-60">
              {trade.type}
            </div>
          )}
        </div>

        {/* Center: price + P&L */}
        <div className="flex-1 flex flex-col gap-1">
          <div className="flex items-center gap-2 text-data text-text-secondary">
            <span className="mono">{trade.entryPrice?.toFixed(2) ?? '—'}</span>
            <span className="text-text-secondary opacity-40">→</span>
            <span className="mono">{trade.exitPrice?.toFixed(2) ?? '—'}</span>
          </div>
          <div className={`mono text-h font-semibold ${positive ? 'text-profit' : 'text-loss'}`}>
            {fmtUSD(trade.pnl ?? 0, { sign: true, decimals: 0 })}
          </div>
          {trade.notional != null && (
            <div className="text-micro text-text-secondary">
              notional {fmtUSD(trade.notional, { decimals: 0 })}
            </div>
          )}
        </div>

        {/* Right: post-trade analysis */}
        <div className="flex-shrink-0 min-w-[160px] space-y-1.5 text-right sm:text-right">
          {postMove ? (
            <>
              <div className="text-micro text-text-secondary uppercase tracking-wider">What happened after:</div>
              <div className={`mono text-data ${postMove.move >= 0 ? 'text-profit' : 'text-loss'}`}>
                {fmtPct(postMove.move)} in 5 days
              </div>
              <ExitBadge trade={trade} postMove={postMove} />
            </>
          ) : (
            <div className="text-micro text-text-secondary italic">No post-exit data yet</div>
          )}
        </div>
      </div>

      {/* Thesis block — gold border-left */}
      {trade.thesis && (
        <div className="border-l-2 border-gold/60 pl-3">
          <div className="text-micro text-text-secondary uppercase tracking-wider mb-1">Thesis</div>
          <div className="text-data text-gold/80 leading-relaxed">{trade.thesis}</div>
        </div>
      )}

      {/* Reasoning — collapsible */}
      {trade.reasoning && (
        <div>
          <button
            onClick={() => setExpanded(v => !v)}
            className="text-micro text-text-secondary hover:text-gold transition-colors flex items-center gap-1"
          >
            <span>{expanded ? '▾' : '▸'}</span>
            <span>{expanded ? 'Hide reasoning' : 'Show reasoning'}</span>
          </button>
          {expanded && (
            <div className="mt-2 text-data italic text-text-secondary leading-relaxed pl-3 border-l border-border">
              "{trade.reasoning}"
            </div>
          )}
        </div>
      )}

      {/* Post-trade analysis */}
      <TradePostMortem trade={trade} currentPrices={state.prices} />
    </div>
  )
}

// ---- Main page ----

export default function TradeArchive() {
  const { state } = useStore()
  const [filter, setFilter] = useState('all')   // 'all' | 'wins' | 'losses' | 'thesis'
  const [sortBy, setSortBy] = useState('recent') // 'recent' | 'pnl'

  const equity = (() => { try { return totalEquity(state) } catch { return state?.cash ?? 0 } })()
  const closed = state?.closedTrades ?? []

  // Derived stats
  const wins   = closed.filter(t => (t.pnl ?? 0) > 0)
  const losses = closed.filter(t => (t.pnl ?? 0) < 0)
  const winRate = closed.length > 0 ? wins.length / closed.length : null
  const avgWin  = wins.length > 0 ? wins.reduce((s, t) => s + t.pnl, 0) / wins.length : null
  const avgLoss = losses.length > 0 ? losses.reduce((s, t) => s + t.pnl, 0) / losses.length : null
  const totalPnL = closed.reduce((s, t) => s + (t.pnl ?? 0), 0)

  // Filter
  const filtered = closed.filter(t => {
    if (filter === 'wins')   return (t.pnl ?? 0) > 0
    if (filter === 'losses') return (t.pnl ?? 0) < 0
    if (filter === 'thesis') return !!t.thesis
    return true
  })

  // Sort
  const sorted = filtered.slice().sort((a, b) => {
    if (sortBy === 'pnl') return (b.pnl ?? 0) - (a.pnl ?? 0)
    return (b.exitDay ?? 0) - (a.exitDay ?? 0)
  })

  const FILTERS = [
    { id: 'all',    label: `All (${closed.length})` },
    { id: 'wins',   label: `Wins (${wins.length})` },
    { id: 'losses', label: `Losses (${losses.length})` },
    { id: 'thesis', label: `Has thesis (${closed.filter(t => !!t.thesis).length})` },
  ]

  return (
    <div className="p-3 max-w-[1200px] mx-auto pb-24 space-y-4">

      {/* Header */}
      <div className="card p-4">
        <div className="flex items-start justify-between flex-wrap gap-3">
          <div>
            <div className="text-text-secondary text-micro uppercase tracking-wider">Archive</div>
            <div className="text-h font-semibold text-text-primary mt-1">Trade Archive</div>
          </div>
          <div className="text-right">
            <div className="text-micro text-text-secondary uppercase tracking-wider">Portfolio equity</div>
            <div className="mono text-data text-gold">{fmtUSD(equity, { decimals: 0 })}</div>
          </div>
        </div>

        {/* Stats bar */}
        <div className="mt-4 grid grid-cols-2 sm:grid-cols-5 gap-2 text-data">
          <StatChip label="Total trades" value={closed.length} />
          <StatChip
            label="Win rate"
            value={winRate != null ? fmtPct(winRate, { sign: false }) : '—'}
            colour={winRate != null ? (winRate >= 0.5 ? 'text-profit' : 'text-loss') : ''}
          />
          <StatChip
            label="Avg win"
            value={avgWin != null ? fmtUSD(avgWin, { sign: true, decimals: 0 }) : '—'}
            colour="text-profit"
          />
          <StatChip
            label="Avg loss"
            value={avgLoss != null ? fmtUSD(avgLoss, { sign: true, decimals: 0 }) : '—'}
            colour="text-loss"
          />
          <StatChip
            label="Total P&L"
            value={fmtUSD(totalPnL, { sign: true, decimals: 0 })}
            colour={totalPnL >= 0 ? 'text-profit' : 'text-loss'}
          />
        </div>
      </div>

      {/* Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        {/* Filter chips */}
        <div className="flex flex-wrap gap-2">
          {FILTERS.map(f => (
            <button
              key={f.id}
              onClick={() => setFilter(f.id)}
              className={`chip transition-all ${
                filter === f.id
                  ? 'border-gold text-gold bg-gold/10'
                  : 'hover:border-gold/50 hover:text-text-primary'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        {/* Sort toggles */}
        <div className="flex gap-2">
          <button
            onClick={() => setSortBy('recent')}
            className={`btn text-micro px-3 py-1 ${sortBy === 'recent' ? 'border-gold text-gold' : ''}`}
          >
            Recent
          </button>
          <button
            onClick={() => setSortBy('pnl')}
            className={`btn text-micro px-3 py-1 ${sortBy === 'pnl' ? 'border-gold text-gold' : ''}`}
          >
            By P&L
          </button>
        </div>
      </div>

      {/* Trade list */}
      {sorted.length === 0 && closed.length === 0 ? (
        <div className="card p-8 text-center">
          <div className="text-h font-semibold text-text-secondary">No closed trades yet.</div>
          <div className="text-data text-text-secondary mt-2 max-w-md mx-auto">
            Open and close your first position to begin building your archive.
          </div>
        </div>
      ) : sorted.length === 0 ? (
        <div className="card p-6 text-center text-data text-text-secondary">
          No trades match this filter.
        </div>
      ) : (
        <div className="space-y-3">
          {sorted.map((trade, i) => (
            <TradeCard key={`${trade.commodityId}-${trade.exitDay}-${i}`} trade={trade} state={state} />
          ))}
        </div>
      )}
    </div>
  )
}

function StatChip({ label, value, colour }) {
  return (
    <div className="bg-bg-secondary rounded-lg p-2 border border-border">
      <div className="text-micro text-text-secondary uppercase">{label}</div>
      <div className={`mono text-data ${colour || ''}`}>{value ?? '—'}</div>
    </div>
  )
}
