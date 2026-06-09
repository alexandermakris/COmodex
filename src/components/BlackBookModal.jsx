// BlackBookModal.jsx
// Off-the-books personal trading account. Unlocks at Senior rank and above.
// The player can open long/short positions funded from their personal black book capital,
// independently of the main firm book.

import React, { useState } from 'react'
import { useStore } from '../state/store.jsx'
import { COMMODITY_LIST, COMMODITIES } from '../engine/commodities.js'
import { fmtUSD, fmtPct } from '../utils/format.js'

const SENIOR_RANKS = ['senior', 'vp', 'partner']

// ── Helpers ─────────────────────────────────────────────────────────────────
function commodityColour(id) {
  return COMMODITIES[id]?.colour ?? '#586A5B'
}

function livePositionPnl(pos, prices) {
  const cur = prices?.[pos.commodityId]
  if (!cur || !pos.entryPrice) return 0
  const move = (cur - pos.entryPrice) / pos.entryPrice
  return move * (pos.notional ?? 0) * (pos.direction === 'long' ? 1 : -1)
}

// ── Open position row ────────────────────────────────────────────────────────
function BBPositionRow({ pos, prices, dispatch }) {
  const c = COMMODITIES[pos.commodityId]
  const cur = prices?.[pos.commodityId]
  const pnl = livePositionPnl(pos, prices)
  const pnlClass = pnl >= 0 ? 'text-profit' : 'text-loss'
  const col = commodityColour(pos.commodityId)
  const sym = c?.symbol ?? pos.commodityId
  const move = pos.entryPrice && cur ? (cur - pos.entryPrice) / pos.entryPrice : 0

  return (
    <div className="bg-bg-secondary rounded-lg p-3 border border-border flex items-center justify-between gap-2">
      <div className="flex items-center gap-2 min-w-0">
        <span className="text-data mono font-semibold" style={{ color: col }}>{sym}</span>
        <span className={`chip text-micro ${pos.direction === 'long' ? 'text-profit border-profit' : 'text-loss border-loss'}`}>
          {pos.direction.toUpperCase()}
        </span>
        <span className="text-micro text-text-secondary mono truncate">
          {pos.entryPrice?.toFixed(2) ?? '—'} → {cur?.toFixed(2) ?? '—'}
          {' '}({fmtPct(move, { sign: true })})
        </span>
      </div>
      <div className="flex items-center gap-2 shrink-0">
        <span className={`text-data mono font-semibold ${pnlClass}`}>
          {fmtUSD(pnl, { sign: true })}
        </span>
        <button
          className="btn text-micro"
          onClick={() => dispatch({ type: 'BB_CLOSE_POSITION', id: pos.id })}
        >
          Close
        </button>
      </div>
    </div>
  )
}

// ── New trade form ──────────────────────────────────────────────────────────
function NewTradeForm({ blackBook, prices, dispatch }) {
  const [selected, setSelected] = useState(COMMODITY_LIST[0]?.id ?? null)
  const [dir, setDir] = useState('long')
  const [size, setSize] = useState(10)

  const availableCash = blackBook.cash ?? 0
  const notional = (availableCash * size) / 100

  function handleOpen() {
    if (!selected) return
    dispatch({ type: 'BB_OPEN_POSITION', commodityId: selected, direction: dir, sizePct: size })
  }

  return (
    <div className="space-y-3">
      <div className="text-micro text-text-secondary uppercase tracking-wider">New Trade</div>

      {/* Commodity select */}
      <div>
        <label className="text-micro text-text-secondary block mb-1">Commodity</label>
        <select
          className="w-full bg-bg-secondary border border-border rounded-lg px-3 py-2 text-micro mono text-text-primary focus:outline-none focus:border-gold"
          value={selected ?? ''}
          onChange={e => setSelected(e.target.value)}
        >
          {COMMODITY_LIST.map(c => (
            <option key={c.id} value={c.id}>
              {c.symbol} — {c.name}
            </option>
          ))}
        </select>
      </div>

      {/* Direction toggle */}
      <div>
        <label className="text-micro text-text-secondary block mb-1">Direction</label>
        <div className="flex gap-2">
          <button
            className={`btn text-micro flex-1 ${dir === 'long' ? 'btn-primary' : ''}`}
            onClick={() => setDir('long')}
          >
            ↑ Long
          </button>
          <button
            className={`btn text-micro flex-1 ${dir === 'short' ? 'border-loss text-loss' : ''}`}
            style={dir === 'short' ? { borderColor: '#BE3A2B', color: '#BE3A2B' } : {}}
            onClick={() => setDir('short')}
          >
            ↓ Short
          </button>
        </div>
      </div>

      {/* Size slider */}
      <div>
        <div className="flex justify-between mb-1">
          <label className="text-micro text-text-secondary">Size — {size}% of book</label>
          <span className="text-micro mono text-gold">{fmtUSD(notional)}</span>
        </div>
        <input
          type="range"
          min={5}
          max={50}
          step={5}
          value={size}
          onChange={e => setSize(Number(e.target.value))}
          className="w-full accent-yellow-500"
        />
        <div className="flex justify-between mt-0.5">
          <span className="text-micro text-text-secondary">5%</span>
          <span className="text-micro text-text-secondary">50%</span>
        </div>
      </div>

      {/* Current price preview */}
      {selected && prices?.[selected] && (
        <div className="text-micro text-text-secondary mono">
          Current: <span className="text-text-primary">{fmtUSD(prices[selected])}</span>
          {' '}· Notional: <span className="text-text-primary">{fmtUSD(notional)}</span>
        </div>
      )}

      <button
        className="btn btn-primary text-micro w-full"
        onClick={handleOpen}
        disabled={!selected}
      >
        Open trade
      </button>
    </div>
  )
}

