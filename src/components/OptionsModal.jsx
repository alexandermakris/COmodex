// Options Modal — Simple calls and puts for VP+ rank players.
// Fixed 5-day expiry. Premium scales with the underlying's volatility so no
// commodity is a systematic edge. Leveraged payoff if in-the-money at expiry.
// If out-of-the-money at expiry, total loss of premium.

import React, { useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import { useStore, totalEquity } from '../state/store.jsx'
import { COMMODITIES, COMMODITY_LIST } from '../engine/commodities.js'
import { fmtUSD, fmtPct } from '../utils/format.js'
import { RANKS } from '../engine/ranks.js'

const EXPIRY_DAYS = 5
const LEVERAGE_FACTOR = 5    // in-the-money options: 5× move amplification

export default function OptionsModal({ onClose }) {
  const { state, dispatch } = useStore()
  const rank = RANKS.find(r => r.id === state.rank)
  const equity = totalEquity(state)
  const prices = state.prices

  const [commodityId, setCommodityId] = useState(COMMODITY_LIST[0].id)
  const [optionKind, setOptionKind] = useState('call')  // 'call' | 'put'
  const [sizePct, setSizePct] = useState(5)
  const [reasoning, setReasoning] = useState('')

  const c = COMMODITIES[commodityId]
  const currentPrice = prices[commodityId] ?? 0
  const notional = equity * (sizePct / 100)
  // Premium tracks the underlying's actual 5-day σ so breakeven scales with the
  // real move distribution — flat pricing made low-vol options a trap and
  // high-vol straddles a money pump.
  const premiumPct = Math.min(0.10, Math.max(0.012, 2.3 * c.vol * 0.65 * Math.sqrt(EXPIRY_DAYS)))
  const premium = notional * premiumPct
  // Strike is slightly OTM for realism
  const strikePct = optionKind === 'call' ? 0.02 : -0.02
  const strike = +(currentPrice * (1 + strikePct)).toFixed(4)
  const expiryDay = state.dayIndex + EXPIRY_DAYS

  const scenarios = useMemo(() => {
    return [
      { move: 0.10, label: '+10%' },
      { move: 0.05, label: '+5%' },
      { move: -0.02, label: '-2%' },
      { move: -0.05, label: '-5%' }
    ].map(s => {
      const exitPrice = currentPrice * (1 + s.move)
      const sign = optionKind === 'call' ? 1 : -1
      const inMoney = (exitPrice - strike) * sign > 0
      const pnl = inMoney
        ? (Math.abs(exitPrice - strike) / currentPrice) * notional * LEVERAGE_FACTOR - premium
        : -premium
      return { ...s, pnl, inMoney }
    })
  }, [commodityId, optionKind, notional, currentPrice, strike, premium])

  const canSubmit = state.positions.length < rank.maxPositions

  const submit = () => {
    if (!canSubmit) return
    dispatch({
      type: 'OPEN_OPTION',
      payload: { commodityId, optionKind, strike, premium, notional, sizePct, expiryDay, reasoning }
    })
    onClose()
  }

  return (
    <div className="fixed inset-0 z-40 bg-black/60 flex items-center justify-center px-4">
      <motion.div
        initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }}
        className="card w-full max-w-lg p-6 space-y-4"
      >
        <div className="flex justify-between">
          <div>
            <div className="text-text-secondary text-micro uppercase tracking-wider">Options Desk</div>
            <div className="text-h font-semibold">Buy Call / Put</div>
          </div>
          <div className="flex items-center gap-2">
            <span className="chip text-micro">VP+ only</span>
            <button onClick={onClose} className="text-text-secondary hover:text-text-primary text-data">✕</button>
          </div>
        </div>

        <div className="text-micro text-text-secondary">
          Buy a {EXPIRY_DAYS}-day option. Pay {(premiumPct * 100).toFixed(0)}% premium upfront. If in-the-money at expiry, gain {LEVERAGE_FACTOR}× the move. If out-of-the-money, lose the premium.
        </div>

        {/* Commodity selector */}
        <div className="space-y-1">
          <div className="text-micro text-text-secondary uppercase">Underlying</div>
          <select
            value={commodityId}
            onChange={e => setCommodityId(e.target.value)}
            className="w-full bg-bg-secondary border border-border rounded p-2 text-data text-text-primary focus:outline-none focus:border-gold"
          >
            {COMMODITY_LIST.map(c => (
              <option key={c.id} value={c.id}>{c.symbol} — {c.name}</option>
            ))}
          </select>
          <div className="mono text-micro text-text-secondary">Current: {currentPrice.toFixed(2)}</div>
        </div>

        {/* Call / Put toggle */}
        <div className="flex gap-2">
          <button
            onClick={() => setOptionKind('call')}
            className={`flex-1 p-2 rounded-lg border text-data font-medium transition-colors ${optionKind === 'call' ? 'border-profit bg-profit/10 text-profit' : 'border-border bg-bg-secondary text-text-secondary'}`}
          >
            CALL (bullish)
          </button>
          <button
            onClick={() => setOptionKind('put')}
            className={`flex-1 p-2 rounded-lg border text-data font-medium transition-colors ${optionKind === 'put' ? 'border-loss bg-loss/10 text-loss' : 'border-border bg-bg-secondary text-text-secondary'}`}
          >
            PUT (bearish)
          </button>
        </div>

        {/* Key terms */}
        <div className="grid grid-cols-3 gap-2 text-data">
          <div className="bg-bg-secondary rounded-lg p-2 border border-border">
            <div className="text-micro text-text-secondary">Strike</div>
            <div className="mono">{strike.toFixed(2)}</div>
            <div className="text-micro text-text-secondary">{optionKind === 'call' ? '+2% OTM' : '-2% OTM'}</div>
          </div>
          <div className="bg-bg-secondary rounded-lg p-2 border border-border">
            <div className="text-micro text-text-secondary">Premium</div>
            <div className="mono text-loss">{fmtUSD(premium, { decimals: 0 })}</div>
            <div className="text-micro text-text-secondary">{(premiumPct * 100).toFixed(0)}% notional</div>
          </div>
          <div className="bg-bg-secondary rounded-lg p-2 border border-border">
            <div className="text-micro text-text-secondary">Expiry</div>
            <div className="mono">Day {expiryDay}</div>
            <div className="text-micro text-text-secondary">+{EXPIRY_DAYS} days</div>
          </div>
        </div>

        {/* Size */}
        <div className="space-y-2">
          <div className="flex justify-between text-data text-text-secondary">
            <span>Notional size</span>
            <span className="mono text-text-primary">{sizePct.toFixed(1)}%</span>
          </div>
          <input
            type="range" min={1} max={Math.min(rank.maxSizePct, 15)} step={0.5}
            value={sizePct} onChange={e => setSizePct(+e.target.value)}
            className="w-full accent-gold"
          />
          <div className="mono text-micro text-text-secondary">Notional {fmtUSD(notional, { decimals: 0 })} · Max loss {fmtUSD(premium, { decimals: 0 })}</div>
        </div>

        {/* Scenario P&L */}
        <div className="space-y-1">
          <div className="text-micro text-text-secondary uppercase">Payoff scenarios at expiry</div>
          <div className="grid grid-cols-4 gap-1">
            {scenarios.map(s => (
              <div key={s.label} className={`bg-bg-secondary rounded-lg p-2 border text-center ${s.inMoney ? 'border-profit/40' : 'border-border'}`}>
                <div className="text-micro text-text-secondary mono">{s.label}</div>
                <div className={`mono text-micro ${s.pnl >= 0 ? 'text-profit' : 'text-loss'}`}>
                  {fmtUSD(s.pnl, { sign: true, decimals: 0 })}
                </div>
                <div className="text-micro text-text-secondary">{s.inMoney ? 'ITM' : 'OTM'}</div>
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-1">
          <div className="text-data text-text-secondary">Reasoning</div>
          <textarea
            value={reasoning} onChange={e => setReasoning(e.target.value)}
            placeholder="Why are you buying this option? What's the catalyst?"
            className="w-full bg-bg-secondary border border-border rounded-lg p-2 text-data focus:outline-none focus:border-gold mono h-14"
          />
        </div>

        <div className="flex justify-between gap-2">
          <button onClick={onClose} className="btn">Cancel</button>
          <button onClick={submit} disabled={!canSubmit} className="btn-primary disabled:opacity-50">
            Buy {optionKind === 'call' ? 'Call' : 'Put'} · Pay {fmtUSD(premium, { decimals: 0 })}
          </button>
        </div>
      </motion.div>
    </div>
  )
}
