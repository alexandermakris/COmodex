import React from 'react'
import { useStore, currentPnL } from '../state/store.jsx'
import { COMMODITIES } from '../engine/commodities.js'
import { fmtUSD, fmtPct, pnlColour } from '../utils/format.js'
import Sparkline from './Sparkline.jsx'

export default function Positions() {
  const { state, dispatch } = useStore()
  if (!state.positions.length) {
    return (
      <div className="card p-4">
        <div className="text-text-secondary text-micro uppercase tracking-wider">Open Positions</div>
        <div className="text-data text-text-secondary mt-3">No open positions. Pick a commodity in Markets.</div>
      </div>
    )
  }
  return (
    <div className="card p-4 space-y-3">
      <div className="text-text-secondary text-micro uppercase tracking-wider">Open Positions</div>
      {state.positions.map(p => {
        if (p.type === 'spread') return <SpreadPosition key={p.id} p={p} state={state} dispatch={dispatch} />
        if (p.type === 'option') return <OptionPosition key={p.id} p={p} state={state} dispatch={dispatch} />
        return <StandardPosition key={p.id} p={p} state={state} dispatch={dispatch} />
      })}
    </div>
  )
}

function StandardPosition({ p, state, dispatch }) {
  const c = COMMODITIES[p.commodityId]
  const cur = state.prices[p.commodityId]
  if (!c || !cur) return null
  const move = (cur - p.entryPrice) / p.entryPrice
  const pnl = move * p.notional * (p.direction === 'long' ? 1 : -1)
  const spark = state.history.priceHistory[p.commodityId]?.slice(-14) || []
  // Position aging visual
  const holdDays = (state.dayIndex ?? 0) - (p.openedDay ?? state.dayIndex ?? 0)
  const ageBorder = holdDays >= 14 ? '#68D391'   // seasoned — green (conviction hold)
    : holdDays >= 7  ? '#EEB765'                 // developing — gold
    : holdDays >= 3  ? '#4299E1'                 // established — blue
    : undefined                                   // fresh — default
  const ageLabel = holdDays >= 14 ? `${holdDays}d — conviction`
    : holdDays >= 7  ? `${holdDays}d — developing`
    : holdDays >= 3  ? `${holdDays}d`
    : holdDays > 0   ? `${holdDays}d`
    : null
  return (
    <div className="bg-bg-secondary rounded-lg p-3 border"
      style={{ borderColor: ageBorder ?? 'var(--border, #282D33)', boxShadow: holdDays >= 14 ? '0 0 8px rgba(104,211,145,0.25)' : undefined }}>
      <div className="flex justify-between items-start">
        <div>
          <div className="text-data font-semibold flex items-center gap-2">
            <span style={{ color: c.colour }}>{c.symbol}</span>
            <span className={p.direction === 'long' ? 'text-profit' : 'text-loss'}>{p.direction.toUpperCase()}</span>
            <span className="text-text-secondary mono">{p.sizePct}% × {p.leverage}×</span>
          </div>
          <div className="text-micro text-text-secondary mono flex items-center gap-2">
            <span>Entry {p.entryPrice.toFixed(2)} → {cur.toFixed(2)} ({fmtPct(move)})</span>
            {ageLabel && <span style={{ color: ageBorder ?? '#A6A5A9' }} className="text-micro">{ageLabel}</span>}
          </div>
        </div>
        <div className="text-right">
          {spark.length > 1 && <Sparkline data={spark.map(d => d?.price ?? d)} color={c.colour} width={60} height={20} />}
          <div className={`mono text-data ${pnlColour(pnl)}`}>{fmtUSD(pnl, { sign: true, decimals: 0 })}</div>
        </div>
      </div>
      <div className="text-micro text-text-secondary italic mt-1 line-clamp-2">"{p.reasoning}"</div>
      {(p.stopLoss || p.takeProfit) && (
        <div className="flex gap-2 mt-1">
          {p.stopLoss   && <span className="text-micro mono text-loss">SL −{(p.stopLoss*100).toFixed(0)}%</span>}
          {p.takeProfit && <span className="text-micro mono text-profit">TP +{(p.takeProfit*100).toFixed(0)}%</span>}
        </div>
      )}
      <div className="flex justify-end gap-1 mt-2 flex-wrap">
        <button className="text-micro px-2 py-0.5 rounded border border-[#EEB76544] text-[#EEB765] hover:border-[#EEB765]"
          title="Scale in: add 25% more to this position at current price"
          onClick={() => dispatch({ type: 'SCALE_POSITION', id: p.id, fraction: 0.25 })}>
          +25%
        </button>
        <button className="text-micro px-2 py-0.5 rounded border border-border text-text-secondary hover:text-text-primary"
          onClick={() => dispatch({ type: 'PARTIAL_CLOSE_POSITION', id: p.id, fraction: 0.25 })}>
          −25%
        </button>
        <button className="text-micro px-2 py-0.5 rounded border border-border text-text-secondary hover:text-text-primary"
          onClick={() => dispatch({ type: 'PARTIAL_CLOSE_POSITION', id: p.id, fraction: 0.5 })}>
          −50%
        </button>
        <button className="text-micro px-2 py-0.5 rounded border border-border text-text-secondary hover:text-text-primary"
          onClick={() => dispatch({ type: 'PARTIAL_CLOSE_POSITION', id: p.id, fraction: 0.75 })}>
          −75%
        </button>
        <button className="btn-danger text-micro" onClick={() => dispatch({ type: 'CLOSE_POSITION', id: p.id })}>
          Close
        </button>
      </div>
    </div>
  )
}