// ── Main export ──────────────────────────────────────────────────────────────
export default function BlackBookModal() {
  const { state, dispatch } = useStore()
  const [open, setOpen] = useState(false)

  // Gate: only senior, vp, partner
  if (!SENIOR_RANKS.includes(state.rank)) return null
  // Gate: feature must exist in state
  if (!state.blackBook) return null

  const blackBook = state.blackBook
  const prices = state.prices ?? {}

  // Equity = cash + sum of live PnL on open positions
  const openPnlTotal = (blackBook.positions ?? []).reduce(
    (sum, pos) => sum + livePositionPnl(pos, prices),
    0
  )
  const equity = (blackBook.cash ?? 0) + openPnlTotal
  const startCash = blackBook.startCash ?? blackBook.cash ?? 0
  const returnPct = startCash > 0 ? (equity - startCash) / startCash : 0
  const returnClass = returnPct >= 0 ? 'text-profit' : 'text-loss'

  return (
    <>
      {/* Floating trigger button */}
      <button
        className="btn text-micro flex items-center gap-2"
        onClick={() => setOpen(true)}
      >
        <span>📓 Black Book</span>
        <span className="mono text-gold">{fmtUSD(equity)}</span>
      </button>

      {/* Modal overlay */}
      {open && (
        <div
          className="fixed inset-0 z-40 flex items-center justify-center p-4"
          style={{ background: 'rgba(0,0,0,0.6)' }}
          onClick={e => { if (e.target === e.currentTarget) setOpen(false) }}
        >
          <div className="card w-full max-w-lg max-h-[90vh] overflow-y-auto p-5 space-y-5">
            {/* Header */}
            <div className="flex items-center justify-between">
              <div>
                <div className="text-h text-text-primary">📓 Personal Book</div>
                <div className="text-micro text-text-secondary mono tracking-wide">Off Desk</div>
              </div>
              <button
                className="btn text-micro"
                onClick={() => setOpen(false)}
                aria-label="Close"
              >
                ✕
              </button>
            </div>

            {/* Disclaimer */}
            <div className="text-micro text-loss leading-relaxed border border-loss rounded-lg px-3 py-2">
              This account is separate from your firm book. Losses are personal. Gains are yours.
            </div>

            {/* Equity summary */}
            <div className="bg-bg-secondary rounded-lg p-4 border border-border space-y-2">
              <div className="text-micro text-text-secondary uppercase tracking-wider">Account Equity</div>
              <div className="flex items-end justify-between">
                <span className="text-3xl mono font-bold text-gold">{fmtUSD(equity)}</span>
                <span className={`text-data mono font-semibold ${returnClass}`}>
                  {fmtPct(returnPct, { sign: true })}
                </span>
              </div>
              <div className="flex gap-3 flex-wrap">
                <span className="text-micro text-text-secondary mono">
                  Start: <span className="text-text-primary">{fmtUSD(startCash)}</span>
                </span>
                <span className="text-micro text-text-secondary mono">
                  Cash: <span className="text-text-primary">{fmtUSD(blackBook.cash)}</span>
                </span>
                <span className="text-micro text-text-secondary mono">
                  Open PnL: <span className={openPnlTotal >= 0 ? 'text-profit' : 'text-loss'}>{fmtUSD(openPnlTotal, { sign: true })}</span>
                </span>
              </div>
            </div>

            {/* Open positions */}
            {(blackBook.positions ?? []).length > 0 && (
              <div className="space-y-2">
                <div className="text-micro text-text-secondary uppercase tracking-wider">Open Positions</div>
                {blackBook.positions.map(pos => (
                  <BBPositionRow
                    key={pos.id}
                    pos={pos}
                    prices={prices}
                    dispatch={dispatch}
                  />
                ))}
              </div>
            )}

            {/* Closed trades summary */}
            {(blackBook.closedTrades ?? []).length > 0 && (
              <div className="space-y-1">
                <div className="text-micro text-text-secondary uppercase tracking-wider">
                  Closed Trades ({blackBook.closedTrades.length})
                </div>
                <div className="text-micro text-text-secondary mono">
                  Total realised P&L:{' '}
                  <span className={blackBook.totalPnl >= 0 ? 'text-profit' : 'text-loss'}>
                    {fmtUSD(blackBook.totalPnl ?? 0, { sign: true })}
                  </span>
                </div>
              </div>
            )}

            {/* Divider */}
            <div className="border-t border-border" />

            {/* New trade form */}
            <NewTradeForm
              blackBook={blackBook}
              prices={prices}
              dispatch={dispatch}
            />
          </div>
        </div>
      )}
    </>
  )
}
