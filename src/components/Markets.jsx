import React, { useMemo, useState } from 'react'
import { useStore } from '../state/store.jsx'
import { COMMODITY_LIST } from '../engine/commodities.js'
import { VARIABLE_DEFAULTS } from '../engine/brief.js'
import Sparkline from './Sparkline.jsx'
import { fmtPct, fmtUSD } from '../utils/format.js'
import TradeModal from './TradeModal.jsx'
import { deskPoolForFirm } from '../data/firms.js'

// Plain-English one-liner for why a commodity is moving
function getTodayContext(commodityId, variables, trend) {
  const v = variables || {}
  const t = trend || 0
  const rising = t > 0.005
  const falling = t < -0.005

  const lines = {
    CRUDE: rising
      ? `Supply tight: OPEC compliance ${v.opec > 88 ? 'high' : 'holding'}, inventory ${v.eia < 0 ? 'drawing' : 'building'}`
      : falling
      ? `Demand concerns: inventory ${v.eia > 0 ? 'builds weighing' : 'flat'}, compliance softening`
      : `Range-bound: mixed supply/demand signals`,
    NATGAS: rising
      ? `Storage ${v.storage < 0 ? `${Math.abs(v.storage?.toFixed(0))}% below average` : 'tight'}, heating demand ${v.hdd > 25 ? 'firm' : 'moderate'}`
      : falling
      ? `Storage comfortable, ${v.hdd < 15 ? 'mild weather reducing' : 'flat'} heating demand`
      : `Balanced: storage near seasonal norms`,
    GOLD: rising
      ? `Real rates ${v.realRate < 0 ? 'negative' : 'falling'} — supports gold${v.geo > 6 ? ', safe-haven bid active' : ''}`
      : falling
      ? `Rising yields (${v.realRate?.toFixed(1)}%) creating headwind${v.usd > 105 ? ', USD strong' : ''}`
      : `Neutral: rates and USD in equilibrium`,
    COPPER: rising
      ? `China PMI ${v.pmi?.toFixed(1)} — manufacturing expanding${v.infra > 105 ? ', infrastructure spend supportive' : ''}`
      : falling
      ? `PMI ${v.pmi?.toFixed(1)} signals slowing Chinese demand`
      : `PMI near 50 — neutral demand outlook`,
    WHEAT: rising
      ? `Black Sea disruption elevated (${v.blackSea?.toFixed(1)})${v.harvest < 95 ? ', harvest disappointing' : ''}`
      : falling
      ? `Good harvest conditions, supply concerns easing`
      : `Weather and geopolitics balanced`,
  }
  return lines[commodityId] || 'Monitoring for direction'
}