function SpreadPosition({ p, state, dispatch }) {
  const cA = COMMODITIES[p.legA]
  const cB = COMMODITIES[p.legB]
  const curA = state.prices[p.legA]
  const curB = state.prices[p.legB]
  if (!cA || !cB || !curA || !curB) return null
  const pnlA = ((curA - p.entryPriceA) / p.entryPriceA) * p.notional
  const pnlB = ((curB - p.entryPriceB) / p.entryPriceB) * p.notional
  const pnl = pnlA - pnlB
  return (
    <div className="bg-bg-secondary rounded-lg p-3 border border-border">
      <div className="flex justify-between items-start">
        <div>
          <div className="text-data font-semibold flex items-center gap-2">
            <span className="chip text-micro border-text-secondary text-text-secondary">SPREAD</span>
            <span className="text-profit" style={{ color: cA.colour }}>L {cA.symbol}</span>
            <span className="text-text-secondary">/</span>
            <span className="text-loss" style={{ color: cB.colour }}>S {cB.symbol}</span>
          </div>
          <div className="text-micro text-text-secondary mono">
            {cA.symbol}: {p.entryPriceA.toFixed(2)} → {curA.toFixed(2)} &nbsp;
            {cB.symbol}: {p.entryPriceB.toFixed(2)} → {curB.toFixed(2)}
          </div>
        </div>
        <div className="text-right">
          <div className={`mono text-data ${pnlColour(pnl)}`}>{fmtUSD(pnl, { sign: true, decimals: 0 })}</div>
          <div className="text-micro text-text-secondary">{fmtUSD(p.notional, { decimals: 0 })}/leg</div>
        </div>
      </div>
      {p.reasoning && (
        <div className="text-micro text-text-secondary italic mt-1 line-clamp-2">"{p.reasoning}"</div>
      )}
      <div className="flex justify-end mt-2">
        <button className="btn-danger text-micro" onClick={() => dispatch({ type: 'CLOSE_POSITION', id: p.id })}>
          Close Spread
        </button>
      </div>
    </div>
  )
}

function OptionPosition({ p, state, dispatch }) {
  const c = COMMODITIES[p.commodityId]
  const cur = state.prices[p.commodityId]
  if (!c || !cur) return null
  const sign = p.optionKind === 'call' ? 1 : -1
  const intrinsic = Math.max(0, (cur - p.strike) * sign)
  const markValue = intrinsic / p.entryPrice * p.notional * 5
  const pnl = markValue - p.premium
  const daysLeft = p.expiryDay - state.dayIndex
  const isITM = intrinsic > 0
  return (
    <div className="bg-bg-secondary rounded-lg p-3 border border-border">
      <div className="flex justify-between items-start">
        <div>
          <div className="text-data font-semibold flex items-center gap-2">
            <span style={{ color: c.colour }}>{c.symbol}</span>
            <span className={`chip text-micro ${p.optionKind === 'call' ? 'border-profit text-profit' : 'border-loss text-loss'}`}>
              {p.optionKind.toUpperCase()}
            </span>
            <span className={`text-micro mono ${isITM ? 'text-profit' : 'text-text-secondary'}`}>
              {isITM ? 'ITM' : 'OTM'}
            </span>
          </div>
          <div className="text-micro text-text-secondary mono">
            Strike {p.strike.toFixed(2)} · {daysLeft > 0 ? `${daysLeft}d to expiry` : 'Expiring today'}
          </div>
          <div className="text-micro text-text-secondary mono">
            Premium paid {fmtUSD(p.premium, { decimals: 0 })}
          </div>
        </div>
        <div className="text-right">
          <div className={`mono text-data ${pnlColour(pnl)}`}>{fmtUSD(pnl, { sign: true, decimals: 0 })}</div>
        </div>
      </div>
      <div className="flex justify-end mt-2">
        <button className="btn-danger text-micro" onClick={() => dispatch({ type: 'CLOSE_POSITION', id: p.id })}>
          Close Early
        </button>
      </div>
    </div>
  )
}
