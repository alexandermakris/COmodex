import React, { useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import { LineChart, Line, ResponsiveContainer, ReferenceLine, YAxis } from 'recharts'
import { useStore, totalEquity } from '../state/store.jsx'
import { COMMODITIES } from '../engine/commodities.js'
import { fmtUSD, fmtPct } from '../utils/format.js'
import { RANKS } from '../engine/ranks.js'

const THESIS_THRESHOLD_PCT = 15  // % of equity — trades above this prompt a thesis

// Volatility data — daily vol estimate per commodity (approximate annual vol / sqrt(252))
const COMMODITY_VOL = {
  CRUDE:  0.013,  // ~20% annual
  NATGAS: 0.020,  // ~32% annual
  GOLD:   0.008,  // ~13% annual
  COPPER: 0.012,  // ~19% annual
  WHEAT:  0.015,  // ~24% annual
}

function sizingGuide(commodityId, equity, direction) {
  const vol = COMMODITY_VOL[commodityId] || 0.013
  // Kelly-inspired: risk 1% of equity per trade, sized to daily vol
  const riskPerTrade = equity * 0.01  // $500 on $50k
  const impliedSize = (riskPerTrade / vol) / equity * 100
  const conservative = Math.min(Math.round(impliedSize), 8)
  const moderate = Math.min(Math.round(impliedSize * 2), 18)
  const aggressive = Math.min(Math.round(impliedSize * 4), 35)
  return { conservative, moderate, aggressive, vol }
}

export default function TradeModal({ commodityId, direction, onClose }) {
  const { state, dispatch } = useStore()
  const c = COMMODITIES[commodityId]
  const rank = RANKS.find(r => r.id === state.rank)
  const equity = totalEquity(state)
  const [sizePct, setSizePct] = useState(5)
  const [leverage, setLeverage] = useState(1)
  const [reasoning, setReasoning] = useState('')
  const [thesis, setThesis] = useState('')
  const [stage, setStage] = useState('setup')  // 'setup' | 'thesis' | 'confirm'
  const [preTradeVar, setPreTradeVar] = useState('')
  const [explainDone, setExplainDone] = useState(false)
  const [stopLoss,   setStopLoss]   = useState(null)
  const [takeProfit, setTakeProfit] = useState(null)
  const [showSLTP, setShowSLTP] = useState(false)
  const price = state.prices[commodityId]
  const notional = (equity * (sizePct/100)) * leverage
  const qty = notional / price
  const isLargeTrade = sizePct >= THESIS_THRESHOLD_PCT

  // 30-day price history for inline chart
  const priceHistory = useMemo(() => {
    return (state.history?.priceHistory?.[commodityId] || []).slice(-30)
  }, [commodityId, state.history])

  const chartMin = useMemo(() => Math.min(...priceHistory.map(d => d.price)) * 0.998, [priceHistory])
  const chartMax = useMemo(() => Math.max(...priceHistory.map(d => d.price)) * 1.002, [priceHistory])

  const trend30 = priceHistory.length >= 2
    ? (priceHistory[priceHistory.length-1].price - priceHistory[0].price) / priceHistory[0].price
    : 0

  const scenarios = useMemo(() => {
    return [-0.05, -0.02, 0.02, 0.05].map(m => {
      const sign = direction === 'long' ? 1 : -1
      return { move: m, pnl: m * notional * sign }
    })
  }, [notional, direction])

  const reasoningBonus = reasoning.length >= 60 ? 2 : reasoning.length >= 20 ? 1 : 0
  const canSubmit = state.positions.length < rank.maxPositions

  const submit = () => {
    if (!canSubmit) return
    dispatch({ type: 'OPEN_POSITION', payload: {
      commodityId, direction, sizePct, leverage, reasoning, stopLoss, takeProfit,
      thesis: thesis || null
    }})
    onClose()
  }

  const goNext = () => {
    if (isLargeTrade && !thesis && stage === 'setup') {
      setStage('thesis')
    } else {
      setStage('confirm')
    }
  }

  if (stage === 'thesis') {
    return (
      <div className="fixed inset-0 z-40 bg-black/70 flex items-center justify-center px-4">
        <motion.div
          initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }}
          className="card w-full max-w-lg p-6 space-y-4 border-gold/40"
        >
          <div className="text-text-secondary text-micro uppercase tracking-wider">Macro Thesis Required</div>
          <div className="text-h font-semibold">This is a large position.</div>
          <p className="text-body text-text-secondary leading-relaxed">
            At {sizePct.toFixed(0)}% of your book, this trade requires a macro thesis. What's your view? What would prove you wrong?
          </p>
          <div className="space-y-1">
            <textarea
              value={thesis} onChange={e => setThesis(e.target.value)}
              placeholder="State your macro thesis clearly. What's the catalyst? What are the risks to this view?"
              className="w-full bg-bg-secondary border border-border rounded-lg p-3 text-data focus:outline-none focus:border-gold mono h-32"
              autoFocus
            />
            <div className="text-micro text-text-secondary mono">
              {thesis.length < 40 ? `${40 - thesis.length} more chars for a valid thesis` : '✓ Thesis recorded'}
            </div>
          </div>
          <div className="flex justify-between gap-2">
            <button onClick={() => setStage('setup')} className="btn">Back</button>
            <button onClick={() => setStage('confirm')} disabled={thesis.length < 20} className="btn-primary disabled:opacity-50">
              Continue →
            </button>
          </div>
        </motion.div>
      </div>
    )
  }

  if (stage === 'confirm') {
    return (
      <ConfirmBeat
        commodity={c}
        direction={direction}
        notional={notional}
        qty={qty}
        price={price}
        reasoning={reasoning}
        thesis={thesis}
        onBack={() => setStage(isLargeTrade && !thesis ? 'thesis' : 'setup')}
        onExecute={submit}
      />
    )
  }

  return (
    <div className="fixed inset-0 z-40 bg-black/60 flex items-center justify-center px-4">
      <motion.div initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="card w-full max-w-lg p-6 space-y-4">
        <div className="flex justify-between">
          <div>
            <div className="text-text-secondary text-micro uppercase tracking-wider">Open Position</div>
            <div className="text-h font-semibold">{c.name}</div>
          </div>
          <div className="text-right">
            <div className="text-text-secondary text-micro">Last</div>
            <div className="mono text-h" style={{ color: c.colour }}>{price.toFixed(2)}</div>
            {/* 30-day trend */}
            <div className={`text-micro mono ${trend30 >= 0 ? 'text-profit' : 'text-loss'}`}>
              30d: {trend30 >= 0 ? '+' : ''}{(trend30 * 100).toFixed(1)}%
            </div>
          </div>
        </div>

        {/* F9: Inline price chart — 30 days */}
        {priceHistory.length > 3 && (
          <div className="rounded-lg overflow-hidden bg-bg-secondary border border-border" style={{ height: 72 }}>
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={priceHistory} margin={{ top: 4, right: 4, bottom: 0, left: 0 }}>
                <YAxis domain={[chartMin, chartMax]} hide />
                <ReferenceLine y={price} stroke={c.colour} strokeDasharray="3 3" strokeOpacity={0.5} />
                <Line
                  dataKey="price"
                  stroke={c.colour}
                  dot={false}
                  strokeWidth={1.5}
                  isAnimationActive={false}
                />
              </LineChart>
            </ResponsiveContainer>
            <div className="flex justify-between px-2 text-micro text-text-secondary -mt-4">
              <span>30d</span>
              <span className="mono">{priceHistory[0]?.price?.toFixed(2)}</span>
            </div>
          </div>
        )}

        <div className="flex gap-2">
          <span className={`chip ${direction === 'long' ? 'border-profit text-profit' : 'border-loss text-loss'}`}>
            {direction === 'long' ? 'LONG' : 'SHORT'}
          </span>
          <span className="chip">Rank: {rank.label}</span>
          <span className="chip">Open: {state.positions.length}/{rank.maxPositions}</span>
        </div>

        <div className="space-y-2">
          <div className="flex justify-between text-data text-text-secondary">
            <span>Position Size</span>
            <span className="mono text-text-primary">{sizePct.toFixed(1)}% (max {rank.maxSizePct}%)</span>
          </div>
          <input type="range" min={1} max={rank.maxSizePct} step={0.5}
            value={sizePct} onChange={e => setSizePct(+e.target.value)} className="w-full accent-gold" />
          {isLargeTrade && (
            <div className="text-micro text-gold mono flex items-center gap-1">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V4s-1 1-4 1-5-2-8-2-4 1-4 1z" /><line x1="4" y1="22" x2="4" y2="15" /></svg>
              Large position — macro thesis will be required
            </div>
          )}
        </div>

        {/* Sizing guide */}
        {(() => {
          const guide = sizingGuide(commodityId, equity, direction)
          return (
            <div className="rounded-lg bg-bg-secondary border border-border p-3 space-y-1.5">
              <div className="text-[10px] text-text-secondary uppercase tracking-wider mono">Sizing guide — {(guide.vol * 100).toFixed(1)}% daily vol</div>
              <div className="flex gap-2">
                {[
                  { label: 'Conservative', size: guide.conservative, colour: 'text-blue-400' },
                  { label: 'Moderate',     size: guide.moderate,     colour: 'text-gold' },
                  { label: 'Aggressive',   size: guide.aggressive,   colour: 'text-orange-400' },
                ].map(g => (
                  <button
                    key={g.label}
                    onClick={() => setSizePct(g.size)}
                    className={`flex-1 rounded py-1.5 border border-border hover:border-gold/40 transition-all text-center
                      ${sizePct === g.size ? 'bg-gold/10 border-gold/40' : ''}`}
                  >
                    <div className={`text-[10px] mono font-semibold ${g.colour}`}>{g.size}%</div>
                    <div className="text-[9px] text-text-secondary">{g.label}</div>
                  </button>
                ))}
              </div>
              <div className="text-[9px] text-text-secondary mono">
                Based on 1% equity risk / daily vol. {Math.round(equity * sizePct / 100).toLocaleString()} notional at current size.
              </div>
            </div>
          )
        })()}

        {rank.maxLeverage > 1 && (
          <div className="space-y-2">
            <div className="flex justify-between text-data text-text-secondary">
              <span>Leverage</span>
              <span className="mono text-text-primary">{leverage.toFixed(1)}× (max {rank.maxLeverage}×)</span>
            </div>
            <input type="range" min={1} max={rank.maxLeverage} step={0.1}
              value={leverage} onChange={e => setLeverage(+e.target.value)} className="w-full accent-gold" />
          </div>
        )}

        <div className="grid grid-cols-2 gap-2 text-data">
          <div className="bg-bg-secondary rounded-lg p-2 border border-border">
            <div className="text-text-secondary text-micro">Notional</div>
            <div className="mono">{fmtUSD(notional, { decimals: 0 })}</div>
          </div>
          <div className="bg-bg-secondary rounded-lg p-2 border border-border">
            <div className="text-text-secondary text-micro">Quantity</div>
            <div className="mono">{qty.toFixed(2)} {c.unit}</div>
          </div>
        </div>

        <div className="grid grid-cols-4 gap-2">
          {scenarios.map(s => (
            <div key={s.move} className="bg-bg-secondary rounded-lg p-2 border border-border text-center">
              <div className="text-micro text-text-secondary mono">{fmtPct(s.move)}</div>
              <div className={`mono text-data ${s.pnl >= 0 ? 'text-profit' : 'text-loss'}`}>{fmtUSD(s.pnl, { sign: true, decimals: 0 })}</div>
            </div>
          ))}
        </div>

        <div className="space-y-1">
          <div className="text-data text-text-secondary flex items-center justify-between">
            <span>Reasoning <span className="text-text-secondary text-micro">(optional)</span></span>
            {reasoningBonus > 0 && (
              <span className="text-micro text-profit mono">+{reasoningBonus} knowledge bonus</span>
            )}
          </div>
          <textarea value={reasoning} onChange={e => setReasoning(e.target.value)}
            placeholder="Why are you making this trade? Reference the market signals you're acting on."
            className="w-full bg-bg-secondary border border-border rounded-lg p-2 text-data focus:outline-none focus:border-gold mono h-20" />
          <div className="text-micro text-text-secondary mono">
            {reasoning.length === 0 ? 'No reasoning — trade will be logged without notes.' : `${reasoning.length} chars${reasoningBonus > 0 ? ' · bonus unlocked' : ''}`}
          </div>
        </div>

        {/* Stop-loss / take-profit */}
        <div>
          <button onClick={() => setShowSLTP(s => !s)}
            className="text-micro text-text-secondary hover:text-text-primary transition-colors underline underline-offset-2">
            {showSLTP ? '▲ Hide' : '▼ Set'} stop-loss / take-profit (optional)
          </button>
          {showSLTP && (
            <div className="mt-2 grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <div className="text-micro text-text-secondary flex items-center justify-between">
                  <span>Stop-loss</span>
                  <span className="mono text-loss">{stopLoss != null ? `-${(stopLoss*100).toFixed(0)}%` : 'off'}</span>
                </div>
                <input type="range" min={2} max={20} step={1}
                  value={stopLoss != null ? stopLoss * 100 : 5}
                  onChange={e => setStopLoss(+e.target.value / 100)}
                  className="w-full accent-red-400" />
                {stopLoss != null && (
                  <button onClick={() => setStopLoss(null)} className="text-micro text-text-secondary underline">Clear</button>
                )}
              </div>
              <div className="space-y-1">
                <div className="text-micro text-text-secondary flex items-center justify-between">
                  <span>Take-profit</span>
                  <span className="mono text-profit">{takeProfit != null ? `+${(takeProfit*100).toFixed(0)}%` : 'off'}</span>
                </div>
                <input type="range" min={2} max={30} step={1}
                  value={takeProfit != null ? takeProfit * 100 : 10}
                  onChange={e => setTakeProfit(+e.target.value / 100)}
                  className="w-full accent-green-400" />
                {takeProfit != null && (
                  <button onClick={() => setTakeProfit(null)} className="text-micro text-text-secondary underline">Clear</button>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Position sizing risk assistant */}
        {(() => {
          const stopLossPct = stopLoss != null ? stopLoss * 100 : null
          const maxLoss = stopLoss != null ? notional * stopLoss : null
          const riskPct = maxLoss != null ? (maxLoss / equity * 100) : null
          const riskColor = riskPct == null ? '#A6A5A9' : riskPct < 5 ? '#48BB78' : riskPct < 10 ? '#F6AD55' : '#FC8181'
          return (
            <div className="mt-3 p-3 rounded border border-white/10 bg-bg-secondary space-y-1.5">
              <div className="text-micro uppercase tracking-wider text-text-secondary">Position Risk</div>
              {notional > 0 && price > 0 && (
                <>
                  <div className="flex justify-between text-data">
                    <span className="text-text-secondary">Position size</span>
                    <span className="mono">{qty.toFixed(2)} units @ ${price.toFixed(2)}</span>
                  </div>
                  {stopLoss != null && (
                    <>
                      <div className="flex justify-between text-data">
                        <span className="text-text-secondary">Stop-loss distance</span>
                        <span className="mono">{stopLossPct?.toFixed(1)}%</span>
                      </div>
                      <div className="flex justify-between text-data font-semibold">
                        <span className="text-text-secondary">Max loss if stopped out</span>
                        <span className="mono" style={{ color: riskColor }}>
                          ${maxLoss?.toFixed(0)} ({riskPct?.toFixed(1)}% of book)
                        </span>
                      </div>
                      {riskPct > 10 && (
                        <div className="text-micro flex items-start gap-1" style={{ color: '#FC8181' }}>
                          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className="mt-0.5 flex-shrink-0"><path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" /><line x1="12" y1="9" x2="12" y2="13" /><line x1="12" y1="17" x2="12.01" y2="17" /></svg>
                          <span>This position risks more than 10% of your book on a single trade. Professional traders typically risk 1–2%.</span>
                        </div>
                      )}
                      {riskPct > 0 && riskPct <= 5 && (
                        <div className="text-micro" style={{ color: '#48BB78' }}>
                          ✓ Good sizing — risk within professional guidelines.
                        </div>
                      )}
                    </>
                  )}
                  {stopLoss == null && (
                    <div className="text-micro" style={{ color: '#F6AD55' }}>
                      Set a stop-loss to see your maximum risk. Trading without a stop-loss is how most beginners blow up accounts.
                    </div>
                  )}
                </>
              )}
              {(!notional || notional <= 0) && (
                <div className="text-micro text-text-secondary">Enter a position size to see risk calculations.</div>
              )}
            </div>
          )
        })()}

        {state.difficultyMode === 'learning' && !explainDone && (
          <div className="space-y-3 p-4 bg-bg-secondary rounded border border-gold/20">
            <div className="text-micro uppercase tracking-wider text-gold">Learning Mode — Explain Your Trade</div>
            <div>
              <label className="text-micro text-text-secondary">Why are you entering this trade? (required)</label>
              <textarea
                value={reasoning}
                onChange={e => setReasoning(e.target.value)}
                placeholder="e.g. OPEC compliance is high, crude inventories are drawing — I expect continued price support..."
                className="input w-full mt-1 h-16 text-data resize-none"
                rows={2}
              />
              {reasoning.length > 0 && reasoning.length < 15 && (
                <div className="text-micro text-loss mt-1">Please write at least a full sentence.</div>
              )}
            </div>
            <div>
              <label className="text-micro text-text-secondary">Which variable most supports this trade?</label>
              <select
                value={preTradeVar}
                onChange={e => setPreTradeVar(e.target.value)}
                className="input w-full mt-1 text-data"
              >
                <option value="">Select one...</option>
                <option value="opec">OPEC compliance / production cuts</option>
                <option value="eia">EIA inventory data</option>
                <option value="real_rates">Real interest rates</option>
                <option value="pmi">Global PMI / manufacturing</option>
                <option value="black_sea">Black Sea / geopolitical disruption</option>
                <option value="storage">Natural gas storage levels</option>
                <option value="usd">USD strength / weakness</option>
                <option value="sentiment">Market sentiment / momentum</option>
              </select>
            </div>
            <button
              onClick={() => {
                if (reasoning.length >= 15 && preTradeVar) setExplainDone(true)
              }}
              disabled={reasoning.length < 15 || !preTradeVar}
              className="btn-primary w-full text-data disabled:opacity-40"
            >
              Confirm reasoning — proceed to trade
            </button>
          </div>
        )}

        {/* Options education hint — only at Trader rank+ */}
        {rank && (rank.id === 'trader' || rank.id === 'senior' || rank.id === 'vp' || rank.id === 'partner') && (
          <div className="rounded-lg border border-blue-500/20 bg-blue-500/5 px-3 py-2">
            <div className="text-[10px] text-blue-400 font-semibold mb-0.5 flex items-center gap-1">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="M9 18h6" /><path d="M10 22h4" /><path d="M15.09 14c.18-.98.65-1.74 1.41-2.5A4.65 4.65 0 0 0 18 8 6 6 0 0 0 6 8c0 1 .23 2.23 1.5 3.5.76.76 1.23 1.52 1.41 2.5" /></svg>
              Options available at your rank
            </div>
            <div className="text-[9px] text-text-secondary leading-relaxed">
              Options let you define maximum loss upfront (the premium) while keeping unlimited upside.
              Use a <strong className="text-text-primary">call option</strong> when bullish but uncertain on timing.
              Use a <strong className="text-text-primary">put option</strong> to hedge existing long positions.
              Available from the Markets page.
            </div>
          </div>
        )}

        <div className="flex justify-between gap-2">
          <button onClick={onClose} className="btn">Cancel</button>
          <button onClick={goNext} disabled={!canSubmit || (state.difficultyMode === 'learning' && !explainDone)} className="btn-primary disabled:opacity-50">
            {isLargeTrade && !thesis ? 'Thesis required →' : 'Review →'}
          </button>
        </div>
      </motion.div>
    </div>
  )
}

function ConfirmBeat({ commodity, direction, notional, qty, price, reasoning, thesis, onBack, onExecute }) {
  const [armed, setArmed] = useState(false)
  React.useEffect(() => {
    const t = setTimeout(() => setArmed(true), 1200)
    return () => clearTimeout(t)
  }, [])
  const dirLabel = direction === 'long' ? 'LONG' : 'SHORT'
  const dirColour = direction === 'long' ? 'text-profit' : 'text-loss'
  return (
    <div className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center px-4">
      <motion.div
        initial={{ scale: 0.94, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
        className="card w-full max-w-xl p-8 space-y-5 border-gold/60" style={{ boxShadow: '0 0 40px rgba(238,183,101,0.15)' }}>
        <div className="text-text-secondary text-micro uppercase tracking-[0.25em] text-center">Final check</div>
        <div className="text-center">
          <div className={`text-cinema font-semibold ${dirColour}`}>{dirLabel}</div>
          <div className="text-h font-semibold mt-1">{commodity.name}</div>
          <div className="mono text-data text-text-secondary mt-1">@ {price.toFixed(2)} · {qty.toFixed(2)} {commodity.unit}</div>
        </div>
        <div className="bg-bg-secondary border border-border rounded-lg p-4 text-center">
          <div className="text-text-secondary text-micro uppercase">Exposure</div>
          <div className="mono text-cinema text-gold">{fmtUSD(notional, { decimals: 0 })}</div>
        </div>
        {thesis && (
          <div className="text-data text-gold leading-relaxed border-l-2 border-gold/70 pl-3">
            <div className="text-micro text-gold uppercase mb-1 tracking-wider">Macro Thesis</div>
            "{thesis}"
          </div>
        )}
        {reasoning && (
          <div className="text-data italic text-text-secondary leading-relaxed border-l-2 border-gold/50 pl-3">
            "{reasoning}"
          </div>
        )}
        <div className="text-micro text-text-secondary text-center">
          {armed ? 'Your hand hovers over the enter key. The desk is quiet.' : 'A beat. The room slows down.'}
        </div>
        <div className="flex justify-between gap-2">
          <button onClick={onBack} className="btn">Back</button>
          <button onClick={onExecute} disabled={!armed}
            className={`btn-primary disabled:opacity-40 transition-all ${armed ? 'animate-pulseGold' : ''}`}>
            Execute {dirLabel}
          </button>
        </div>
      </motion.div>
    </div>
  )
}