export default function Markets({ compact = false }) {
  const { state } = useStore()
  const [trade, setTrade] = useState(null)
  // Career v2 — filter the Markets panel to your firm's pool.
  const pool = useMemo(() => deskPoolForFirm(state.firmId), [state.firmId])
  const listed = useMemo(() => COMMODITY_LIST.filter(c => pool.includes(c.id)), [pool])

  if (compact) {
    // Compact sidebar version — unchanged minimal display
    return (
      <div className="card p-3 space-y-2">
        <div className="text-text-secondary text-micro uppercase tracking-wider">Markets</div>
        {listed.map(c => {
          const hist = state.history.priceHistory[c.id]
          const last = state.prices[c.id]
          const yesterday = hist[hist.length - 2]?.price ?? last
          const change = (last - yesterday) / yesterday
          return (
            <div key={c.id} className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="text-micro font-semibold" style={{ color: c.colour }}>{c.symbol}</span>
                <span className="mono text-micro text-text-primary">{last.toFixed(2)}</span>
              </div>
              <span className={`mono text-micro ${change >= 0 ? 'text-profit' : 'text-loss'}`}>
                {change >= 0 ? '▲' : '▼'}{fmtPct(Math.abs(change))}
              </span>
            </div>
          )
        })}
      </div>
    )
  }

  // Full trading panel
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between px-1">
        <div className="text-data font-semibold text-text-primary">Markets</div>
        <div className="mono text-micro text-text-secondary">{state.calendar?.label}</div>
      </div>

      {listed.map(c => {
        const hist = state.history.priceHistory[c.id] || []
        const last = state.prices[c.id] || 0
        const yesterday = hist[hist.length - 2]?.price ?? last
        const change = last && yesterday ? (last - yesterday) / yesterday : 0
        const spark = hist.slice(-7)
        const trend = hist.length >= 7
          ? (hist[hist.length-1]?.price - hist[hist.length-7]?.price) / (hist[hist.length-7]?.price || 1)
          : 0

        // Check if player has an open position on this commodity
        const openPos = (state.positions || []).find(
          p => p.commodityId === c.id || p.commodity === c.id
        )
        const currentPrice = last
        const unrealisedPnl = openPos
          ? (currentPrice - openPos.entryPrice) * (openPos.direction === 'long' ? 1 : -1) * (openPos.units || 1)
          : null

        const context = getTodayContext(c.id, { ...VARIABLE_DEFAULTS, ...(state.variables || {}) }, trend)

        return (
          <div key={c.id} className="card overflow-hidden">
            {/* Header row */}
            <div className="p-4 pb-3">
              <div className="flex items-start justify-between gap-3">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-data font-bold" style={{ color: c.colour }}>{c.symbol}</span>
                    <span className="text-data text-text-secondary">{c.name}</span>
                    {openPos && (
                      <span className={`text-[10px] px-2 py-0.5 rounded-full font-semibold ${
                        openPos.direction === 'long' ? 'bg-profit/15 text-profit' : 'bg-loss/15 text-loss'
                      }`}>
                        {openPos.direction.toUpperCase()} OPEN
                      </span>
                    )}
                  </div>
                  <div className="flex items-baseline gap-3 mt-1">
                    <span className="mono text-h font-bold text-text-primary">{last.toFixed(2)}</span>
                    <span className={`mono text-data font-semibold ${change >= 0 ? 'text-profit' : 'text-loss'}`}>
                      {change >= 0 ? '▲' : '▼'} {fmtPct(Math.abs(change))}
                    </span>
                  </div>
                  <div className="text-micro text-text-secondary mt-1 leading-snug">{context}</div>
                </div>
                <div className="flex-shrink-0">
                  <Sparkline data={spark.map(d => d?.price ?? d)} color={c.colour} width={80} height={32} />
                </div>
              </div>

              {/* Open position status */}
              {openPos && unrealisedPnl !== null && (
                <div className={`mt-2 px-3 py-1.5 rounded-md text-micro flex items-center justify-between ${
                  unrealisedPnl >= 0 ? 'bg-profit/10 border border-profit/20' : 'bg-loss/10 border border-loss/20'
                }`}>
                  <span className="text-text-secondary">Open position · entry {openPos.entryPrice?.toFixed(2)}</span>
                  <span className={`font-semibold mono ${unrealisedPnl >= 0 ? 'text-profit' : 'text-loss'}`}>
                    {unrealisedPnl >= 0 ? '+' : ''}{fmtUSD(unrealisedPnl, { decimals: 0 })}
                  </span>
                </div>
              )}
            </div>

            {/* Trade buttons */}
            <div className="grid grid-cols-2 border-t border-border">
              <button
                onClick={() => setTrade({ id: c.id, dir: 'long' })}
                className="py-3 text-center font-semibold text-data transition-colors hover:bg-profit hover:text-bg-primary border-r border-border"
                style={{ color: '#68D391' }}
              >
                ▲ BUY LONG
              </button>
              <button
                onClick={() => setTrade({ id: c.id, dir: 'short' })}
                className="py-3 text-center font-semibold text-data transition-colors hover:bg-loss hover:text-bg-primary"
                style={{ color: '#FC8181' }}
              >
                ▼ SELL SHORT
              </button>
            </div>
          </div>
        )
      })}

      {trade && <TradeModal commodityId={trade.id} direction={trade.dir} onClose={() => setTrade(null)} />}
    </div>
  )
}
