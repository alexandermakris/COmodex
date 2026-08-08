// Commodity Spread Modal — Long one commodity, Short another simultaneously.
// Spread P&L = legA_pnl - legB_pnl. Both legs are same notional.
// This is a relative-value trade: you're betting on the spread narrowing or widening.

import React, { useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import { useStore, totalEquity } from '../state/store.jsx'
import { COMMODITIES, COMMODITY_LIST } from '../engine/commodities.js'
import { fmtUSD } from '../utils/format.js'
import { RANKS } from '../engine/ranks.js'

export default function SpreadModal({ onClose }) {
  const { state, dispatch } = useStore()
  const rank = RANKS.find(r => r.id === state.rank)
  const equity = totalEquity(state)
  const prices = state.prices

  const [legA, setLegA] = useState(COMMODITY_LIST[0].id)
  const [legB, setLegB] = useState(COMMODITY_LIST[1].id)
  const [sizePct, setSizePct] = useState(5)
  const [reasoning, setReasoning] = useState('')
  const [stage, setStage] = useState('setup')

  const notional = equity * (sizePct / 100)
  const priceA = prices[legA] ?? 0
  const priceB = prices[legB] ?? 0

  // Ratio — how many units of B needed to match A's notional?
  const qtyA = priceA > 0 ? notional / priceA : 0
  const qtyB = priceB > 0 ? notional / priceB : 0

  // Spread scenarios — what happens to each leg under ±5% / ±2% moves?
  const scenarios = useMemo(() => {
    return [
      { label: 'A+5% B-5%', pnl: notional * 0.05 + notional * 0.05 },
      { label: 'A+2% B+2%', pnl: notional * 0.02 - notional * 0.02 },
      { label: 'A-2% B-2%', pnl: -notional * 0.02 + notional * 0.02 },
      { label: 'A-5% B+5%', pnl: -notional * 0.05 - notional * 0.05 }
    ]
  }, [notional])

  const canSubmit = legA !== legB && state.positions.length < rank.maxPositions

  const submit = () => {
    if (!canSubmit) return
    dispatch({
      type: 'OPEN_SPREAD',
      payload: { legA, legB, sizePct, notional, reasoning }
    })
    onClose()
  }

  if (stage === 'confirm') {
    return (
      <div className="fixed inset-0 z-40 bg-black/70 flex items-center justify-center px-4">
        <motion.div
          initial={{ scale: 0.94, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
          className="card w-full max-w-lg p-8 space-y-5 border-gold/50"
          style={{ boxShadow: '0 0 30px rgba(238,183,101,0.12)' }}
        >
          <div className="text-micro mono uppercase tracking-[0.25em] text-center text-gold">Spread Trade — Final Check</div>
          <div className="grid grid-cols-2 gap-3 text-center">
            <div>
              <div className="text-micro text-text-secondary">LONG</div>
              <div className="text-h font-semibold" style={{ color: COMMODITIES[legA]?.colour }}>{legA}</div>
              <div className="mono text-data text-text-secondary">@ {priceA.toFixed(2)}</div>
            </div>
            <div>
              <div className="text-micro text-text-secondary">SHORT</div>
              <div className="text-h font-semibold" style={{ color: COMMODITIES[legB]?.colour }}>{legB}</div>
              <div className="mono text-data text-text-secondary">@ {priceB.toFixed(2)}</div>
            </div>
          </div>
          <div className="bg-bg-secondary border border-border rounded-lg p-4 text-center">
            <div className="text-text-secondary text-micro uppercase">Notional per leg</div>
            <div className="mono text-cinema text-gold">{fmtUSD(notional, { decimals: 0 })}</div>
          </div>
          {reasoning && (
            <div className="text-data italic text-text-secondary border-l-2 border-gold/50 pl-3">
              "{reasoning}"
            </div>
          )}
          <div className="flex gap-2">
            <button onClick={() => setStage('setup')} className="btn flex-1">Back</button>
            <button onClick={submit} disabled={!canSubmit} className="btn-primary flex-1 disabled:opacity-50">
              Execute Spread
            </button>
          </div>
        </motion.div>
      </div>
    )
  }

  return (
    <div className="fixed inset-0 z-40 bg-black/60 flex items-center justify-center px-4">
      <motion.div
        initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }}
        className="card w-full max-w-lg p-6 space-y-4"
      >
        <div className="flex justify-between">
          <div>
            <div className="text-text-secondary text-micro uppercase tracking-wider">Spread / Relative Value</div>
            <div className="text-h font-semibold">Long / Short Pair</div>
          </div>
          <button onClick={onClose} className="text-text-secondary hover:text-text-primary text-data">✕</button>
        </div>

        <div className="text-micro text-text-secondary">
          Go long one commodity, short another. You profit when the spread between them moves in your favour.
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1">
            <div className="text-micro text-profit uppercase tracking-wider">Long leg (A)</div>
            <select
              value={legA}
              onChange={e => setLegA(e.target.value)}
              className="w-full bg-bg-secondary border border-border rounded p-2 text-data text-text-primary focus:outline-none focus:border-gold"
            >
              {COMMODITY_LIST.map(c => (
                <option key={c.id} value={c.id}>{c.symbol} — {c.name}</option>
              ))}
            </select>
            <div className="mono text-micro text-text-secondary">@ {priceA.toFixed(2)} · {qtyA.toFixed(2)} {COMMODITIES[legA]?.unit}</div>
          </div>
          <div className="space-y-1">
            <div className="text-micro text-loss uppercase tracking-wider">Short leg (B)</div>
            <select
              value={legB}
              onChange={e => setLegB(e.target.value)}
              className="w-full bg-bg-secondary border border-border rounded p-2 text-data text-text-primary focus:outline-none focus:border-gold"
            >
              {COMMODITY_LIST.map(c => (
                <option key={c.id} value={c.id}>{c.symbol} — {c.name}</option>
              ))}
            </select>
            <div className="mono text-micro text-text-secondary">@ {priceB.toFixed(2)} · {qtyB.toFixed(2)} {COMMODITIES[legB]?.unit}</div>
          </div>
        </div>

        {legA === legB && (
          <div className="text-micro text-loss">Select two different commodities for the spread.</div>
        )}

        <div className="space-y-2">
          <div className="flex justify-between text-data text-text-secondary">
            <span>Position Size (per leg)</span>
            <span className="mono text-text-primary">{sizePct.toFixed(1)}%</span>
          </div>
          <input
            type="range" min={1} max={Math.min(rank.maxSizePct, 20)} step={0.5}
            value={sizePct} onChange={e => setSizePct(+e.target.value)}
            className="w-full accent-gold"
          />
          <div className="mono text-micro text-text-secondary">{fmtUSD(notional, { decimals: 0 })} per leg · {fmtUSD(notional * 2, { decimals: 0 })} total exposure</div>
        </div>

        {/* Scenario matrix */}
        <div className="grid grid-cols-2 gap-2">
          {scenarios.map(s => (
            <div key={s.label} className="bg-bg-secondary rounded-lg p-2 border border-border text-center">
              <div className="text-micro text-text-secondary mono">{s.label}</div>
              <div className={`mono text-data ${s.pnl >= 0 ? 'text-profit' : 'text-loss'}`}>
                {fmtUSD(s.pnl, { sign: true, decimals: 0 })}
              </div>
            </div>
          ))}
        </div>

        <div className="space-y-1">
          <div className="text-data text-text-secondary">Reasoning</div>
          <textarea
            value={reasoning} onChange={e => setReasoning(e.target.value)}
            placeholder="Why is this spread mispriced? What catalyst will close it?"
            className="w-full bg-bg-secondary border border-border rounded-lg p-2 text-data focus:outline-none focus:border-gold mono h-16"
          />
        </div>

        <div className="flex justify-between gap-2">
          <button onClick={onClose} className="btn">Cancel</button>
          <button
            onClick={() => setStage('confirm')}
            disabled={!canSubmit}
            className="btn-primary disabled:opacity-50"
          >
            Review Spread →
          </button>
        </div>
      </motion.div>
    </div>
  )
}
