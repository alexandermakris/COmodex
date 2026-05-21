import React from 'react'
import { useStore } from '../state/store.jsx'
import { COMMODITIES, COMMODITY_LIST } from '../engine/commodities.js'
import { commodityPoolForFirm } from '../data/firms.js'
import { fmtPct } from '../utils/format.js'

// Normalise an array of numbers to 0–100 scale for sparkline heights
function normalise(values) {
  const min = Math.min(...values)
  const max = Math.max(...values)
  const range = max - min
  if (range === 0) return values.map(() => 50)
  return values.map(v => Math.round(((v - min) / range) * 100))
}

// Compute tile background colour based on momentum
function momentumBg(momentum) {
  const pct = momentum * 100
  if (pct > 3) return 'rgba(68,255,68,0.15)'
  if (pct < -3) return 'rgba(255,100,100,0.15)'
  // Interpolate between neutral and coloured
  if (pct > 0) {
    const alpha = Math.min((pct / 3) * 0.15, 0.15)
    return `rgba(68,255,68,${alpha.toFixed(3)})`
  }
  const alpha = Math.min((Math.abs(pct) / 3) * 0.15, 0.15)
  return `rgba(255,100,100,${alpha.toFixed(3)})`
}

function HeatTile({ commodity, momentum, yourExposure, sparkPrices }) {
  const { id, symbol, colour, name } = commodity
  const bg = momentumBg(momentum)
  const isLong = yourExposure > 0
  const isShort = yourExposure < 0
  const normHeights = normalise(sparkPrices)
  const momentumClass = momentum > 0 ? 'text-profit' : momentum < 0 ? 'text-loss' : 'text-text-secondary'

  return (
    <div
      className="relative rounded-xl border border-border p-3 flex flex-col justify-between min-h-[90px]"
      style={{ background: bg }}
      title={name}
    >
      {/* Top row: symbol + commodity name */}
      <div className="flex items-start justify-between gap-1">
        <span className="mono font-bold text-sm leading-none" style={{ color: colour }}>
          {symbol}
        </span>
        <span className="text-micro text-text-secondary truncate max-w-[65%] text-right leading-tight">
          {name.split(' ')[0]}
        </span>
      </div>

      {/* Sparkline — 7 bars, flex-end so they sit at the bottom of the row */}
      <div className="flex items-end gap-[2px] my-2 h-6">
        {normHeights.map((h, i) => (
          <div
            key={i}
            className="flex-1 rounded-sm"
            style={{
              height: `${Math.max(10, h)}%`,
              backgroundColor: colour,
              opacity: 0.45 + (i / normHeights.length) * 0.55,
            }}
          />
        ))}
      </div>

      {/* Bottom row: exposure pill + momentum % */}
      <div className="flex items-end justify-between gap-1">
        {/* Exposure pill */}
        {(isLong || isShort) ? (
          <span
            className="text-micro font-bold px-1.5 py-0.5 rounded-full leading-none"
            style={{
              backgroundColor: isLong ? 'rgba(68,255,68,0.18)' : 'rgba(255,100,100,0.18)',
              color: isLong ? '#4ade80' : '#f87171',
              border: `1px solid ${isLong ? 'rgba(68,255,68,0.35)' : 'rgba(255,100,100,0.35)'}`,
            }}
          >
            {isLong ? 'L' : 'S'} {Math.abs(yourExposure) >= 1000
              ? `$${(Math.abs(yourExposure) / 1000).toFixed(0)}k`
              : `$${Math.abs(yourExposure).toFixed(0)}`}
          </span>
        ) : (
          <span />
        )}

        {/* Momentum % */}
        <span className={`mono text-xs font-semibold ${momentumClass}`}>
          {momentum >= 0 ? '+' : ''}{(momentum * 100).toFixed(1)}%
        </span>
      </div>
    </div>
  )
}

export default function CommodityHeatMap() {
  const { state } = useStore()

  if (!state.prices) return null

  const prices = state.prices
  const priceHistory = state.history?.priceHistory ?? {}
  const positions = state.positions ?? []

  // Career v2 — heatmap shows only your firm's pool.
  const pool = commodityPoolForFirm(state.firmId)
  const tiles = COMMODITY_LIST.filter(c => pool.includes(c.id)).map((commodity) => {
    const id = commodity.id

    // Compute momentum from last 7 days of price history
    const hist = priceHistory[id] ?? []
    const recent7 = hist.slice(-7)
    const currentPrice = prices[id] ?? commodity.base
    let momentum = 0
    let sparkPrices = []

    if (recent7.length >= 2) {
      const oldest = recent7[0]
      const oldestPrice = typeof oldest === 'object' ? oldest.price : oldest
      if (oldestPrice && oldestPrice > 0) {
        momentum = (currentPrice - oldestPrice) / oldestPrice
      }
      // Build sparkline values (up to 7 points + current)
      sparkPrices = recent7.map(p => (typeof p === 'object' ? p.price : p))
      sparkPrices.push(currentPrice)
    } else {
      // Fallback: flat line at current price
      sparkPrices = Array(7).fill(currentPrice)
    }

    // Compute your exposure for this commodity
    let yourExposure = 0
    for (const pos of positions) {
      if (pos.commodityId !== id) continue
      const notional = pos.notional ?? 0
      const dir = pos.direction === 'long' ? 1 : -1
      yourExposure += notional * dir
    }

    return { commodity, momentum, yourExposure, sparkPrices }
  })

  return (
    <div className="card p-4 space-y-3">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <p className="text-micro uppercase tracking-widest text-text-secondary font-semibold">Market Heat</p>
          <p className="text-data font-semibold mt-0.5">Momentum Overview</p>
        </div>

        {/* Legend */}
        <div className="flex items-center gap-3 text-micro text-text-secondary">
          <span className="flex items-center gap-1">
            <span className="inline-block w-2 h-2 rounded-sm" style={{ background: 'rgba(68,255,68,0.55)' }} />
            Bullish
          </span>
          <span className="flex items-center gap-1">
            <span className="inline-block w-2 h-2 rounded-sm" style={{ background: 'rgba(255,100,100,0.55)' }} />
            Bearish
          </span>
        </div>
      </div>

      {/* Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
        {tiles.map(({ commodity, momentum, yourExposure, sparkPrices }) => (
          <HeatTile
            key={commodity.id}
            commodity={commodity}
            momentum={momentum}
            yourExposure={yourExposure}
            sparkPrices={sparkPrices}
          />
        ))}
      </div>

      <p className="text-[10px] text-text-secondary border-t border-border pt-2 leading-relaxed">
        Momentum = price change over last 7 days. L/S pill shows your net directional exposure.
      </p>
    </div>
  )
}
